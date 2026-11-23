//! Medições quadro a quadro para estudar/reverter um vídeo e conferir a reconstrução contra o original.
//! (Port do `reverse-any-video` do HyperFrames, ver skills/analise/SKILL.md#origem-reverse-any-video-hyperframes.)
//!
//! - `cortes`: cortes com frame e tempo exatos + candidatos a jump cut/punch-in/flash que o histograma perde
//! - `eventos`: trocas dentro de uma região (legenda entra/sai) e segmentos com/sem tinta
//! - `faixa`: folha de frames CONSECUTIVOS rotulados `fN`
//! - `tinta`: caixa da tinta (texto/desenho) numa região, em px da fonte
//! - `diff`: original × nosso (tamanho/fps/frames, cortes, offset do som, SSIM, piores momentos, lado a lado)
use crate::frames::{self, FrameAnalysis, FrameStat, FramesOpts, Shot};
use crate::probe::{self, Probe};
use crate::sheet::{contact_sheets, Tile};
use crate::util::{ensure_dir, ffmpeg, write_json};
use anyhow::{bail, Context, Result};
use image::{imageops, ImageBuffer, Rgb, RgbImage};
use rayon::prelude::*;
use serde::{Deserialize, Serialize};
use std::io::{BufReader, ErrorKind, Read};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};

/// tempo do frame n arredondado para BAIXO (2.767 cai um frame atrasado; 2.766666 não)
pub fn tframe(n: usize, fps: f64) -> f64 {
    (n as f64 / fps * 1e6).floor() / 1e6
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
pub struct Roi {
    pub x: u32,
    pub y: u32,
    pub w: u32,
    pub h: u32,
}

impl std::str::FromStr for Roi {
    type Err = anyhow::Error;
    fn from_str(s: &str) -> Result<Roi> {
        let v: Vec<u32> = s.split(',').map(|x| x.trim().parse()).collect::<Result<_, _>>().context("roi: use x,y,w,h")?;
        if v.len() != 4 || v[2] == 0 || v[3] == 0 {
            bail!("roi: use x,y,w,h (w e h > 0)");
        }
        Ok(Roi { x: v[0], y: v[1], w: v[2], h: v[3] })
    }
}

fn is_img(p: &Path) -> bool {
    matches!(p.extension().and_then(|e| e.to_str()).map(|e| e.to_lowercase()).as_deref(), Some("png" | "jpg" | "jpeg" | "webp"))
}

// ------------------------------------------------------------------ decode helpers
struct Pipe {
    child: Child,
    rd: BufReader<std::process::ChildStdout>,
    n: usize,
}

impl Pipe {
    fn open(input: &Path, pre: &[String], vf: &str, pix: &str, frame_bytes: usize, frames: Option<usize>) -> Result<Pipe> {
        let mut cmd = Command::new(ffmpeg());
        cmd.args(["-hide_banner", "-loglevel", "error", "-nostdin"]).args(pre).arg("-i").arg(input);
        cmd.args(["-an", "-sn", "-dn", "-map", "0:v:0"]);
        if let Some(n) = frames {
            cmd.args(["-frames:v", &n.to_string()]);
        }
        cmd.args(["-vf", &format!("{vf},format={pix}"), "-f", "rawvideo", "-"]);
        cmd.stdout(Stdio::piped()).stderr(Stdio::null());
        let mut child = cmd.spawn().context("não consegui iniciar o ffmpeg")?;
        let out = child.stdout.take().unwrap();
        Ok(Pipe { child, rd: BufReader::with_capacity(frame_bytes * 4, out), n: frame_bytes })
    }
    fn next(&mut self, buf: &mut Vec<u8>) -> Result<bool> {
        buf.resize(self.n, 0);
        match self.rd.read_exact(buf) {
            Ok(()) => Ok(true),
            Err(e) if e.kind() == ErrorKind::UnexpectedEof => Ok(false),
            Err(e) => Err(e.into()),
        }
    }
}

impl Drop for Pipe {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn crop(roi: Option<Roi>) -> String {
    roi.map(|r| format!("crop={}:{}:{}:{},", r.w, r.h, r.x, r.y)).unwrap_or_default()
}

/// um quadro (ou imagem) em `w` px de largura, rgb ou cinza; devolve (w, h, bytes)
pub fn grab(path: &Path, t: Option<f64>, roi: Option<Roi>, w: Option<u32>, gray: bool) -> Result<(u32, u32, Vec<u8>)> {
    let p = probe::probe(path)?;
    let (sw, sh) = roi.map(|r| (r.w, r.h)).unwrap_or((p.width, p.height));
    let tw = w.unwrap_or(sw).max(2);
    let th = (((tw as f64) * sh as f64 / sw as f64).round() as u32).max(1);
    let pre: Vec<String> = match t {
        Some(t) if !is_img(path) => vec!["-ss".into(), format!("{t:.6}")],
        _ => vec![],
    };
    let ch = if gray { 1 } else { 3 };
    let vf = format!("{}scale={tw}:{th}:flags=area", crop(roi));
    let mut pipe = Pipe::open(path, &pre, &vf, if gray { "gray" } else { "rgb24" }, (tw * th * ch) as usize, Some(1))?;
    let mut buf = Vec::new();
    if !pipe.next(&mut buf)? {
        bail!("não li o quadro de {} em {:?} (roi fora da imagem?)", path.display(), t);
    }
    Ok((tw, th, buf))
}

// ------------------------------------------------------------------ cortes
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Corte {
    pub frame: usize,
    pub t: f64,
    pub tipo: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Cortes {
    pub fps: f64,
    pub cortes: Vec<Corte>,
    pub candidatos: Vec<Corte>,
}

pub fn cortes(shots: &[Shot], xfades: &[(usize, usize)], frames: &[FrameStat], fps: f64) -> Cortes {
    let starts: Vec<usize> = shots.iter().skip(1).map(|s| s.a).collect();
    let cortes = starts
        .iter()
        .map(|&b| {
            let soft = xfades.iter().find(|(x, y)| *x <= b + 2 && b <= y + 2);
            Corte { frame: b, t: tframe(b, fps), tipo: soft.map(|(x, y)| format!("dissolve {x}-{y}")).unwrap_or_else(|| "seco".into()) }
        })
        .collect();
    // jump cut / punch-in / flash: pico de movimento isolado (>4x a mediana local) que o histograma não marcou
    let mot: Vec<f32> = frames.iter().map(|f| f.motion).collect();
    let mut cand = Vec::new();
    for i in 2..mot.len().saturating_sub(2) {
        let mut loc: Vec<f32> = mot[i.saturating_sub(15)..i - 1].iter().chain(&mot[i + 2..(i + 16).min(mot.len())]).copied().collect();
        if loc.is_empty() {
            continue;
        }
        loc.sort_by(|a, b| a.total_cmp(b));
        let med = loc[loc.len() / 2];
        if mot[i] > (4.0 * med).max(0.04) && mot[i] >= mot[i - 1].max(mot[i + 1]) * 2.0 && starts.iter().all(|&b| b.abs_diff(i) > 2) {
            cand.push(Corte { frame: i, t: tframe(i, fps), tipo: "candidato (jump cut, punch-in ou flash: leia a faixa)".into() });
        }
    }
    Cortes { fps, cortes, candidatos: cand }
}

// ------------------------------------------------------------------ eventos
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Evento {
    pub frame: usize,
    pub t: f64,
    pub diff: f32,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Segmento {
    pub de: usize,
    pub ate: usize,
    pub t0: f64,
    pub t1: f64,
    pub vazio: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Eventos {
    pub fps: f64,
    pub roi: Roi,
    pub limiar: f32,
    pub eventos: Vec<Evento>,
    pub segmentos: Vec<Segmento>,
}

/// Modo luma (qualquer cor): limiar = diff médio 0-255 que conta como troca; vazio = desvio de luma abaixo do qual
/// a região está sem tinta. Modo `branco` (legenda branca): compara só a máscara de tinta branca (min RGB > 200),
/// imune ao fundo que se mexe atrás da legenda; limiar = % de pixels da máscara que mudaram, vazio = % de tinta.
pub fn eventos(video: &Path, p: &Probe, roi: Roi, limiar: f32, vazio: f32, branco: bool) -> Result<Eventos> {
    let fps = p.fps;
    let sw = roi.w.min(if branco { 320 } else { 160 }).max(2);
    let sh = (((roi.h as f64) * sw as f64 / roi.w as f64).round() as u32).max(2);
    let vf = format!("fps={},{}scale={sw}:{sh}:flags=area", p.fps_str, crop(Some(roi)));
    let ch = if branco { 3 } else { 1 };
    let mut pipe = Pipe::open(video, &[], &vf, if branco { "rgb24" } else { "gray" }, (sw * sh) as usize * ch, None)?;
    let (mut diffs, mut desv) = (Vec::<f32>::new(), Vec::<f32>::new());
    let (mut buf, mut prev) = (Vec::new(), Vec::<u8>::new());
    while pipe.next(&mut buf)? {
        let cur: Vec<u8> = if branco { buf.chunks_exact(3).map(|c| (c[0].min(c[1]).min(c[2]) > 200) as u8 * 255).collect() } else { buf.clone() };
        let n = cur.len() as f32;
        if branco {
            desv.push(100.0 * cur.iter().filter(|&&v| v > 0).count() as f32 / n);
            diffs.push(if prev.is_empty() { 0.0 } else { 100.0 * cur.iter().zip(&prev).filter(|(a, b)| a != b).count() as f32 / n });
        } else {
            let m = cur.iter().map(|&v| v as f32).sum::<f32>() / n;
            desv.push((cur.iter().map(|&v| (v as f32 - m).powi(2)).sum::<f32>() / n).sqrt());
            diffs.push(if prev.is_empty() { 0.0 } else { cur.iter().zip(&prev).map(|(a, b)| a.abs_diff(*b) as f32).sum::<f32>() / n });
        }
        prev = cur;
    }
    let ev: Vec<usize> = (0..diffs.len()).filter(|&i| diffs[i] >= limiar && (i == 0 || diffs[i - 1] < limiar || diffs[i] > 2.0 * diffs[i - 1])).collect();
    let mut bounds = vec![0];
    bounds.extend(&ev);
    bounds.push(diffs.len());
    bounds.dedup();
    let segmentos = bounds
        .windows(2)
        .filter(|w| w[1] > w[0])
        .map(|w| {
            let mut d: Vec<f32> = desv[w[0]..w[1]].to_vec();
            d.sort_by(|a, b| a.total_cmp(b));
            Segmento { de: w[0], ate: w[1] - 1, t0: tframe(w[0], fps), t1: tframe(w[1], fps), vazio: d[d.len() / 2] < vazio }
        })
        .collect();
    Ok(Eventos { fps, roi, limiar, eventos: ev.iter().map(|&i| Evento { frame: i, t: tframe(i, fps), diff: (diffs[i] * 100.0).round() / 100.0 }).collect(), segmentos })
}

// ------------------------------------------------------------------ faixa
/// frames consecutivos `de..=ate` (a cada `step` se passar de `max`) numa folha; devolve (arquivo, step)
pub fn faixa(video: &Path, p: &Probe, de: usize, ate: usize, roi: Option<Roi>, max: usize, out: &Path) -> Result<(PathBuf, usize)> {
    if ate < de {
        bail!("faixa: --ate antes de --de");
    }
    let n = ate - de + 1;
    let step = n.div_ceil(max.max(1));
    let (sw, sh) = roi.map(|r| (r.w, r.h)).unwrap_or((p.width, p.height));
    let tw = 320u32.min(sw).max(2) & !1;
    let th = ((((tw as f64) * sh as f64 / sw as f64).round() as u32).max(2)) & !1;
    let pre = if de > 0 { vec!["-ss".to_string(), format!("{:.6}", de as f64 / p.fps)] } else { vec![] };
    let vf = format!("{}scale={tw}:{th}:flags=area", crop(roi));
    let mut pipe = Pipe::open(video, &pre, &vf, "rgb24", (tw * th * 3) as usize, Some(n))?;
    let mut tiles = Vec::new();
    let mut buf = Vec::new();
    let mut k = 0;
    while k < n && pipe.next(&mut buf)? {
        if k % step == 0 {
            tiles.push(Tile { img: ImageBuffer::from_raw(tw, th, buf.clone()).unwrap(), label: format!("f{}", de + k) });
        }
        k += 1;
    }
    if tiles.is_empty() {
        bail!("faixa: nenhum frame lido em {}-{}", de, ate);
    }
    let cols = tiles.len().min(8);
    let rows = tiles.len().div_ceil(cols);
    let tmp = out.with_extension("tmp_");
    let made = contact_sheets(tiles, cols, rows, tw, &tmp)?;
    std::fs::rename(&made[0], out)?;
    Ok((out.to_path_buf(), step))
}

// ------------------------------------------------------------------ tinta
#[derive(Serialize, Debug)]
pub struct Tinta {
    pub x: u32,
    pub y: u32,
    pub w: u32,
    pub h: u32,
    pub fundo: u8,
    pub cobertura: f32,
    pub peso: f32,
}

pub fn tinta(path: &Path, t: Option<f64>, roi: Roi, limiar: u8) -> Result<Tinta> {
    let (w, h, b) = grab(path, t, Some(roi), Some(roi.w), true)?;
    tinta_buf(&b, w, h, roi, limiar)
}

fn tinta_buf(b: &[u8], w: u32, h: u32, roi: Roi, limiar: u8) -> Result<Tinta> {
    let (wu, hu) = (w as usize, h as usize);
    let mut borda: Vec<u8> = (0..wu).map(|i| b[i]).chain((0..wu).map(|i| b[(hu - 1) * wu + i])).chain((0..hu).flat_map(|j| [b[j * wu], b[j * wu + wu - 1]])).collect();
    borda.sort_unstable();
    let bg = borda[borda.len() / 2];
    let (mut x0, mut y0, mut x1, mut y1, mut n, mut soma) = (u32::MAX, u32::MAX, 0, 0, 0u32, 0u64);
    for j in 0..h {
        for i in 0..w {
            let v = b[(j * w + i) as usize];
            let d = v.abs_diff(bg);
            if d >= limiar {
                x0 = x0.min(i);
                y0 = y0.min(j);
                x1 = x1.max(i);
                y1 = y1.max(j);
                n += 1;
                soma += d as u64;
            }
        }
    }
    if n == 0 {
        bail!("sem tinta (fundo {bg}); baixe --limiar");
    }
    Ok(Tinta {
        x: roi.x + x0,
        y: roi.y + y0,
        w: x1 - x0 + 1,
        h: y1 - y0 + 1,
        fundo: bg,
        cobertura: ((n as f32 / (w * h) as f32) * 1e4).round() / 1e4,
        peso: ((soma as f32 / n as f32) * 10.0).round() / 10.0,
    })
}

// ------------------------------------------------------------------ SSIM (luma, janelas 8x8, passo 4)
pub fn ssim(a: &[u8], b: &[u8], w: usize, h: usize) -> f64 {
    const C1: f64 = (0.01 * 255.0) * (0.01 * 255.0);
    const C2: f64 = (0.03 * 255.0) * (0.03 * 255.0);
    let (win, stride) = (8usize, 4usize);
    if w < win || h < win {
        return if a == b { 1.0 } else { 0.0 };
    }
    let (mut tot, mut cnt) = (0.0, 0usize);
    let mut y = 0;
    while y + win <= h {
        let mut x = 0;
        while x + win <= w {
            let (mut sa, mut sb, mut saa, mut sbb, mut sab) = (0.0, 0.0, 0.0, 0.0, 0.0);
            for j in y..y + win {
                for i in x..x + win {
                    let (p, q) = (a[j * w + i] as f64, b[j * w + i] as f64);
                    sa += p;
                    sb += q;
                    saa += p * p;
                    sbb += q * q;
                    sab += p * q;
                }
            }
            let n = (win * win) as f64;
            let (ma, mb) = (sa / n, sb / n);
            let (va, vb, cov) = (saa / n - ma * ma, sbb / n - mb * mb, sab / n - ma * mb);
            tot += ((2.0 * ma * mb + C1) * (2.0 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
            cnt += 1;
            x += stride;
        }
        y += stride;
    }
    tot / cnt as f64
}

// ------------------------------------------------------------------ som
fn envelope(path: &Path, rate: usize) -> Vec<f64> {
    let out = Command::new(ffmpeg())
        .args(["-v", "error", "-nostdin", "-i"])
        .arg(path)
        .args(["-vn", "-ac", "1", "-ar", "8000", "-f", "s16le", "-"])
        .output();
    let Ok(o) = out else { return vec![] };
    let s: Vec<i16> = o.stdout.chunks_exact(2).map(|c| i16::from_le_bytes([c[0], c[1]])).collect();
    let k = 8000 / rate;
    s.chunks_exact(k).map(|c| c.iter().map(|v| (*v as f64).abs()).sum::<f64>() / k as f64).collect()
}

/// offset (s) do som de `b` em relação a `a` por correlação do envelope (±2 s); None sem áudio
pub fn offset_som(a: &Path, b: &Path) -> Option<f64> {
    let (rate, lag) = (100usize, 200i64);
    let (ea, eb) = (envelope(a, rate), envelope(b, rate));
    if ea.len() < 50 || eb.len() < 50 {
        return None;
    }
    let (ma, mb) = (ea.iter().sum::<f64>() / ea.len() as f64, eb.iter().sum::<f64>() / eb.len() as f64);
    let ea: Vec<f64> = ea.iter().map(|v| v - ma).collect();
    let eb: Vec<f64> = eb.iter().map(|v| v - mb).collect();
    let best = (-lag..=lag)
        .into_par_iter()
        .map(|l| {
            let s: f64 = (0..ea.len() as i64).filter(|&i| i + l >= 0 && ((i + l) as usize) < eb.len()).map(|i| ea[i as usize] * eb[(i + l) as usize]).sum();
            (l, s)
        })
        .reduce(|| (0, f64::MIN), |x, y| if y.1 > x.1 || (y.1 == x.1 && y.0.abs() < x.0.abs()) { y } else { x });
    Some(best.0 as f64 / rate as f64)
}

// ------------------------------------------------------------------ diff
#[derive(Serialize, Debug, Default)]
pub struct CortesDiff {
    pub original: usize,
    pub nosso: usize,
    pub faltando: Vec<Corte>,
    pub sobrando: Vec<Corte>,
    pub um_frame_fora: Vec<[usize; 2]>,
}

#[derive(Serialize, Debug)]
pub struct Momento {
    pub t: f64,
    pub ssim: f64,
}

#[derive(Serialize, Debug, Default)]
pub struct Diff {
    pub original: Option<Probe>,
    pub nosso: Option<Probe>,
    pub avisos: Vec<String>,
    pub cortes: Option<CortesDiff>,
    pub som_offset_s: Option<f64>,
    pub ssim_medio: Option<f64>,
    pub por_segundo: Vec<Momento>,
    pub trechos_ruins: Vec<[usize; 2]>,
    pub piores: Vec<Momento>,
    pub momentos: Vec<Momento>,
    pub lado_a_lado: Option<String>,
}

pub fn compara_cortes(co: &[usize], cr: &[usize], fps: f64) -> CortesDiff {
    let c = |f: usize| Corte { frame: f, t: tframe(f, fps), tipo: String::new() };
    CortesDiff {
        original: co.len(),
        nosso: cr.len(),
        faltando: co.iter().filter(|&&x| cr.iter().all(|&y| x.abs_diff(y) > 1)).map(|&x| c(x)).collect(),
        sobrando: cr.iter().filter(|&&y| co.iter().all(|&x| x.abs_diff(y) > 1)).map(|&y| c(y)).collect(),
        um_frame_fora: co.iter().flat_map(|&x| cr.iter().filter(move |&&y| x.abs_diff(y) == 1).map(move |&y| [x, y])).collect(),
    }
}

/// SSIM por frame com os dois decodificados no fps do original, em 360 px de largura
fn ssim_serie(orig: &Path, nosso: &Path, po: &Probe) -> Result<Vec<(f64, f64)>> {
    let w = 360u32.min(po.width) & !1;
    let h = (((w as f64) * po.height as f64 / po.width as f64).round() as u32).max(2) & !1;
    let vf = format!("fps={},scale={w}:{h}:flags=area", po.fps_str);
    let mut a = Pipe::open(orig, &[], &vf, "gray", (w * h) as usize, None)?;
    let mut b = Pipe::open(nosso, &[], &vf, "gray", (w * h) as usize, None)?;
    let (mut ba, mut bb) = (Vec::new(), Vec::new());
    let mut pares = Vec::new();
    let mut i = 0usize;
    while a.next(&mut ba)? && b.next(&mut bb)? {
        pares.push((i, ba.clone(), bb.clone()));
        i += 1;
    }
    Ok(pares.into_par_iter().map(|(i, x, y)| (i as f64 / po.fps, ssim(&x, &y, w as usize, h as usize))).collect())
}

fn lado_a_lado(orig: &Path, nosso: &Path, ts: &[f64], out: &Path) -> Result<Option<PathBuf>> {
    let tiles: Vec<Tile> = ts
        .par_iter()
        .filter_map(|&t| {
            let (w1, h1, a) = grab(orig, Some(t), None, Some(360), false).ok()?;
            let (_, _, b) = grab(nosso, Some(t), None, Some(360), false).ok()?;
            let ia: RgbImage = ImageBuffer::from_raw(w1, h1, a)?;
            let ib0: RgbImage = ImageBuffer::from_raw(360, (b.len() / 3 / 360) as u32, b)?;
            let ib = imageops::resize(&ib0, w1, h1, imageops::FilterType::Triangle);
            let mut s: RgbImage = ImageBuffer::from_pixel(w1 * 2 + 4, h1, Rgb([20, 20, 20]));
            imageops::replace(&mut s, &ia, 0, 0);
            imageops::replace(&mut s, &ib, (w1 + 4) as i64, 0);
            Some(Tile { img: s, label: format!("{t:.3}s") })
        })
        .collect();
    if tiles.is_empty() {
        return Ok(None);
    }
    let n = tiles.len();
    let cols = if n > 1 { 2 } else { 1 };
    let tw = tiles[0].img.width();
    let made = contact_sheets(tiles, cols, n.div_ceil(cols), tw, &out.with_extension("tmp_"))?;
    std::fs::rename(&made[0], out)?;
    Ok(Some(out.to_path_buf()))
}

pub struct DiffOpts {
    pub at: Vec<f64>,
    pub sbs: bool,
    pub ruim: f64,
    pub piores: usize,
    pub frames: FramesOpts,
}

pub fn diff(orig: &Path, nosso: &Path, out: &Path, o: &DiffOpts) -> Result<Diff> {
    ensure_dir(out)?;
    let po = probe::probe(orig)?;
    let pr = probe::probe(nosso)?;
    let img = is_img(nosso);
    let mut d = Diff::default();
    if (po.width, po.height) != (pr.width, pr.height) {
        d.avisos.push(format!("tamanho {}x{} ≠ original {}x{}", pr.width, pr.height, po.width, po.height));
    }
    if img {
        if o.at.len() != 1 {
            bail!("still (imagem) é um instante: passe exatamente um --at");
        }
    } else {
        if (po.fps - pr.fps).abs() > 1e-3 {
            d.avisos.push(format!("fps {} ≠ original {}", pr.fps_str, po.fps_str));
        }
        if po.nb_frames != pr.nb_frames && po.nb_frames > 0 && pr.nb_frames > 0 {
            d.avisos.push(format!("{} frames ≠ original {} ({:+.3} s)", pr.nb_frames, po.nb_frames, (pr.nb_frames as f64 - po.nb_frames as f64) / po.fps));
        }
    }
    let ts: Vec<f64>;
    if !o.at.is_empty() {
        for &t in &o.at {
            let (w, h, a) = grab(orig, Some(t), None, Some(360), true)?;
            let (_, _, b) = grab(nosso, Some(t), None, Some(360), true)?;
            let b = if b.len() == a.len() { b } else { grab(nosso, Some(t), None, Some(w), true)?.2 };
            let b = if b.len() == a.len() {
                b
            } else {
                let im: image::GrayImage = ImageBuffer::from_raw(w, (b.len() as u32) / w, b).context("still")?;
                imageops::resize(&im, w, h, imageops::FilterType::Triangle).into_raw()
            };
            d.momentos.push(Momento { t, ssim: (ssim(&a, &b, w as usize, h as usize) * 1000.0).round() / 1000.0 });
        }
        ts = o.at.clone();
    } else {
        let (fo, fr) = rayon::join(|| frames::analyze(orig, &o.frames), || frames::analyze(nosso, &o.frames));
        let (fo, fr) = (fo?, fr?);
        let co: Vec<usize> = fo.shots.iter().skip(1).map(|s| s.a).collect();
        let cr: Vec<usize> = fr.shots.iter().skip(1).map(|s| s.a).collect();
        d.cortes = Some(compara_cortes(&co, &cr, po.fps));
        d.som_offset_s = offset_som(orig, nosso);
        let serie = ssim_serie(orig, nosso, &po)?;
        if !serie.is_empty() {
            d.ssim_medio = Some((serie.iter().map(|x| x.1).sum::<f64>() / serie.len() as f64 * 1e4).round() / 1e4);
        }
        let mut per: std::collections::BTreeMap<usize, Vec<f64>> = Default::default();
        for (t, v) in &serie {
            per.entry(*t as usize).or_default().push(*v);
        }
        d.por_segundo = per.iter().map(|(s, v)| Momento { t: *s as f64, ssim: (v.iter().sum::<f64>() / v.len() as f64 * 1000.0).round() / 1000.0 }).collect();
        let mut cur: Option<[usize; 2]> = None;
        for m in &d.por_segundo {
            if m.ssim < o.ruim {
                let s = m.t as usize;
                cur = Some(cur.map(|c| [c[0], s]).unwrap_or([s, s]));
            } else if let Some(c) = cur.take() {
                d.trechos_ruins.push(c);
            }
        }
        d.trechos_ruins.extend(cur);
        let mut pior = serie.clone();
        pior.sort_by(|a, b| a.1.total_cmp(&b.1));
        let mut picks: Vec<(f64, f64)> = Vec::new();
        for (t, v) in pior {
            if v >= 0.98 || picks.len() == o.piores {
                break;
            }
            if picks.iter().all(|p| (p.0 - t).abs() > 1.0) {
                picks.push((t, v));
            }
        }
        picks.sort_by(|a, b| a.0.total_cmp(&b.0));
        d.piores = picks.iter().map(|(t, v)| Momento { t: (t * 1000.0).round() / 1000.0, ssim: (v * 1000.0).round() / 1000.0 }).collect();
        ts = picks.iter().map(|p| p.0).collect();
    }
    if o.sbs || !o.at.is_empty() {
        d.lado_a_lado = lado_a_lado(orig, nosso, &ts, &out.join("lado_a_lado.jpg"))?.map(|p| p.display().to_string());
    }
    d.original = Some(po);
    d.nosso = Some(pr);
    write_json(&out.join("diff.json"), &d)?;
    Ok(d)
}

pub fn print_diff(d: &Diff, out: &Path) {
    println!("== diff -> {}", out.join("diff.json").display());
    for a in &d.avisos {
        println!("  AVISO {a}");
    }
    if let Some(c) = &d.cortes {
        println!("  cortes: original {} · nosso {} · faltando {} · sobrando {} · 1 frame fora {}", c.original, c.nosso, c.faltando.len(), c.sobrando.len(), c.um_frame_fora.len());
        for x in c.faltando.iter().take(10) {
            println!("    falta f{} ({})", x.frame, x.t);
        }
        for x in c.sobrando.iter().take(10) {
            println!("    sobra f{} ({})", x.frame, x.t);
        }
    }
    if d.momentos.is_empty() {
        match d.som_offset_s {
            Some(o) if o != 0.0 => println!("  som: offset {o} s  ← corrija"),
            Some(_) => println!("  som: offset 0"),
            None => println!("  som: sem áudio para comparar"),
        }
    }
    if let Some(m) = d.ssim_medio {
        let r: Vec<String> = d.trechos_ruins.iter().map(|r| format!("{}-{}s", r[0], r[1] + 1)).collect();
        println!("  SSIM médio {m} · trechos ruins: {}", if r.is_empty() { "nenhum".into() } else { r.join(", ") });
        println!("  piores: {}", d.piores.iter().map(|p| format!("{}s ({})", p.t, p.ssim)).collect::<Vec<_>>().join(", "));
    }
    if !d.momentos.is_empty() {
        println!("  momentos: {}", d.momentos.iter().map(|p| format!("{}s ({})", p.t, p.ssim)).collect::<Vec<_>>().join(", "));
    }
    if let Some(s) = &d.lado_a_lado {
        println!("  lado a lado (original | nosso): {s}");
    }
}

/// cortes + candidatos de uma análise já feita
pub fn cortes_de(fa: &FrameAnalysis) -> Cortes {
    cortes(&fa.shots, &fa.xfades, &fa.frames, fa.probe.fps)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tempo_arredonda_para_baixo() {
        assert_eq!(tframe(83, 30.0), 2.766666);
        assert_eq!(tframe(60, 30.0), 2.0);
    }

    #[test]
    fn ssim_basico() {
        let a: Vec<u8> = (0..64 * 64).map(|i| (i * 7 % 251) as u8).collect();
        assert!((ssim(&a, &a, 64, 64) - 1.0).abs() < 1e-9);
        let b: Vec<u8> = a.iter().map(|v| 255 - v).collect();
        assert!(ssim(&a, &b, 64, 64) < 0.2);
    }

    #[test]
    fn cortes_faltando_sobrando() {
        let d = compara_cortes(&[60, 120, 200], &[45, 121, 200], 30.0);
        assert_eq!(d.faltando.iter().map(|c| c.frame).collect::<Vec<_>>(), vec![60]);
        assert_eq!(d.sobrando.iter().map(|c| c.frame).collect::<Vec<_>>(), vec![45]);
        assert_eq!(d.um_frame_fora, vec![[120, 121]]);
    }

    #[test]
    fn candidato_de_jump_cut() {
        let mut fr: Vec<FrameStat> = (0..90).map(|i| FrameStat { i, motion: 0.005, ..Default::default() }).collect();
        fr[45].motion = 0.2; // jump cut sem troca de histograma
        let shots = vec![Shot { id: 0, a: 0, b: 90, ta: 0.0, tb: 3.0, dur: 3.0, luma: 0.5, sat: 0.1, motion: 0.0, slow: 0.0, ahash: 0 }];
        let c = cortes(&shots, &[], &fr, 30.0);
        assert!(c.cortes.is_empty());
        assert_eq!(c.candidatos.iter().map(|x| x.frame).collect::<Vec<_>>(), vec![45]);
    }

    #[test]
    fn tinta_acha_caixa() {
        let (w, h) = (40u32, 20u32);
        let mut b = vec![10u8; (w * h) as usize];
        for j in 5..12 {
            for i in 8..30 {
                b[(j * w + i) as usize] = 240;
            }
        }
        let t = tinta_buf(&b, w, h, Roi { x: 100, y: 50, w, h }, 60).unwrap();
        assert_eq!((t.x, t.y, t.w, t.h), (108, 55, 22, 7));
    }
}
