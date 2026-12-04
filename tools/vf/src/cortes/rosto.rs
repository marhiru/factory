//! Rostos com o YuNet (opencv_zoo, ONNX) rodando em Rust puro pelo `tract`, sem OpenCV.
//! Mesma decodificação do `cv::FaceDetectorYN`: escalas 8/16/32, nota = sqrt(cls·obj), NMS.
use anyhow::{Context, Result};
use image::RgbImage;
use std::path::Path;
use tract_onnx::prelude::*;

const LADO: usize = 640; // a entrada do modelo é fixa
type Plano = SimplePlan<TypedFact, Box<dyn TypedOp>, Graph<TypedFact, Box<dyn TypedOp>>>;

pub struct Rostos {
    plano: Plano,
    pub nota_min: f32,
}

/// (x, y, w, h) em pixels da imagem dada
pub type Caixa = (f32, f32, f32, f32);

impl Rostos {
    pub fn carregar(modelo: &Path) -> Result<Rostos> {
        let plano = tract_onnx::onnx()
            .model_for_path(modelo)
            .with_context(|| format!("ler {}", modelo.display()))?
            .with_input_fact(0, f32::fact([1, 3, LADO, LADO]).into())?
            .into_optimized()?
            .into_runnable()?;
        Ok(Rostos { plano, nota_min: 0.7 })
    }

    pub fn em(&self, img: &RgbImage) -> Result<Vec<Caixa>> {
        let (w, h) = img.dimensions();
        let s = LADO as f32 / w.max(h) as f32;
        let (rw, rh) = (((w as f32 * s) as u32).max(1), ((h as f32 * s) as u32).max(1));
        let r = image::imageops::resize(img, rw, rh, image::imageops::FilterType::Triangle);
        let x = tract_ndarray::Array4::from_shape_fn((1, 3, LADO, LADO), |(_, c, y, xx)| {
            if (xx as u32) < rw && (y as u32) < rh {
                r.get_pixel(xx as u32, y as u32)[2 - c] as f32 // o modelo espera BGR
            } else {
                0.0
            }
        });
        let o = self.plano.run(tvec!(Tensor::from(x).into()))?;
        let mut dets: Vec<(Caixa, f32)> = Vec::new();
        for (k, st) in [8usize, 16, 32].iter().enumerate() {
            let cls = o[k].as_slice::<f32>()?;
            let obj = o[3 + k].as_slice::<f32>()?;
            let bb = o[6 + k].as_slice::<f32>()?;
            let cols = LADO / st;
            let st = *st as f32;
            for i in 0..cls.len() {
                let nota = (cls[i].clamp(0.0, 1.0) * obj[i].clamp(0.0, 1.0)).sqrt();
                if nota < self.nota_min {
                    continue;
                }
                let (lin, col) = ((i / cols) as f32, (i % cols) as f32);
                let cx = (col + bb[i * 4]) * st;
                let cy = (lin + bb[i * 4 + 1]) * st;
                let bw = bb[i * 4 + 2].exp() * st;
                let bh = bb[i * 4 + 3].exp() * st;
                dets.push((((cx - bw / 2.0) / s, (cy - bh / 2.0) / s, bw / s, bh / s), nota));
            }
        }
        Ok(nms(dets, 0.3).into_iter().take(50).collect())
    }
}

fn iou(a: &Caixa, b: &Caixa) -> f32 {
    let (x1, y1) = (a.0.max(b.0), a.1.max(b.1));
    let (x2, y2) = ((a.0 + a.2).min(b.0 + b.2), (a.1 + a.3).min(b.1 + b.3));
    let i = (x2 - x1).max(0.0) * (y2 - y1).max(0.0);
    i / (a.2 * a.3 + b.2 * b.3 - i).max(1e-6)
}

fn nms(mut d: Vec<(Caixa, f32)>, lim: f32) -> Vec<Caixa> {
    d.sort_by(|a, b| b.1.total_cmp(&a.1));
    let mut out: Vec<Caixa> = Vec::new();
    for (c, _) in d {
        if out.iter().all(|o| iou(o, &c) < lim) {
            out.push(c);
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nms_junta_sobrepostos() {
        let d = vec![((0.0, 0.0, 10.0, 10.0), 0.9), ((1.0, 1.0, 10.0, 10.0), 0.8), ((50.0, 50.0, 10.0, 10.0), 0.75)];
        assert_eq!(nms(d, 0.3).len(), 2);
    }

    /// precisa do modelo baixado (`vf cortes preparar`) e de VF_TESTE_ROSTO=<foto com um rosto>
    #[test]
    #[ignore]
    fn acha_rosto_numa_foto() {
        let m = super::super::modelos_dir().join(super::super::YUNET.0);
        let f = std::env::var("VF_TESTE_ROSTO").unwrap();
        let r = Rostos::carregar(&m).unwrap();
        let c = r.em(&image::open(f).unwrap().to_rgb8()).unwrap();
        assert!(!c.is_empty());
    }
}
