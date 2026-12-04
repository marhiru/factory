//! Monta os cortes: baixa só o trecho, acerta pelo som da live, acha a câmera do streamer (rosto parado e vivo,
//! bordas que nunca mexem), acompanha troca de tela no meio, legenda palavra por palavra, título, barra, comentário.
use super::rosto::{Caixa, Rostos};
use super::texto::{self, Legenda, L};
use super::{audio, duracao_falada, ler_json, modelos_dir, relogio, relogio_d, ytdlp, Tempos, TAXA, YUNET};
use crate::transcribe::{self, TranscribeOpts, Word};
use crate::util::{ffmpeg, write_json};
use anyhow::{bail, Context, Result};
use clap::Args;
use image::{imageops, GrayImage, ImageBuffer, Rgb, RgbImage, RgbaImage};
use rayon::prelude::*;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

const A: u32 = 1920;
const FPS: u32 = 30;
const MARGEM: f64 = 8.0; // segundos baixados antes e depois de cada momento
const AW: u32 = 960; // largura de análise (rosto, bordas)
const GRANDE: f32 = 0.16; // rosto com esta fração da largura = a câmera é a tela inteira

#[derive(Args)]
pub struct CortarArgs {
    pub pasta: PathBuf,
    /// só o momento com este número
    #[arg(long, default_value_t = 0)]
    pub so: usize,
    #[arg(long, default_value = "")]
    pub cookies: String,
    /// a caixa da câmera na tela da live (px do vídeo): x,y,largura,altura
    #[arg(long, default_value = "")]
    pub camera: String,
    #[arg(long, default_value = "", value_parser = ["", "facecam", "cheia", "sem"])]
    pub modo: String,
    #[arg(long, default_value = "large-v3-turbo-q5_0")]
    pub modelo: String,
}

#[derive(Deserialize, Serialize, Clone, Debug)]
#[serde(default)]
pub struct Estilo {
    pub cor_destaque: String,
    pub cor_comentario: String,
    pub cor_legenda: String,
    pub cor_contorno: String,
    pub cor_titulo_texto: String,
    pub tamanho_legenda: f32,
    pub tamanho_titulo: f32,
    pub palavras_por_legenda: usize,
    pub letras_por_legenda: usize,
    /// 0 = topo, 1 = base
    pub altura_legenda: f32,
    pub titulo: bool,
    pub barra: bool,
    pub maiusculas: bool,
    /// LUFS
    pub volume: i32,
}

impl Default for Estilo {
    fn default() -> Self {
        Estilo {
            cor_destaque: "#FFD60A".into(),
            cor_comentario: "#4ADE80".into(),
            cor_legenda: "#FFFFFF".into(),
            cor_contorno: "#000000".into(),
            cor_titulo_texto: "#111111".into(),
            tamanho_legenda: 92.0,
            tamanho_titulo: 62.0,
            palavras_por_legenda: 3,
            letras_por_legenda: 18,
            altura_legenda: 0.68,
            titulo: true,
            barra: true,
            maiusculas: true,
            volume: -14,
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Plano {
    pub modo: String,
    /// caixa da câmera em px do vídeo de origem
    pub camera: Option<[i32; 4]>,
    pub rosto: Option<[i32; 4]>,
}

#[derive(Serialize, Clone, Debug)]
pub struct Trecho {
    /// segundos dentro do corte em que este enquadramento começa
    pub de: f64,
    /// segundo da olhada anterior (a troca real fica entre `entre` e `de`)
    pub entre: f64,
    pub pl: Plano,
}

// ------------------------------------------------------------------ trecho e alinhamento
fn baixar_trecho(link: &str, pasta: &Path, n: usize, ini: f64, fim: f64, cookies: &str) -> Result<PathBuf> {
    let destino = pasta.join(format!("{n:02}.mp4"));
    if destino.metadata().map(|m| m.len() > 100_000).unwrap_or(false) {
        return Ok(destino);
    }
    let (a, b) = ((ini - MARGEM).max(0.0), fim + MARGEM);
    if Path::new(link).is_file() {
        // arquivo no disco: recorta com ffmpeg (preciso no quadro), sem yt-dlp
        crate::util::run(
            Command::new(ffmpeg())
                .args(["-v", "error", "-nostdin", "-y", "-ss", &format!("{a:.3}"), "-i", link, "-t", &format!("{:.3}", b - a)])
                .args(["-vf", "scale=-2:'min(1080,ih)'", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-c:a", "aac", "-b:a", "192k"])
                .arg(&destino),
        )?;
        return Ok(destino);
    }
    let sec = format!("*{}-{}", relogio(a), relogio(b + 1.0));
    let out = pasta.join(format!("{n:02}.%(ext)s"));
    let o = ytdlp(
        &["-f", "bv*[height<=1080][fps<=30]+ba/bv*[height<=1080]+ba/b[height<=1080]/b", "--download-sections", &sec, "--force-keyframes-at-cuts", "--merge-output-format", "mp4", "-o", out.to_str().unwrap(), link],
        cookies,
        None,
    )?;
    if !o.status.success() || !destino.exists() {
        bail!("Não consegui baixar o trecho {n}:\n{}", String::from_utf8_lossy(&o.stderr).chars().rev().take(1200).collect::<String>().chars().rev().collect::<String>());
    }
    Ok(destino)
}

/// 100 valores por segundo, normalizado
fn envelope(x: &[i16]) -> Vec<f32> {
    let e: Vec<f32> = x.chunks_exact(160).map(|c| c.iter().map(|v| (*v as f32).abs()).sum::<f32>() / 160.0).collect();
    let n = e.len().max(1) as f32;
    let m = e.iter().sum::<f32>() / n;
    let sd = (e.iter().map(|v| (v - m).powi(2)).sum::<f32>() / n).sqrt() + 1e-9;
    e.iter().map(|v| (v - m) / sd).collect()
}

/// onde (s na live) o trecho baixado começa de verdade, casando o som do trecho com o da live
fn alinhar(som: &[i16], audio_live: &Path, pedido: f64) -> Result<(f64, f64)> {
    if som.len() < TAXA * 5 {
        return Ok((pedido, 0.0));
    }
    let folga = 25.0;
    let base = (pedido - folga).max(0.0);
    let regiao = audio(audio_live, Some(base), Some(som.len() as f64 / TAXA as f64 + 2.0 * folga))?;
    let (x, y) = (envelope(som), envelope(&regiao));
    if y.len() <= x.len() {
        return Ok((pedido, 0.0));
    }
    let c: Vec<f32> = (0..=y.len() - x.len()).into_par_iter().map(|k| x.iter().zip(&y[k..]).map(|(a, b)| a * b).sum::<f32>() / x.len() as f32).collect();
    let k = (0..c.len()).max_by(|a, b| c[*a].total_cmp(&c[*b])).unwrap_or(0);
    let m = c.iter().sum::<f32>() / c.len() as f32;
    let sd = (c.iter().map(|v| (v - m).powi(2)).sum::<f32>() / c.len() as f32).sqrt() + 1e-9;
    let certeza = ((c[k] - m) / sd) as f64;
    if certeza < 6.0 {
        return Ok((pedido, certeza));
    }
    Ok((base + k as f64 / 100.0, certeza))
}

// ------------------------------------------------------------------ olhar o trecho
fn probe_wh(p: &Path) -> Result<(u32, u32)> {
    let pr = crate::probe::probe(p)?;
    Ok((pr.width, pr.height))
}

/// quadros a cada `cada` s em AW px de largura
fn amostrar(trecho: &Path, t0: f64, dur: f64, cada: f64, w: u32, h: u32) -> Result<Vec<RgbImage>> {
    let ah = ((AW as f64 * h as f64 / w as f64).round() as u32) & !1;
    let mut ch = Command::new(ffmpeg())
        .args(["-v", "error", "-nostdin", "-ss", &format!("{t0:.3}"), "-t", &format!("{:.3}", dur + 0.01), "-i"])
        .arg(trecho)
        .args(["-an", "-vf", &format!("fps=1/{cada},scale={AW}:{ah}:flags=area,format=rgb24"), "-f", "rawvideo", "-"])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()?;
    let mut rd = std::io::BufReader::new(ch.stdout.take().unwrap());
    let mut out = Vec::new();
    let mut buf = vec![0u8; (AW * ah * 3) as usize];
    while rd.read_exact(&mut buf).is_ok() {
        out.push(RgbImage::from_raw(AW, ah, buf.clone()).unwrap());
    }
    let _ = ch.wait();
    Ok(out)
}

fn cinza(img: &RgbImage) -> Vec<f32> {
    img.pixels().map(|p| 0.299 * p[0] as f32 + 0.587 * p[1] as f32 + 0.114 * p[2] as f32).collect()
}

fn mediana(v: &mut [f32]) -> f32 {
    if v.is_empty() {
        return 0.0;
    }
    v.sort_by(|a, b| a.total_cmp(b));
    let n = v.len();
    if n % 2 == 1 { v[n / 2] } else { (v[n / 2 - 1] + v[n / 2]) / 2.0 }
}

fn mediana_caixas(c: &[Caixa]) -> Caixa {
    let col = |f: fn(&Caixa) -> f32| mediana(&mut c.iter().map(f).collect::<Vec<_>>());
    (col(|b| b.0), col(|b| b.1), col(|b| b.2), col(|b| b.3))
}

/// a câmera: um rosto no mesmo lugar na maioria dos quadros, e vivo (rosto pintado num overlay nunca muda)
fn rosto_parado(quadros: &[RgbImage], achados: &[Vec<Caixa>]) -> Option<Caixa> {
    let q0 = quadros.first()?;
    let (w, h) = (q0.width() as f32, q0.height() as f32);
    struct G {
        cx: f32,
        cy: f32,
        w: f32,
        caixas: Vec<Caixa>,
        vida: f32,
    }
    let mut grupos: Vec<G> = Vec::new();
    for fs in achados {
        let mut vistos: Vec<usize> = Vec::new();
        for &(x, y, bw, bh) in fs {
            let (cx, cy) = (x + bw / 2.0, y + bh / 2.0);
            match grupos.iter().position(|g| (cx - g.cx).abs() < 0.06 * w && (cy - g.cy).abs() < 0.06 * w && (0.5..2.0).contains(&(bw / g.w))) {
                Some(gi) => {
                    if !vistos.contains(&gi) {
                        let g = &mut grupos[gi];
                        g.caixas.push((x, y, bw, bh));
                        let m = mediana_caixas(&g.caixas);
                        g.cx = m.0 + m.2 / 2.0;
                        g.cy = m.1 + m.3 / 2.0;
                        g.w = m.2;
                        vistos.push(gi);
                    }
                }
                None => grupos.push(G { cx, cy, w: bw, caixas: vec![(x, y, bw, bh)], vida: 0.0 }),
            }
        }
    }
    let minimo = (3.0f32).max(0.35 * quadros.len() as f32);
    grupos.retain(|g| g.caixas.len() as f32 >= minimo);
    if grupos.is_empty() {
        return None;
    }
    for g in grupos.iter_mut() {
        let m = mediana_caixas(&g.caixas);
        let (x, y) = (m.0.max(0.0) as u32, m.1.max(0.0) as u32);
        let bw = (m.2 as u32).max(8).min(w as u32 - x.min(w as u32 - 1));
        let bh = (m.3 as u32).max(8).min(h as u32 - y.min(h as u32 - 1));
        let minis: Vec<Vec<f32>> = quadros
            .iter()
            .map(|q| {
                let c = imageops::crop_imm(q, x, y, bw, bh).to_image();
                let g: GrayImage = image::DynamicImage::ImageRgb8(c).to_luma8();
                imageops::resize(&g, 48, 48, imageops::FilterType::Triangle).pixels().map(|p| p[0] as f32).collect()
            })
            .collect();
        let mut d: Vec<f32> = minis.windows(2).map(|w| w[0].iter().zip(&w[1]).map(|(a, b)| (a - b).abs()).sum::<f32>() / 2304.0).collect();
        g.vida = mediana(&mut d);
    }
    let vivos: Vec<&G> = grupos.iter().filter(|g| g.vida >= 1.5).collect();
    let pool: Vec<&G> = if vivos.is_empty() { grupos.iter().collect() } else { vivos };
    let melhor = pool.into_iter().max_by(|a, b| (a.caixas.len(), a.w as i64).cmp(&(b.caixas.len(), b.w as i64)))?;
    Some(mediana_caixas(&melhor.caixas))
}

/// bordas no mesmo lugar em todo quadro (o mínimo no tempo guarda só o que nunca mexe)
fn linhas_paradas(quadros: &[&RgbImage]) -> (Vec<f32>, Vec<f32>, usize, usize) {
    let (w, h) = (quadros[0].width() as usize, quadros[0].height() as usize);
    let mut sv = vec![f32::MAX; w * h];
    let mut sh = vec![f32::MAX; w * h];
    for q in quadros {
        let c = cinza(q);
        for y in 1..h - 1 {
            for x in 1..w - 1 {
                let p = |dx: isize, dy: isize| c[((y as isize + dy) as usize) * w + (x as isize + dx) as usize];
                let gx = (p(1, -1) + 2.0 * p(1, 0) + p(1, 1)) - (p(-1, -1) + 2.0 * p(-1, 0) + p(-1, 1));
                let gy = (p(-1, 1) + 2.0 * p(0, 1) + p(1, 1)) - (p(-1, -1) + 2.0 * p(0, -1) + p(1, -1));
                let i = y * w + x;
                sv[i] = sv[i].min(gx.abs());
                sh[i] = sh[i].min(gy.abs());
            }
        }
    }
    for v in sv.iter_mut().chain(sh.iter_mut()) {
        if *v == f32::MAX {
            *v = 0.0;
        }
    }
    (sv, sh, w, h)
}

/// do rosto à caixa inteira da câmera: palpite pelo tamanho do rosto, depois encaixe em bordas que nunca mexem
fn caixa_da_camera(quadros: &[&RgbImage], rosto: Caixa) -> [i32; 4] {
    let (w, h) = (quadros[0].width() as f32, quadros[0].height() as f32);
    let (fx, fy, fw, fh) = rosto;
    let (cx, cy) = (fx + fw / 2.0, fy + fh / 2.0);
    let (mut esq, mut dir, mut topo, mut base) = (cx - 1.7 * fw, cx + 1.7 * fw, cy - 1.0 * fh, cy + 1.5 * fh);
    if quadros.len() >= 4 {
        let (bv, bh, wi, hi) = linhas_paradas(quadros);
        let (y0, y1) = ((cy - 0.8 * fh).max(0.0) as usize, (cy + 0.8 * fh).min(h) as usize);
        let (x0, x1) = ((cx - 0.8 * fw).max(0.0) as usize, (cx + 0.8 * fw).min(w) as usize);
        let col: Vec<f32> = (0..wi).map(|x| (y0..y1.max(y0 + 1)).map(|y| bv[y.min(hi - 1) * wi + x]).sum::<f32>() / (y1.max(y0 + 1) - y0) as f32).collect();
        let lin: Vec<f32> = (0..hi).map(|y| (x0..x1.max(x0 + 1)).map(|x| bh[y * wi + x.min(wi - 1)]).sum::<f32>() / (x1.max(x0 + 1) - x0) as f32).collect();
        let procura = |s: &[f32], de: f32, ate: f32, piso: f32| -> Option<f32> {
            let (de, ate) = (de.min(ate).max(0.0) as usize, (ate.max(de) as usize).min(s.len()));
            if ate < de + 4 {
                return None;
            }
            let k = (de..ate).max_by(|a, b| s[*a].total_cmp(&s[*b]))?;
            (s[k] >= piso).then_some(k as f32)
        };
        let piso_c = (6.0 * mediana(&mut col.clone())).max(12.0);
        let piso_l = (6.0 * mediana(&mut lin.clone())).max(12.0);
        let mut ae = procura(&col, cx - 4.0 * fw, cx - 0.8 * fw, piso_c);
        let mut ad = procura(&col, cx + 0.8 * fw, cx + 4.0 * fw, piso_c);
        let mut at = procura(&lin, cy - 3.0 * fh, cy - 0.7 * fh, piso_l);
        let mut ab = procura(&lin, cy + 0.9 * fh, cy + 4.5 * fh, piso_l);
        // câmera encostada na borda da tela não tem linha ali: a borda é a borda
        if ae.is_none() && cx - 2.4 * fw <= 0.0 {
            ae = Some(0.0);
        }
        if ad.is_none() && cx + 2.4 * fw >= w {
            ad = Some(w);
        }
        if at.is_none() && cy - 1.6 * fh <= 0.0 {
            at = Some(0.0);
        }
        if ab.is_none() && cy + 2.6 * fh >= h {
            ab = Some(h);
        }
        if let (Some(e), Some(d)) = (ae, ad) {
            if (2.0 * fw..=8.0 * fw).contains(&(d - e)) {
                esq = e + 2.0;
                dir = d - 2.0;
            }
        }
        if let (Some(t), Some(b)) = (at, ab) {
            if (1.6 * fh..=7.0 * fh).contains(&(b - t)) {
                topo = t + 2.0;
                base = b - 2.0;
            }
        }
    }
    let (esq, dir, topo, base) = (esq.max(0.0), dir.min(w), topo.max(0.0), base.min(h));
    [esq as i32, topo as i32, (dir - esq) as i32, (base - topo) as i32]
}

fn esc(c: [i32; 4], s: f32) -> [i32; 4] {
    c.map(|v| (v as f32 * s).round() as i32)
}

/// como o corte é enquadrado, trecho a trecho (streamers trocam a tela no meio do momento)
pub fn planos(quadros: &[RgbImage], achados: &[Vec<Caixa>], forcado_modo: &str, forcada: Option<[i32; 4]>, cada: f64, escala: f32) -> Vec<Trecho> {
    if let Some(c) = forcada {
        return vec![Trecho { de: 0.0, entre: 0.0, pl: Plano { modo: "facecam".into(), camera: Some(c), rosto: None } }];
    }
    if forcado_modo == "sem" || quadros.is_empty() {
        return vec![Trecho { de: 0.0, entre: 0.0, pl: Plano { modo: "sem".into(), camera: None, rosto: None } }];
    }
    let (w, h) = (quadros[0].width() as f32, quadros[0].height() as f32);
    let n = quadros.len();
    let grandes: Vec<Option<Caixa>> = achados.iter().map(|fs| fs.iter().filter(|f| f.2 >= GRANDE * w).max_by(|a, b| a.2.total_cmp(&b.2)).copied()).collect();
    let mut marca: Vec<&str> = grandes.iter().map(|g| if g.is_some() { "cheia" } else { "cam" }).collect();
    if forcado_modo == "cheia" {
        marca = vec!["cheia"; n];
    }
    if forcado_modo == "facecam" {
        marca = vec!["cam"; n];
    }
    // uma olhada que discorda das duas vizinhas é detecção errada, não troca de tela
    for _ in 0..2 {
        for i in 0..n {
            let antes = if i > 0 { Some(marca[i - 1]) } else { None };
            let depois = marca.get(i + 1).copied();
            if Some(marca[i]) != antes && Some(marca[i]) != depois && (antes.is_some() || depois.is_some()) {
                marca[i] = antes.or(depois).unwrap();
            }
        }
    }
    let idx: Vec<usize> = (0..n).filter(|&i| marca[i] == "cam").collect();
    let mut pl_cam = Plano { modo: "sem".into(), camera: None, rosto: None };
    if !idx.is_empty() {
        let qs: Vec<RgbImage> = idx.iter().map(|&i| quadros[i].clone()).collect();
        let pequenos: Vec<Vec<Caixa>> = idx.iter().map(|&i| achados[i].iter().filter(|f| f.2 < GRANDE * w).copied().collect()).collect();
        if let Some(r) = rosto_parado(&qs, &pequenos) {
            let refs: Vec<&RgbImage> = if qs.len() > 8 { qs.iter().step_by(2).collect() } else { qs.iter().collect() };
            let caixa = caixa_da_camera(&refs, r);
            let ri = [r.0 as i32, r.1 as i32, r.2 as i32, r.3 as i32];
            pl_cam = if r.2 >= 0.085 * w || caixa[2] as f32 >= 0.45 * w {
                // só o streamer falando: a câmera é a tela, não há jogo para pôr embaixo
                Plano { modo: "cheia".into(), camera: None, rosto: Some(esc(ri, escala)) }
            } else {
                Plano { modo: "facecam".into(), camera: Some(esc(caixa, escala)), rosto: Some(esc(ri, escala)) }
            };
        }
    }
    let mut trechos = Vec::new();
    let mut i = 0;
    while i < n {
        let mut j = i;
        while j + 1 < n && marca[j + 1] == marca[i] {
            j += 1;
        }
        let pl = if marca[i] == "cheia" {
            let cs: Vec<Caixa> = (i..=j).filter_map(|k| grandes[k]).collect();
            let r = if cs.is_empty() { (w / 2.0 - 100.0, h / 3.0, 200.0, 240.0) } else { mediana_caixas(&cs) };
            Plano { modo: "cheia".into(), camera: None, rosto: Some(esc([r.0 as i32, r.1 as i32, r.2 as i32, r.3 as i32], escala)) }
        } else {
            pl_cam.clone()
        };
        trechos.push(Trecho { de: if i > 0 { i as f64 * cada } else { 0.0 }, entre: ((i as f64 - 1.0) * cada).max(0.0), pl });
        i = j + 1;
    }
    trechos
}

/// filtro do ffmpeg que transforma o quadro da live (w x h) na tela 1080x1920 deste enquadramento,
/// e a altura onde o título fica (a emenda entre câmera e jogo)
pub fn filtro(pl: &Plano, w: u32, h: u32) -> (String, i32) {
    let (wf, hf) = (w as f32, h as f32);
    let par = |v: f32| ((v / 2.0).round() * 2.0) as i32;
    match pl.modo.as_str() {
        "facecam" => {
            let [mut x, mut y, mut cw, mut ch] = pl.camera.unwrap_or([0, 0, (w / 4) as i32, (h / 4) as i32]);
            let prop = (cw as f32 / ch as f32).clamp(1.3, 1.9);
            if cw as f32 / ch as f32 > prop {
                let nw = (ch as f32 * prop) as i32;
                let centro = pl.rosto.map(|r| r[0] as f32 + r[2] as f32 / 2.0).unwrap_or(x as f32 + cw as f32 / 2.0);
                x = ((centro - nw as f32 / 2.0).max(x as f32).min((x + cw - nw) as f32)) as i32;
                cw = nw;
            } else {
                let nh = (cw as f32 / prop) as i32;
                let centro = pl.rosto.map(|r| r[1] as f32 + r[3] as f32 * 0.55).unwrap_or(y as f32 + ch as f32 / 2.0);
                y = ((centro - nh as f32 * 0.45).max(y as f32).min((y + ch - nh) as f32)) as i32;
                ch = nh;
            }
            let (x, y) = (x.clamp(0, w as i32 - 2), y.clamp(0, h as i32 - 2));
            let (cw, ch) = (par(cw.min(w as i32 - x) as f32).max(2), par(ch.min(h as i32 - y) as f32).max(2));
            let alt_topo = (((L as f32 / prop / 2.0).round() * 2.0) as i32).max(2);
            let alt_jogo = A as i32 - alt_topo;
            let jw = par(hf * L as f32 / alt_jogo as f32).min(w as i32);
            let mut jx = (w as i32 - jw) / 2;
            let cam_cx = x as f32 + cw as f32 / 2.0;
            if x < jx + jw && x + cw > jx {
                // a câmera está no meio do jogo: o recorte do jogo foge dela
                jx = if cam_cx < wf / 2.0 { (x + cw).min(w as i32 - jw) } else { (x - jw).max(0) };
            }
            (format!("split[a][b];[a]crop={cw}:{ch}:{x}:{y},scale={L}:{alt_topo}:flags=lanczos[t];[b]crop={jw}:{h}:{jx}:0,scale={L}:{alt_jogo}:flags=lanczos[g];[t][g]vstack"), alt_topo)
        }
        "cheia" => {
            let cw = par(hf * L as f32 / A as f32).min(w as i32);
            let cx = pl.rosto.map(|r| r[0] as f32 + r[2] as f32 / 2.0).unwrap_or(wf / 2.0);
            let x = ((cx - cw as f32 / 2.0).max(0.0) as i32).min(w as i32 - cw);
            (format!("crop={cw}:{h}:{x}:0,scale={L}:{A}:flags=lanczos"), (A as f32 * 0.16) as i32)
        }
        _ => {
            let alt = par(L as f32 * hf / wf);
            let cw = par(hf * L as f32 / A as f32).min(w as i32);
            (
                format!(
                    "split[a][b];[a]crop={cw}:{h}:{}:0,scale={}:{}:flags=area,gblur=sigma=3,scale={L}:{A},lutrgb=r=val*0.45:g=val*0.45:b=val*0.45[bg];[b]scale={L}:{alt}[v];[bg][v]overlay=0:{}",
                    (w as i32 - cw) / 2,
                    L / 16,
                    A / 16,
                    (A as i32 - alt) / 2
                ),
                (A as i32 - alt) / 2 - 70,
            )
        }
    }
}

// ------------------------------------------------------------------ legenda
#[derive(Clone, Debug)]
pub struct Pal {
    pub w: String,
    pub s: f64,
    pub e: f64,
    pub fim_de_frase: bool,
    pub mostra_ate: f64,
}

fn limpar(p: &str) -> String {
    p.replace(['"', '“', '”'], "").trim().to_string()
}

pub fn juntar_numeros(ws: Vec<Word>) -> Vec<Word> {
    let mut out: Vec<Word> = Vec::new();
    for w in ws {
        let num = w.word.len() > 1 && matches!(w.word.chars().next(), Some('.' | ',')) && w.word.chars().nth(1).is_some_and(|c| c.is_ascii_digit());
        match out.last_mut() {
            Some(l) if num => {
                l.word.push_str(&w.word);
                l.end = w.end;
            }
            _ => out.push(w),
        }
    }
    out
}

pub fn grupos_de_legenda(ws: &[Word], e: &Estilo) -> Vec<Vec<Pal>> {
    let mut grupos: Vec<Vec<Pal>> = Vec::new();
    let mut atual: Vec<Pal> = Vec::new();
    for p in ws {
        let w = limpar(&p.word);
        if w.is_empty() {
            continue;
        }
        let txt = if e.maiusculas { w.to_uppercase() } else { w.clone() };
        let txt = txt.trim_end_matches([',', '.', ';', ':']).to_string();
        if txt.is_empty() {
            continue;
        }
        let letras: usize = atual.iter().map(|x| x.w.chars().count()).sum::<usize>() + txt.chars().count();
        if let Some(ult) = atual.last() {
            if atual.len() >= e.palavras_por_legenda || letras > e.letras_por_legenda || p.start - ult.e > 0.5 || ult.fim_de_frase {
                grupos.push(std::mem::take(&mut atual));
            }
        }
        atual.push(Pal { w: txt, s: p.start, e: p.end, fim_de_frase: w.ends_with(['.', '!', '?']), mostra_ate: 0.0 });
    }
    if !atual.is_empty() {
        grupos.push(atual);
    }
    for i in 0..grupos.len() {
        let prox = grupos.get(i + 1).map(|g| g[0].s);
        let g = &mut grupos[i];
        let ult = g.last_mut().unwrap();
        ult.mostra_ate = prox.unwrap_or(ult.e + 0.6).min(ult.e + 0.6);
    }
    grupos
}

fn colar(tela: &mut [u8], rgba: &RgbaImage, cx: f32, cy: f32) {
    let (w, h) = (rgba.width() as i32, rgba.height() as i32);
    let (x0, y0) = ((cx - w as f32 / 2.0) as i32, (cy - h as f32 / 2.0) as i32);
    for yy in 0..h {
        let ty = y0 + yy;
        if ty < 0 || ty >= A as i32 {
            continue;
        }
        for xx in 0..w {
            let tx = x0 + xx;
            if tx < 0 || tx >= L as i32 {
                continue;
            }
            let p = rgba.get_pixel(xx as u32, yy as u32);
            let a = p[3] as u32;
            if a == 0 {
                continue;
            }
            let i = ((ty as u32 * L + tx as u32) * 3) as usize;
            for j in 0..3 {
                tela[i + j] = ((tela[i + j] as u32 * (255 - a) + p[j] as u32 * a) / 255) as u8;
            }
        }
    }
}

// ------------------------------------------------------------------ montar
struct Coment {
    arquivo: PathBuf,
    dur: f64,
    grupos: Vec<Vec<Pal>>,
    texto: String,
}

fn codificador() -> Vec<&'static str> {
    let o = Command::new(ffmpeg()).args(["-hide_banner", "-encoders"]).output().map(|o| String::from_utf8_lossy(&o.stdout).into_owned()).unwrap_or_default();
    if o.contains("libx264") {
        // teto de 11 Mb/s: o TikTok recusa acima de 12 (formato `corte` no formats.yaml)
        vec!["-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-maxrate", "11M", "-bufsize", "22M"]
    } else if o.contains("h264_videotoolbox") {
        vec!["-c:v", "h264_videotoolbox", "-b:v", "9M", "-maxrate", "11M"]
    } else {
        vec!["-c:v", "mpeg4", "-q:v", "3"]
    }
}

/// quadros compostos (1080x1920 rgb24) de [ini, ini+n/30) do trecho, com o filtro do enquadramento
fn base_frames(trecho: &Path, ini: f64, n: usize, filtro: &str) -> Result<(std::process::Child, std::io::BufReader<std::process::ChildStdout>)> {
    let mut ch = Command::new(ffmpeg())
        .args(["-v", "error", "-nostdin", "-ss", &format!("{ini:.4}"), "-i"])
        .arg(trecho)
        .args(["-an", "-frames:v", &n.to_string(), "-filter_complex", &format!("[0:v]fps={FPS},{filtro},format=rgb24[o]"), "-map", "[o]", "-f", "rawvideo", "-"])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .context("ffmpeg (base do corte)")?;
    let out = ch.stdout.take().unwrap();
    Ok((ch, std::io::BufReader::with_capacity((L * A * 3 * 2) as usize, out)))
}

/// em que quadro do corte cada troca de enquadramento cai de verdade (diferença forte entre quadros vizinhos)
fn quadros_de_troca(trecho: &Path, t0: f64, n_corte: usize, pls: &[Trecho]) -> Result<Vec<usize>> {
    let mut lims = vec![0usize];
    if pls.len() < 2 {
        return Ok(lims);
    }
    let mut ch = Command::new(ffmpeg())
        .args(["-v", "error", "-nostdin", "-ss", &format!("{t0:.4}"), "-i"])
        .arg(trecho)
        .args(["-an", "-frames:v", &n_corte.to_string(), "-vf", &format!("fps={FPS},scale=64:36:flags=area,format=gray"), "-f", "rawvideo", "-"])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()?;
    let mut rd = std::io::BufReader::new(ch.stdout.take().unwrap());
    let mut minis = Vec::new();
    let mut b = vec![0u8; 64 * 36];
    while rd.read_exact(&mut b).is_ok() {
        minis.push(b.clone());
    }
    let _ = ch.wait();
    let dif = |k: usize| -> f32 { if k == 0 || k >= minis.len() { 0.0 } else { minis[k].iter().zip(&minis[k - 1]).map(|(a, b)| (*a as f32 - *b as f32).abs()).sum::<f32>() / 2304.0 } };
    for t in &pls[1..] {
        let (a, b) = ((t.entre * FPS as f64) as usize + 1, ((t.de * FPS as f64) as usize).min(n_corte.saturating_sub(1)));
        let k = (a..=b.max(a)).find(|&k| dif(k) > 22.0).unwrap_or(b);
        lims.push(k.max(*lims.last().unwrap() + 1).min(n_corte));
    }
    Ok(lims)
}

#[allow(clippy::too_many_arguments)]
fn montar(trecho: &Path, t0: f64, dur: f64, pls: &[Trecho], grupos: &[Vec<Pal>], titulo: &str, e: &Estilo, saida: &Path, folha: &Path, coment: &HashMap<&str, Coment>, fonte: &ab_glyph::FontVec) -> Result<()> {
    let (w, h) = probe_wh(trecho)?;
    let n_corte = (dur * FPS as f64) as usize;
    let n_abre = coment.get("abre").map(|c| (c.dur * FPS as f64) as usize).unwrap_or(0);
    let n_fecha = coment.get("fecha").map(|c| (c.dur * FPS as f64) as usize).unwrap_or(0);
    let total = n_abre + n_corte + n_fecha;
    let filtros: Vec<(String, i32)> = pls.iter().map(|t| filtro(&t.pl, w, h)).collect();
    let lims = quadros_de_troca(trecho, t0, n_corte, pls)?;

    // som: [comentário de abertura] + o corte + [comentário de fecho], cada um no mesmo volume, depois juntos
    let nivel = format!("loudnorm=I={}:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo", e.volume);
    let mut entradas: Vec<String> = Vec::new();
    let mut fs: Vec<String> = Vec::new();
    let mut junta = String::new();
    let mut k = 1;
    let mut entra = |args: Vec<String>, extra: String, entradas: &mut Vec<String>| {
        entradas.extend(args);
        fs.push(format!("[{k}:a]{extra}{nivel}[a{k}]"));
        junta += &format!("[a{k}]");
        k += 1;
    };
    if let Some(c) = coment.get("abre") {
        entra(vec!["-t".into(), format!("{:.3}", n_abre as f64 / FPS as f64), "-i".into(), c.arquivo.display().to_string()], String::new(), &mut entradas);
    }
    let dc = n_corte as f64 / FPS as f64;
    entra(
        vec!["-ss".into(), format!("{t0:.3}"), "-t".into(), format!("{dc:.3}"), "-i".into(), trecho.display().to_string()],
        format!("afade=t=in:d=0.04,afade=t=out:st={:.3}:d=0.1,", (dc - 0.1).max(0.0)),
        &mut entradas,
    );
    if let Some(c) = coment.get("fecha") {
        entra(vec!["-t".into(), format!("{:.3}", n_fecha as f64 / FPS as f64), "-i".into(), c.arquivo.display().to_string()], String::new(), &mut entradas);
    }
    let nin = k - 1;
    let filtro_som = format!("{};{junta}concat=n={nin}:v=0:a=1,loudnorm=I={}:TP=-1.5:LRA=11[som]", fs.join(";"), e.volume);
    let mut enc = Command::new(ffmpeg())
        .args(["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", &format!("{L}x{A}"), "-r", &FPS.to_string(), "-i", "-"])
        .args(&entradas)
        .args(["-filter_complex", &filtro_som, "-map", "0:v", "-map", "[som]"])
        .args(codificador())
        .args(["-pix_fmt", "yuv420p", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest"])
        .arg(saida)
        .stdin(Stdio::piped())
        .spawn()
        .context("ffmpeg (codificar o corte)")?;
    let mut sin = enc.stdin.take().unwrap();

    let img_titulo = (e.titulo && !titulo.is_empty()).then(|| texto::titulo(fonte, &if e.maiusculas { titulo.to_uppercase() } else { titulo.to_string() }, e.tamanho_titulo, texto::cor(&e.cor_destaque), texto::cor(&e.cor_titulo_texto)));
    let barra = texto::cor(&e.cor_destaque);
    let (normal, contorno) = (texto::cor(&e.cor_legenda), texto::cor(&e.cor_contorno));
    let mut cache_leg: HashMap<(char, usize), Legenda> = HashMap::new();
    let mut cache_img: HashMap<(char, usize, usize), RgbaImage> = HashMap::new();
    let guardar: Vec<usize> = (0..6).map(|i| ((total as f64) * (i as f64 + 0.5) / 6.0) as usize).collect();
    let mut minis: Vec<(usize, RgbImage)> = Vec::new();

    let mut sobrepor = |tela: &mut Vec<u8>, kf: usize, lista: &[Vec<Pal>], t: f64, marca: char, destaque: [u8; 3], emenda: i32| {
        if let Some((gi, g)) = lista.iter().enumerate().find(|(_, g)| g[0].s - 0.03 <= t && t < g[g.len() - 1].mostra_ate) {
            let ativo = g.iter().enumerate().filter(|(_, p)| p.s - 0.03 <= t).map(|(i, _)| i).last().unwrap_or(0);
            let leg = cache_leg.entry((marca, gi)).or_insert_with(|| Legenda::new(fonte, &g.iter().map(|p| p.w.clone()).collect::<Vec<_>>(), e.tamanho_legenda));
            let img = cache_img.entry((marca, gi, ativo)).or_insert_with(|| leg.render(ativo, normal, destaque, contorno));
            colar(tela, img, L as f32 / 2.0, A as f32 * e.altura_legenda);
        }
        if let Some(t) = &img_titulo {
            colar(tela, t, L as f32 / 2.0, emenda as f32);
        }
        if e.barra {
            let fim = (L as f64 * (kf + 1) as f64 / total as f64) as u32;
            for y in A - 12..A {
                for x in 0..fim.min(L) {
                    let i = ((y * L + x) * 3) as usize;
                    tela[i..i + 3].copy_from_slice(&barra);
                }
            }
        }
        if guardar.contains(&kf) {
            let im = RgbImage::from_raw(L, A, tela.clone()).unwrap();
            minis.push((kf, imageops::resize(&im, 360, 640, imageops::FilterType::Triangle)));
        }
    };

    let fb = (L * A * 3) as usize;
    let destaque = texto::cor(&e.cor_destaque);
    let meu = texto::cor(&e.cor_comentario);
    let escurecer = |b: &[u8]| -> Vec<u8> { b.iter().map(|v| (*v as f32 * 0.4) as u8).collect() };
    let mut kf = 0usize;
    // abertura: o primeiro quadro do corte, parado e escurecido, com a fala da pessoa
    if let Some(c) = coment.get("abre") {
        let (mut ch, mut rd) = base_frames(trecho, t0, 1, &filtros[0].0)?;
        let mut b = vec![0u8; fb];
        rd.read_exact(&mut b).context("primeiro quadro")?;
        let _ = ch.wait();
        let parado = escurecer(&b);
        for i in 0..n_abre {
            let mut tela = parado.clone();
            sobrepor(&mut tela, kf, &c.grupos, i as f64 / FPS as f64, 'a', meu, filtros[0].1);
            sin.write_all(&tela)?;
            kf += 1;
        }
    }
    let mut ultimo = vec![0u8; fb];
    for (si, (f, emenda)) in filtros.iter().enumerate() {
        let a = lims[si];
        let b = lims.get(si + 1).copied().unwrap_or(n_corte);
        if b <= a {
            continue;
        }
        let (mut ch, mut rd) = base_frames(trecho, t0 + a as f64 / FPS as f64, b - a, f)?;
        let mut tela = vec![0u8; fb];
        for q in a..b {
            if rd.read_exact(&mut tela).is_err() {
                // o trecho acabou antes (vídeo mais curto): repete o último quadro
                tela.copy_from_slice(&ultimo);
            }
            ultimo.copy_from_slice(&tela);
            let mut t2 = tela.clone();
            sobrepor(&mut t2, kf, grupos, q as f64 / FPS as f64, 'c', destaque, *emenda);
            sin.write_all(&t2)?;
            kf += 1;
        }
        let _ = ch.kill();
        let _ = ch.wait();
    }
    if let Some(c) = coment.get("fecha") {
        let parado = escurecer(&ultimo);
        for i in 0..n_fecha {
            let mut tela = parado.clone();
            sobrepor(&mut tela, kf, &c.grupos, i as f64 / FPS as f64, 'f', meu, filtros.last().unwrap().1);
            sin.write_all(&tela)?;
            kf += 1;
        }
    }
    drop(sin);
    let st = enc.wait()?;
    if !st.success() {
        bail!("o ffmpeg não fechou o corte ({st})");
    }
    minis.sort_by_key(|m| m.0);
    if !minis.is_empty() {
        let mut f: RgbImage = ImageBuffer::from_pixel(360 * minis.len() as u32, 640, Rgb([0, 0, 0]));
        for (i, (_, m)) in minis.iter().enumerate() {
            imageops::replace(&mut f, m, (i * 360) as i64, 0);
        }
        f.save(folha)?;
    }
    Ok(())
}

fn nome_de_arquivo(t: &str) -> String {
    let mut o = String::new();
    for c in t.to_lowercase().chars() {
        let c = match c {
            'á' | 'à' | 'â' | 'ã' | 'ä' => 'a',
            'é' | 'ê' | 'è' | 'ë' => 'e',
            'í' | 'ì' | 'î' | 'ï' => 'i',
            'ó' | 'ô' | 'õ' | 'ò' | 'ö' => 'o',
            'ú' | 'ù' | 'û' | 'ü' => 'u',
            'ç' => 'c',
            'ñ' => 'n',
            c if c.is_ascii_alphanumeric() => c,
            _ => '-',
        };
        if c != '-' || !o.ends_with('-') {
            o.push(c);
        }
    }
    let s: String = o.trim_matches('-').chars().take(50).collect();
    if s.is_empty() { "corte".into() } else { s.trim_end_matches('-').to_string() }
}

fn palavras(arq: &Path, ini: Option<f64>, dur: Option<f64>, tmp: &Path, lingua: &str, modelo: &str) -> Result<Vec<Word>> {
    std::fs::create_dir_all(tmp)?;
    let wav = tmp.join(format!("palavras_{}.wav", std::process::id()));
    let mut c = Command::new(ffmpeg());
    c.args(["-v", "error", "-nostdin", "-y"]);
    if let Some(i) = ini {
        c.args(["-ss", &format!("{i:.3}")]);
    }
    c.arg("-i").arg(arq);
    if let Some(d) = dur {
        c.args(["-t", &format!("{d:.3}")]);
    }
    c.args(["-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le"]).arg(&wav);
    crate::util::run(&mut c)?;
    let to = TranscribeOpts { model: modelo.into(), lang: if lingua.is_empty() { "auto".into() } else { lingua.into() }, threads: 8, prompt: None, dtw: false };
    let w = transcribe::transcribe(&wav, tmp, &to)?;
    let _ = std::fs::remove_file(&wav);
    Ok(juntar_numeros(w))
}

fn comentarios(pasta: &Path, n: usize, lingua: &str, e: &Estilo, modelo: &str) -> Result<HashMap<&'static str, Coment>> {
    let mut out = HashMap::new();
    let exts = ["m4a", "mp3", "wav", "aac", "ogg", "opus", "flac", "aiff", "aif", "mp4", "mov", "webm"];
    for lado in ["abre", "fecha"] {
        let mut arqs: Vec<PathBuf> = std::fs::read_dir(pasta.join("comentarios"))
            .into_iter()
            .flatten()
            .flatten()
            .map(|x| x.path())
            .filter(|p| {
                p.file_stem().and_then(|s| s.to_str()) == Some(&format!("{n:02}-{lado}")) && p.extension().and_then(|x| x.to_str()).is_some_and(|x| exts.contains(&x.to_lowercase().as_str()))
            })
            .collect();
        arqs.sort();
        let Some(a) = arqs.first() else { continue };
        let som = audio(a, None, None)?;
        if som.len() < TAXA / 2 {
            continue;
        }
        let ws = palavras(a, None, None, &pasta.join("trechos"), lingua, modelo)?;
        let texto = ws.iter().map(|w| w.word.as_str()).collect::<Vec<_>>().join(" ");
        out.insert(lado, Coment { arquivo: a.clone(), dur: som.len() as f64 / TAXA as f64 + 0.25, grupos: grupos_de_legenda(&ws, e), texto });
    }
    Ok(out)
}

pub fn cortar(a: &CortarArgs) -> Result<()> {
    let pasta = &a.pasta;
    let info = ler_json(&pasta.join("info.json"));
    let dado = ler_json(&pasta.join("momentos-conferidos.json"));
    let (Some(info), Some(dado)) = (info, dado) else { bail!("Rode antes o `vf cortes ouvir` e o `vf cortes conferir` nessa pasta.") };
    let mut e: Estilo = Estilo::default();
    if let Some(x) = ler_json(&pasta.join("estilo.json")) {
        let mut base = serde_json::to_value(&e)?;
        if let (Some(b), Some(o)) = (base.as_object_mut(), x.as_object()) {
            for (k, v) in o {
                b.insert(k.clone(), v.clone());
            }
        }
        e = serde_json::from_value(base)?;
    }
    let audio_live = std::fs::read_dir(pasta)?
        .flatten()
        .map(|x| x.path())
        .find(|p| p.file_name().and_then(|n| n.to_str()).is_some_and(|n| n.starts_with("audio.") && !n.ends_with(".part") && !n.ends_with(".ytdl")))
        .context("o áudio da live sumiu da pasta (rode o ouvir de novo)")?;
    let lingua = ler_json(&pasta.join("transcricao.json")).and_then(|t| t["lingua"].as_str().map(String::from)).unwrap_or_default();
    let (trechos, cortes) = (pasta.join("trechos"), pasta.join("cortes"));
    std::fs::create_dir_all(&trechos)?;
    std::fs::create_dir_all(&cortes)?;
    let mut tempos = Tempos::new(pasta);
    let escolhidos: Vec<Value> = dado["momentos"].as_array().into_iter().flatten().filter(|m| if a.so > 0 { m["n"].as_u64() == Some(a.so as u64) } else { m["manter"] == true }).cloned().collect();
    if escolhidos.is_empty() {
        bail!("Nenhum momento marcado para o corte.");
    }
    let forcada: Option<[i32; 4]> = if a.camera.is_empty() {
        None
    } else {
        let v: Vec<i32> = a.camera.split(',').map(|x| x.trim().parse()).collect::<Result<_, _>>().context("--camera x,y,largura,altura")?;
        Some([v[0], v[1], v[2], v[3]])
    };
    let modelo_rosto = modelos_dir().join(YUNET.0);
    let rostos = if modelo_rosto.exists() { Some(Rostos::carregar(&modelo_rosto)?) } else { None };
    if rostos.is_none() && forcada.is_none() && a.modo.is_empty() {
        eprintln!("aviso: sem o modelo de rostos ({}): rode `vf cortes preparar`; os cortes saem com o vídeo no meio", modelo_rosto.display());
    }
    let fonte = texto::carregar_fonte()?;
    let link = info["link"].as_str().unwrap_or("").to_string();
    tempos.comeca("cortar");
    let mut feitos: Vec<Value> = ler_json(&cortes.join("cortes.json")).and_then(|v| v.as_array().cloned()).unwrap_or_default();

    struct Pronto {
        m: Value,
        trecho: PathBuf,
        t0: f64,
        dur: f64,
        pls: Vec<Trecho>,
    }
    // 1ª passada: baixar, alinhar e achar a câmera de todos, para os cortes de uma live concordarem nela
    let mut prontos: Vec<Pronto> = Vec::new();
    for m in &escolhidos {
        let n = m["n"].as_u64().unwrap_or(0) as usize;
        let (ini, fim) = (m["inicio_s"].as_f64().unwrap_or(0.0), m["fim_s"].as_f64().unwrap_or(0.0));
        println!("momento {n}: {} a {} ({})", m["inicio"].as_str().unwrap_or(""), m["fim"].as_str().unwrap_or(""), m["titulo"].as_str().unwrap_or(""));
        let trecho = baixar_trecho(&link, &trechos, n, ini, fim, &a.cookies)?;
        let pedido = (ini - MARGEM).max(0.0);
        let som = audio(&trecho, None, None)?;
        let (comeco, mut certeza) = alinhar(&som, &audio_live, pedido)?;
        let mut t0 = ini - comeco;
        let dur = fim - ini;
        if t0 < 0.0 || t0 + dur > som.len() as f64 / TAXA as f64 + 0.5 {
            t0 = MARGEM.min(ini);
            certeza = 0.0;
        }
        println!("    trecho baixado; começa em {} da live ({})", relogio_d(comeco), if certeza >= 6.0 { "som conferido" } else { "sem conferir pelo som" });
        let (w, h) = probe_wh(&trecho)?;
        let cada = if dur <= 75.0 { 0.5 } else { 1.0 };
        let quadros = amostrar(&trecho, t0, dur, cada, w, h)?;
        if quadros.is_empty() {
            bail!("Não consegui ler o vídeo do trecho {n}.");
        }
        let meio = crate::reverso::grab(&trecho, Some(t0 + dur / 2.0), None, None, false)?;
        RgbImage::from_raw(meio.0, meio.1, meio.2).context("quadro")?.save(trechos.join(format!("{n:02}-quadro.jpg")))?;
        let achados: Vec<Vec<Caixa>> = match &rostos {
            Some(r) => quadros.par_iter().map(|q| r.em(q).unwrap_or_default()).collect(),
            None => vec![vec![]; quadros.len()],
        };
        let escala = w as f32 / AW as f32;
        let pls = planos(&quadros, &achados, &a.modo, forcada, cada, escala);
        prontos.push(Pronto { m: m.clone(), trecho, t0, dur, pls });
    }
    let com_camera: Vec<[i32; 4]> = prontos.iter().flat_map(|p| p.pls.iter()).filter(|s| s.pl.modo == "facecam").filter_map(|s| s.pl.camera).collect();
    if !com_camera.is_empty() && forcada.is_none() && a.modo.is_empty() {
        let m = |i: usize| mediana(&mut com_camera.iter().map(|c| c[i] as f32).collect::<Vec<_>>()) as i32;
        let comum = [m(0), m(1), m(2), m(3)];
        for p in prontos.iter_mut() {
            for s in p.pls.iter_mut() {
                if s.pl.modo == "sem" {
                    // aqui não achou rosto, mas a live tem câmera: usa o lugar dela
                    s.pl = Plano { modo: "facecam".into(), camera: Some(comum), rosto: None };
                }
            }
        }
    }
    let cam: serde_json::Map<String, Value> = prontos.iter().map(|p| (p.m["n"].to_string(), json!(p.pls))).collect();
    write_json(&pasta.join("camera.json"), &cam)?;

    // 2ª passada: as palavras e o corte
    for p in &prontos {
        let m = &p.m;
        let n = m["n"].as_u64().unwrap_or(0) as usize;
        let ws = palavras(&p.trecho, Some(p.t0), Some(p.dur), &trechos, &lingua, &a.modelo)?;
        let grupos = grupos_de_legenda(&ws, &e);
        let coment = comentarios(pasta, n, &lingua, &e, &a.modelo)?;
        let titulo = m["titulo"].as_str().unwrap_or("");
        let mut base = format!("{n:02}-{}", nome_de_arquivo(titulo));
        if !coment.is_empty() {
            base += "-comentado";
        }
        let saida = cortes.join(format!("{base}.mp4"));
        let modos: Vec<String> = p.pls.iter().map(|s| s.pl.modo.clone()).fold(Vec::new(), |mut v, x| {
            if !v.contains(&x) {
                v.push(x);
            }
            v
        });
        montar(&p.trecho, p.t0, p.dur, &p.pls, &grupos, titulo, &e, &saida, &cortes.join(format!("{base}-conferir.jpg")), &coment, &fonte)?;
        let ini_s = m["inicio_s"].as_f64().unwrap_or(0.0);
        let link_t = format!("{link}{}t={}s", if link.contains('?') { "&" } else { "?" }, ini_s as u64);
        let meu: String = ["abre", "fecha"]
            .iter()
            .filter_map(|l| coment.get(l).map(|c| format!("\n\nO SEU COMENTÁRIO ({})\n{}", if *l == "abre" { "antes" } else { "depois" }, c.texto)))
            .collect();
        let hashtags = m["hashtags"].as_array().map(|v| v.iter().filter_map(|x| x.as_str()).collect::<Vec<_>>().join(" ")).unwrap_or_default();
        std::fs::write(
            cortes.join(format!("{base}.txt")),
            format!(
                "TÍTULO\n{titulo}\n\nLEGENDA DO POST\n{}\n\nHASHTAGS\n{hashtags}\n\nDE ONDE VEIO\n{}, {} a {}\n{link_t}\n\nO QUE É DITO\n{}{meu}\n",
                m["legenda"].as_str().unwrap_or(""),
                info["canal"].as_str().unwrap_or(""),
                m["inicio"].as_str().unwrap_or(""),
                m["fim"].as_str().unwrap_or(""),
                ws.iter().map(|w| w.word.as_str()).collect::<Vec<_>>().join(" ")
            ),
        )?;
        let total_s = p.dur + coment.values().map(|c| c.dur).sum::<f64>();
        let nome = saida.file_name().unwrap().to_string_lossy().to_string();
        feitos.retain(|f| f["arquivo"].as_str() != Some(&nome));
        let mut cs: Vec<&str> = coment.keys().copied().collect();
        cs.sort();
        feitos.push(json!({"n": n, "arquivo": nome, "comentario": cs, "titulo": titulo, "inicio": m["inicio"], "fim": m["fim"],
                           "duracao": (total_s * 10.0).round() / 10.0, "modo": modos.join(" + "), "nota": m["nota"], "link": link_t}));
        println!("    corte pronto: {nome} ({total_s:.0} s, {}, {} palavras{})", modos.join(" + "), ws.len(), if cs.is_empty() { String::new() } else { format!(", com o seu comentário {}", cs.iter().map(|x| if *x == "abre" { "antes" } else { "depois" }).collect::<Vec<_>>().join(" e ")) });
    }
    feitos.sort_by_key(|f| f["n"].as_u64().unwrap_or(0));
    write_json(&cortes.join("cortes.json"), &feitos)?;
    let levou = tempos.termina();
    println!("\n{} cortes em {}: {}", prontos.len(), duracao_falada(levou), cortes.display());
    println!("Abra cada NN-...-conferir.jpg e veja: a câmera inteira em cima, o jogo embaixo, o título e a legenda legíveis.");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn w(s: &str, a: f64, b: f64) -> Word {
        Word { word: s.into(), start: a, end: b }
    }

    #[test]
    fn grupos_quebram_em_frase_pausa_e_tamanho() {
        let ws = vec![w("olha", 0.0, 0.2), w("o", 0.2, 0.3), w("mapa.", 0.3, 0.6), w("gigante", 0.7, 1.0), w("demais", 2.0, 2.3), w("\"né\"", 2.3, 2.5)];
        let g = grupos_de_legenda(&ws, &Estilo::default());
        let t: Vec<Vec<&str>> = g.iter().map(|g| g.iter().map(|p| p.w.as_str()).collect()).collect();
        assert_eq!(t, vec![vec!["OLHA", "O", "MAPA"], vec!["GIGANTE"], vec!["DEMAIS", "NÉ"]]);
        assert!((g[0][2].mostra_ate - 0.7).abs() < 1e-9);
        assert_eq!(juntar_numeros(vec![w("209", 0.0, 0.1), w(".8", 0.1, 0.2)])[0].word, "209.8");
    }

    #[test]
    fn filtros_de_enquadramento() {
        let (f, emenda) = filtro(&Plano { modo: "facecam".into(), camera: Some([1500, 40, 380, 230]), rosto: Some([1640, 80, 90, 110]) }, 1920, 1080);
        assert!(f.contains("vstack") && f.contains("crop=") && emenda > 400 && emenda < 900, "{f} {emenda}");
        let (f, _) = filtro(&Plano { modo: "cheia".into(), camera: None, rosto: Some([900, 300, 200, 240]) }, 1920, 1080);
        assert!(f.starts_with("crop=608:1080:"), "{f}");
        let (f, _) = filtro(&Plano { modo: "sem".into(), camera: None, rosto: None }, 1920, 1080);
        assert!(f.contains("gblur") && f.contains("overlay"));
        assert_eq!(nome_de_arquivo("Ele vê o MAPA!"), "ele-ve-o-mapa");
    }

    #[test]
    fn camera_parada_e_viva_vira_facecam() {
        // 8 quadros 960x540: um "rosto" pequeno vivo no canto superior direito, dentro de uma caixa com borda fixa
        let mut qs = Vec::new();
        let mut ach = Vec::new();
        for k in 0..8u32 {
            let mut q = RgbImage::from_pixel(960, 540, Rgb([40, 90, 40]));
            for y in 0..540 {
                for x in 0..960 {
                    if (x * 7 + y * 3 + k * 50) % 97 < 20 {
                        q.put_pixel(x, y, Rgb([120, 160, 60])); // o jogo mexendo
                    }
                }
            }
            for y in 20..160 {
                for x in 740..940 {
                    let borda = y == 20 || y == 159 || x == 740 || x == 939;
                    q.put_pixel(x, y, if borda { Rgb([255, 255, 255]) } else { Rgb([((x + y + k * 37) % 255) as u8, 80, 80]) });
                }
            }
            qs.push(q);
            ach.push(vec![(815.0, 60.0, 50.0, 60.0)]);
        }
        let p = planos(&qs, &ach, "", None, 0.5, 2.0);
        assert_eq!(p.len(), 1);
        assert_eq!(p[0].pl.modo, "facecam", "{:?}", p[0].pl);
        let c = p[0].pl.camera.unwrap();
        assert!((c[0] - 1484).abs() <= 12 && (c[1] - 44).abs() <= 12, "caixa encaixada nas bordas fixas (x2): {c:?}");
    }
}
