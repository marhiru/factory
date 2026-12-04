//! Pontos de qualidade de uma referência (ou do nosso render): transições, vida, arco de luz e faixa da legenda.
//! Port do antigo skills/analise/scripts/pontos.py. O `vf analyze` grava `pontos.json` sempre.
use crate::frames::{FrameStat, Shot};
use crate::reverso::grab;
use anyhow::Result;
use rayon::prelude::*;
use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Serialize, Deserialize, Debug, Default)]
pub struct Transicoes {
    pub total: usize,
    pub suaves: usize,
    pub secas: usize,
    pub dissolve_frames_mediana: f64,
    pub dissolve_s_mediana: f64,
}

#[derive(Serialize, Deserialize, Debug, Default)]
pub struct Vida {
    pub parados_pct: f64,
    pub mediana: f64,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct LuzPlano {
    pub id: usize,
    pub t: f64,
    pub dur: f64,
    /// R−B do quadro médio do meio do plano (quente > 20, frio < −20)
    pub temp: i32,
    pub luma: f32,
}

#[derive(Serialize, Deserialize, Debug, Default)]
pub struct Luz {
    pub quentes: usize,
    pub frios: usize,
    pub luma_min: f32,
    pub luma_max: f32,
    /// Q/q quente, F/f frio, · neutro (um símbolo por plano)
    pub arco: String,
    pub planos: Vec<LuzPlano>,
}

#[derive(Serialize, Deserialize, Debug, Default)]
pub struct Pontos {
    pub transicoes: Transicoes,
    pub vida: Vida,
    pub luz: Luz,
    /// faixa vertical da legenda [topo, base] em fração da altura (de cima)
    pub legenda_faixa: Option<[f64; 2]>,
}

fn median(mut v: Vec<f64>) -> f64 {
    if v.is_empty() {
        return 0.0;
    }
    v.sort_by(|a, b| a.total_cmp(b));
    v[v.len() / 2]
}

/// linhas com texto branco puro em 16 quadros: onde mora a legenda
pub fn faixa_legenda(video: &Path, dur: f64) -> Option<[f64; 2]> {
    let n = 16;
    let rows: Vec<Vec<bool>> = (0..n)
        .into_par_iter()
        .filter_map(|k| {
            let (w, h, b) = grab(video, Some(dur * (k as f64 + 0.5) / n as f64), None, Some(180), false).ok()?;
            let (w, h) = (w as usize, h as usize);
            Some(
                (0..h)
                    .map(|y| {
                        let row = &b[y * w * 3..(y + 1) * w * 3];
                        let white = row.chunks_exact(3).filter(|p| p[0].min(p[1]).min(p[2]) > 225).count();
                        (4..=(w as f64 * 0.35) as usize).contains(&white)
                    })
                    .collect(),
            )
        })
        .collect();
    let h = rows.first()?.len();
    let hits: Vec<usize> = (0..h).map(|y| rows.iter().filter(|r| r.get(y).copied().unwrap_or(false)).count()).collect();
    let ys: Vec<usize> = (0..h).filter(|&y| hits[y] as f64 >= rows.len() as f64 * 0.4).collect();
    let (a, b) = (*ys.first()?, *ys.last()? + 1);
    Some([(a as f64 / h as f64 * 100.0).round() / 100.0, (b as f64 / h as f64 * 100.0).round() / 100.0])
}

pub fn medir(video: &Path, shots: &[Shot], frames: &[FrameStat], xfades: &[(usize, usize)], fps: f64, dur: f64) -> Result<Pontos> {
    let total = shots.len().saturating_sub(1);
    let suaves = shots.iter().skip(1).filter(|s| xfades.iter().any(|(a, c)| *a <= s.a + 2 && s.a <= c + 2)).count();
    let dis: Vec<f64> = xfades.iter().map(|(a, c)| (c - a) as f64).collect();
    let dm = median(dis.clone());
    let slow: Vec<f64> = frames.iter().map(|f| f.slow as f64).collect();
    let parados = if slow.is_empty() { 0.0 } else { 100.0 * slow.iter().filter(|v| **v < 0.01).count() as f64 / slow.len() as f64 };
    let planos: Vec<LuzPlano> = shots
        .par_iter()
        .map(|s| {
            let temp = grab(video, Some((s.ta + s.tb) / 2.0), None, Some(8), false)
                .map(|(_, _, b)| {
                    let n = (b.len() / 3).max(1) as i64;
                    let (r, bl) = b.chunks_exact(3).fold((0i64, 0i64), |(r, bl), p| (r + p[0] as i64, bl + p[2] as i64));
                    ((r - bl) / n) as i32
                })
                .unwrap_or(0);
            LuzPlano { id: s.id, t: (s.ta * 100.0).round() / 100.0, dur: (s.dur * 100.0).round() / 100.0, temp, luma: (s.luma * 1000.0).round() / 1000.0 }
        })
        .collect();
    let sym = |t: i32| if t > 40 { 'Q' } else if t > 20 { 'q' } else if t < -40 { 'F' } else if t < -20 { 'f' } else { '·' };
    Ok(Pontos {
        transicoes: Transicoes {
            total,
            suaves,
            secas: total - suaves,
            dissolve_frames_mediana: dm,
            dissolve_s_mediana: if dis.is_empty() { 0.0 } else { (dm / fps * 1000.0).round() / 1000.0 },
        },
        vida: Vida { parados_pct: (parados * 100.0).round() / 100.0, mediana: (median(slow) * 1000.0).round() / 1000.0 },
        luz: Luz {
            quentes: planos.iter().filter(|p| p.temp > 20).count(),
            frios: planos.iter().filter(|p| p.temp < -20).count(),
            luma_min: planos.iter().map(|p| p.luma).fold(f32::MAX, f32::min).min(1.0),
            luma_max: planos.iter().map(|p| p.luma).fold(0.0, f32::max),
            arco: planos.iter().map(|p| sym(p.temp)).collect(),
            planos,
        },
        legenda_faixa: faixa_legenda(video, dur),
    })
}

/// a partir de uma pasta já analisada (shots.json, frames.jsonl, source.* ou o vídeo dado)
pub fn de_pasta(dir: &Path, video: Option<&Path>) -> Result<Pontos> {
    #[derive(Deserialize)]
    struct S {
        fps: f64,
        duration: f64,
        shots: Vec<Shot>,
        #[serde(default)]
        xfade: Vec<[usize; 2]>,
        #[serde(default)]
        source: String,
    }
    let s: S = serde_json::from_slice(&std::fs::read(dir.join("shots.json"))?)?;
    let frames: Vec<FrameStat> = std::fs::read_to_string(dir.join("frames.jsonl"))?.lines().filter(|l| !l.trim().is_empty()).map(serde_json::from_str).collect::<Result<_, _>>()?;
    let v = match video {
        Some(v) => v.to_path_buf(),
        None => std::fs::read_dir(dir)?
            .filter_map(|e| e.ok().map(|e| e.path()))
            .find(|p| p.file_stem().is_some_and(|s| s == "source"))
            .unwrap_or_else(|| s.source.clone().into()),
    };
    let xf: Vec<(usize, usize)> = s.xfade.iter().map(|x| (x[0], x[1])).collect();
    medir(&v, &s.shots, &frames, &xf, s.fps, s.duration)
}

pub fn resumo(p: &Pontos) -> String {
    let t = &p.transicoes;
    format!(
        "- Transições: {}/{} suaves ({} secas) · dissolve mediano {} f ({} s)\n- Vida: {}% de frames parados · mediana {}\n- Luz: arco `{}` (Q/q quente, F/f frio) · luma {}-{}\n- Legenda: faixa vertical {}\n",
        t.suaves,
        t.total,
        t.secas,
        t.dissolve_frames_mediana,
        t.dissolve_s_mediana,
        p.vida.parados_pct,
        p.vida.mediana,
        p.luz.arco,
        p.luz.luma_min,
        p.luz.luma_max,
        p.legenda_faixa.map(|f| format!("{:.2}-{:.2} da altura", f[0], f[1])).unwrap_or("não detectada".into())
    )
}
