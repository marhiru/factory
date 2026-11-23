//! Texto na tela dos cortes: legenda (contorno + palavra falada em destaque) e caixa do título, com fonte TTF.
use ab_glyph::{Font, FontVec, PxScale, ScaleFont};
use anyhow::{Context, Result};
use image::{Rgba, RgbaImage};
use std::path::PathBuf;

pub const L: u32 = 1080;

pub fn carregar_fonte() -> Result<FontVec> {
    let mut cands: Vec<PathBuf> = vec![super::modelos_dir().join(super::ANTON.0)];
    cands.extend(
        ["/System/Library/Fonts/Supplemental/Impact.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"].iter().map(PathBuf::from),
    );
    for p in cands {
        if let Ok(b) = std::fs::read(&p) {
            if let Ok(f) = FontVec::try_from_vec(b) {
                return Ok(f);
            }
        }
    }
    None.context("nenhuma fonte: rode `vf cortes preparar` (baixa a Anton)")
}

pub fn cor(h: &str) -> [u8; 3] {
    let h = h.trim_start_matches('#');
    let p = |i: usize| u8::from_str_radix(h.get(i..i + 2).unwrap_or("ff"), 16).unwrap_or(255);
    [p(0), p(2), p(4)]
}

pub fn largura(f: &FontVec, px: f32, s: &str) -> f32 {
    let sf = f.as_scaled(PxScale::from(px));
    let mut w = 0.0;
    let mut ant = None;
    for c in s.chars() {
        let g = sf.glyph_id(c);
        if let Some(a) = ant {
            w += sf.kern(a, g);
        }
        w += sf.h_advance(g);
        ant = Some(g);
    }
    w
}

/// desenha `s` com a linha de base em y0+ascent numa máscara de cobertura (w x h)
fn pintar(f: &FontVec, px: f32, s: &str, x0: f32, y0: f32, w: u32, h: u32, m: &mut [f32]) {
    let sf = f.as_scaled(PxScale::from(px));
    let mut x = x0;
    let mut ant = None;
    for c in s.chars() {
        let id = sf.glyph_id(c);
        if let Some(a) = ant {
            x += sf.kern(a, id);
        }
        let g = id.with_scale_and_position(PxScale::from(px), ab_glyph::point(x, y0 + sf.ascent()));
        if let Some(o) = f.outline_glyph(g) {
            let b = o.px_bounds();
            o.draw(|gx, gy, v| {
                let (px_, py_) = (b.min.x as i32 + gx as i32, b.min.y as i32 + gy as i32);
                if px_ >= 0 && py_ >= 0 && (px_ as u32) < w && (py_ as u32) < h {
                    let i = (py_ as u32 * w + px_ as u32) as usize;
                    m[i] = m[i].max(v);
                }
            });
        }
        x += sf.h_advance(id);
        ant = Some(id);
    }
}

/// contorno: dilata a cobertura por um disco de raio r
fn dilatar(m: &[f32], w: u32, h: u32, r: i32) -> Vec<f32> {
    let mut o = vec![0f32; m.len()];
    let disco: Vec<(i32, i32)> = (-r..=r).flat_map(|dy| (-r..=r).map(move |dx| (dx, dy))).filter(|(dx, dy)| dx * dx + dy * dy <= r * r).collect();
    for y in 0..h as i32 {
        for x in 0..w as i32 {
            let v = m[(y as u32 * w + x as u32) as usize];
            if v <= 0.02 {
                continue;
            }
            for (dx, dy) in &disco {
                let (a, b) = (x + dx, y + dy);
                if a >= 0 && b >= 0 && (a as u32) < w && (b as u32) < h {
                    let i = (b as u32 * w + a as u32) as usize;
                    if o[i] < v {
                        o[i] = v;
                    }
                }
            }
        }
    }
    o
}

/// uma legenda (grupo de palavras): contorno calculado uma vez, a palavra ativa muda só a cor
pub struct Legenda {
    pub w: u32,
    pub h: u32,
    contorno: Vec<f32>,
    palavras: Vec<Vec<f32>>,
}

impl Legenda {
    pub fn new(f: &FontVec, textos: &[String], tamanho: f32) -> Legenda {
        let mut tam = tamanho;
        let (larg, total, esp) = loop {
            let esp = largura(f, tam, " ");
            let larg: Vec<f32> = textos.iter().map(|t| largura(f, tam, t)).collect();
            let total = larg.iter().sum::<f32>() + esp * (textos.len().saturating_sub(1)) as f32;
            if total <= (L - 120) as f32 || tam <= 40.0 {
                break (larg, total, esp);
            }
            tam -= 6.0;
        };
        let borda = (tam as i32 / 10).max(6);
        let (w, h) = ((total as i32 + 4 * borda) as u32, (tam * 1.5) as u32 + 4 * borda as u32);
        let mut x = 2.0 * borda as f32;
        let mut uniao = vec![0f32; (w * h) as usize];
        let mut palavras = Vec::new();
        for (i, t) in textos.iter().enumerate() {
            let mut m = vec![0f32; (w * h) as usize];
            pintar(f, tam, t, x, 2.0 * borda as f32, w, h, &mut m);
            for (u, v) in uniao.iter_mut().zip(&m) {
                *u = u.max(*v);
            }
            palavras.push(m);
            x += larg[i] + esp;
        }
        Legenda { w, h, contorno: dilatar(&uniao, w, h, borda), palavras }
    }

    pub fn render(&self, ativo: usize, normal: [u8; 3], destaque: [u8; 3], contorno: [u8; 3]) -> RgbaImage {
        let mut img = RgbaImage::new(self.w, self.h);
        for (i, p) in img.pixels_mut().enumerate() {
            let s = self.contorno[i];
            let (mut cf, mut a) = ([contorno[0] as f32, contorno[1] as f32, contorno[2] as f32], s);
            for (k, m) in self.palavras.iter().enumerate() {
                let v = m[i];
                if v > 0.0 {
                    let c = if k == ativo { destaque } else { normal };
                    for j in 0..3 {
                        cf[j] = cf[j] * (1.0 - v) + c[j] as f32 * v;
                    }
                    a = a.max(v);
                }
            }
            *p = Rgba([cf[0] as u8, cf[1] as u8, cf[2] as u8, (a * 255.0) as u8]);
        }
        img
    }
}

/// caixa do título: até 2 linhas, cantos arredondados, sombra suave
pub fn titulo(f: &FontVec, texto: &str, tamanho: f32, fundo: [u8; 3], cor_texto: [u8; 3]) -> RgbaImage {
    let mut tam = tamanho;
    let linhas = loop {
        let mut linhas: Vec<String> = Vec::new();
        let mut atual = String::new();
        for p in texto.split_whitespace() {
            let tenta = if atual.is_empty() { p.to_string() } else { format!("{atual} {p}") };
            if largura(f, tam, &tenta) <= (L - 200) as f32 || atual.is_empty() {
                atual = tenta;
            } else {
                linhas.push(std::mem::replace(&mut atual, p.to_string()));
            }
        }
        linhas.push(atual);
        if linhas.len() <= 2 || tam <= 40.0 {
            break linhas;
        }
        tam -= 4.0;
    };
    let alt_linha = (tam * 1.28) as u32;
    let larg = linhas.iter().map(|l| largura(f, tam, l)).fold(0.0, f32::max) as u32 + 72;
    let alt = alt_linha * linhas.len() as u32 + 40;
    let (w, h) = (larg + 16, alt + 16);
    let mut img = RgbaImage::new(w, h);
    let caixa = |x: f32, y: f32, x0: f32, y0: f32, x1: f32, y1: f32, r: f32| -> f32 {
        // cobertura 0-1 de um retângulo arredondado (borda suavizada em 1 px)
        let dx = (x0 + r - x).max(x - (x1 - r)).max(0.0);
        let dy = (y0 + r - y).max(y - (y1 - r)).max(0.0);
        let d = (dx * dx + dy * dy).sqrt() - r;
        let fora = (x0 - x).max(x - x1).max(y0 - y).max(y - y1);
        (0.5 - d.max(fora)).clamp(0.0, 1.0)
    };
    for y in 0..h {
        for x in 0..w {
            let (fx, fy) = (x as f32 + 0.5, y as f32 + 0.5);
            let sombra = caixa(fx, fy, 12.0, 12.0, larg as f32 + 12.0, alt as f32 + 12.0, 22.0) * 110.0 / 255.0;
            let c = caixa(fx, fy, 4.0, 4.0, larg as f32 + 4.0, alt as f32 + 4.0, 22.0);
            let a = c + sombra * (1.0 - c);
            let rgb = [0, 1, 2].map(|j| if a > 0.0 { ((fundo[j] as f32 * c) / a) as u8 } else { 0 });
            img.put_pixel(x, y, Rgba([rgb[0], rgb[1], rgb[2], (a * 255.0) as u8]));
        }
    }
    let mut m = vec![0f32; (w * h) as usize];
    for (i, l) in linhas.iter().enumerate() {
        let x0 = 4.0 + (larg as f32 - largura(f, tam, l)) / 2.0;
        pintar(f, tam, l, x0, 4.0 + 14.0 + (i as u32 * alt_linha) as f32, w, h, &mut m);
    }
    for (i, p) in img.pixels_mut().enumerate() {
        let v = m[i];
        if v > 0.0 {
            for j in 0..3 {
                p[j] = (p[j] as f32 * (1.0 - v) + cor_texto[j] as f32 * v) as u8;
            }
        }
    }
    img
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn legenda_e_titulo() {
        let Ok(f) = carregar_fonte() else { return };
        let l = Legenda::new(&f, &["OLHA".into(), "ESSE".into(), "MAPA".into()], 92.0);
        let img = l.render(1, [255, 255, 255], [255, 214, 10], [0, 0, 0]);
        assert!(img.width() > 200 && img.width() <= L);
        assert!(img.pixels().any(|p| p[0] == 255 && p[1] == 214 && p[3] == 255), "palavra ativa em destaque");
        assert!(img.pixels().any(|p| p[0] == 0 && p[3] == 255), "contorno");
        let t = titulo(&f, "UM TÍTULO BEM COMPRIDO PARA QUEBRAR EM DUAS LINHAS NA CAIXA", 62.0, [255, 214, 10], [17, 17, 17]);
        assert!(t.width() <= L + 16);
    }
}
