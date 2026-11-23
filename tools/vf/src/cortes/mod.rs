//! `vf cortes`: uma live (YouTube, Twitch, Kick), podcast ou vídeo longo vira cortes verticais prontos.
//! Port em Rust das ferramentas do pacote `cortes-de-live` (ver skills/cortes/ORIGEM.md).
//!
//! vf cortes preparar [--conferir]              ffmpeg, yt-dlp, whisper-cli, modelos (whisper, rosto YuNet, fonte Anton)
//! vf cortes achar "<assunto>" [--quando ...]   as maiores lives do assunto que já terminaram
//! vf cortes ouvir "<link>"                     só o áudio -> transcrição, volume, chat, janelas de leitura
//! vf cortes conferir lives/<id> [--manter 3]   acerta começo/fim nas frases e mostra a fala exata
//! vf cortes cortar lives/<id> [--so N]         baixa só os trechos e monta os cortes 1080x1920
pub mod cortar;
pub mod ouvir;
pub mod rosto;
pub mod texto;

use crate::util::{which, write_json};
use anyhow::{bail, Context, Result};
use clap::Subcommand;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

pub const TAXA: usize = 16000;

#[derive(Subcommand)]
pub enum Cmd {
    /// Confere/baixa o que os cortes usam: ffmpeg, yt-dlp, whisper-cli, modelo do whisper, modelo de rostos, fonte
    Preparar {
        /// só diz o que está instalado
        #[arg(long)]
        conferir: bool,
    },
    /// As maiores lives de um assunto no YouTube que já terminaram (grava lives-achadas.json)
    Achar {
        assunto: String,
        #[arg(long, default_value = "semana", value_parser = ["hoje", "semana", "mes"])]
        quando: String,
        /// duração mínima (min) para contar como live
        #[arg(long, default_value_t = 60)]
        minutos: u32,
        #[arg(long, default_value_t = 10)]
        quantas: usize,
        #[arg(long, default_value = "pt", value_parser = ["pt", "en", "es"])]
        lingua: String,
    },
    /// Ouve a live inteira: só o áudio, transcrição, volume por segundo, picos do chat, janelas e resumo
    Ouvir {
        link: String,
        #[arg(long, default_value = "lives")]
        pasta: PathBuf,
        /// pt, en, es... (vazio = a da live ou detecta)
        #[arg(long, default_value = "")]
        lingua: String,
        /// navegador de onde ler o login: chrome, safari, firefox, edge
        #[arg(long, default_value = "")]
        cookies: String,
        #[arg(long)]
        sem_chat: bool,
        /// segundos no máximo esperando o replay do chat
        #[arg(long, default_value_t = 900)]
        tempo_chat: u64,
        /// minutos por janela de leitura
        #[arg(long, default_value_t = 12)]
        janela: u32,
        /// modelo do whisper.cpp
        #[arg(long, default_value = "large-v3-turbo-q5_0")]
        modelo: String,
        #[arg(long, default_value_t = 8)]
        threads: usize,
    },
    /// Confere momentos.json: começo/fim nas frases, duração, cruzamentos, muletas; grava momentos-conferidos.json
    Conferir {
        pasta: PathBuf,
        #[arg(long, default_value_t = 3)]
        manter: usize,
        #[arg(long, default_value_t = 15.0)]
        minimo: f64,
        #[arg(long, default_value_t = 60.0)]
        maximo: f64,
    },
    /// Monta os cortes marcados: câmera em cima, jogo embaixo, título, legenda palavra por palavra, texto do post
    Cortar(cortar::CortarArgs),
}

pub fn run(c: Cmd) -> Result<()> {
    match c {
        Cmd::Preparar { conferir } => preparar(conferir),
        Cmd::Achar { assunto, quando, minutos, quantas, lingua } => achar(&assunto, &quando, minutos, quantas, &lingua),
        Cmd::Ouvir { link, pasta, lingua, cookies, sem_chat, tempo_chat, janela, modelo, threads } => {
            ouvir::ouvir(&ouvir::OuvirOpts { link, pasta, lingua, cookies, sem_chat, tempo_chat, janela, modelo, threads })
        }
        Cmd::Conferir { pasta, manter, minimo, maximo } => conferir(&pasta, manter, minimo, maximo),
        Cmd::Cortar(a) => cortar::cortar(&a),
    }
}

// ------------------------------------------------------------------ comum
pub fn modelos_dir() -> PathBuf {
    std::env::var("VF_MODELS").map(PathBuf::from).unwrap_or_else(|_| PathBuf::from(std::env::var("HOME").unwrap_or_default()).join(".cache/vf/models"))
}

pub const YUNET: (&str, &[&str]) = (
    "face_detection_yunet_2023mar.onnx",
    &[
        "https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx",
        "https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx",
    ],
);
pub const VAD: (&str, &[&str]) = ("ggml-silero-v5.1.2.bin", &["https://huggingface.co/ggml-org/whisper-vad/resolve/main/ggml-silero-v5.1.2.bin"]);
pub const ANTON: (&str, &[&str]) = ("Anton-Regular.ttf", &["https://raw.githubusercontent.com/google/fonts/main/ofl/anton/Anton-Regular.ttf"]);

fn baixar(nome: &str, links: &[&str], minimo: u64) -> bool {
    let d = modelos_dir().join(nome);
    if d.metadata().map(|m| m.len() >= minimo).unwrap_or(false) {
        return true;
    }
    let _ = std::fs::create_dir_all(modelos_dir());
    let tmp = d.with_extension("part");
    for l in links {
        let ok = Command::new("curl").args(["-L", "--fail", "-sS", "--max-time", "120", "-o"]).arg(&tmp).arg(l).status().map(|s| s.success()).unwrap_or(false);
        if ok && tmp.metadata().map(|m| m.len() >= minimo).unwrap_or(false) {
            return std::fs::rename(&tmp, &d).is_ok();
        }
    }
    let _ = std::fs::remove_file(&tmp);
    false
}

fn preparar(so_conferir: bool) -> Result<()> {
    let mut falta = 0;
    for (b, why) in [("ffmpeg", "brew install ffmpeg"), ("yt-dlp", "brew install yt-dlp"), ("whisper-cli", "brew install whisper-cpp")] {
        let bin = if b == "whisper-cli" { std::env::var("VF_WHISPER").unwrap_or(b.into()) } else { b.into() };
        match which(&bin) {
            Some(p) => println!("ok    {b:12} {}", p.display()),
            None => {
                falta += 1;
                println!("FALTA {b:12} {why}")
            }
        }
    }
    let m = modelos_dir();
    let whisper = m.join("ggml-large-v3-turbo-q5_0.bin");
    for (nome, minimo) in [(YUNET.0, 100_000u64), (ANTON.0, 20_000), (VAD.0, 300_000)] {
        let p = m.join(nome);
        let ok = p.metadata().map(|x| x.len() >= minimo).unwrap_or(false);
        if !ok && !so_conferir {
            let links = if nome == YUNET.0 { YUNET.1 } else if nome == VAD.0 { VAD.1 } else { ANTON.1 };
            if baixar(nome, links, minimo) {
                println!("ok    {nome} (baixado)");
                continue;
            }
        }
        println!("{} {nome}{}", if ok { "ok   " } else { "FALTA" }, if nome == ANTON.0 && !ok { " (as legendas usam uma fonte do sistema)" } else { "" });
    }
    if whisper.is_file() {
        println!("ok    whisper large-v3-turbo-q5_0");
    } else if so_conferir {
        println!("FALTA whisper large-v3-turbo-q5_0 (baixa no primeiro `vf cortes ouvir`)");
    } else {
        crate::transcribe::resolve_model("large-v3-turbo-q5_0")?;
        println!("ok    whisper large-v3-turbo-q5_0 (baixado)");
    }
    if falta > 0 {
        bail!("faltam {falta} programa(s): instale e rode de novo");
    }
    if !so_conferir {
        println!("PRONTO");
    }
    Ok(())
}

/// yt-dlp com cookies opcionais; `tempo` mata o processo depois de N s (código 124).
pub fn ytdlp(args: &[&str], cookies: &str, tempo: Option<u64>) -> Result<std::process::Output> {
    let bin = which("yt-dlp").context("yt-dlp não encontrado: brew install yt-dlp")?;
    let mut cmd = Command::new(bin);
    cmd.arg("--no-warnings");
    if !cookies.is_empty() {
        cmd.args(["--cookies-from-browser", cookies]);
    }
    cmd.args(args).stdout(Stdio::piped()).stderr(Stdio::piped());
    let mut ch = cmd.spawn().context("rodar yt-dlp")?;
    let (mut so, mut se) = (ch.stdout.take().unwrap(), ch.stderr.take().unwrap());
    let to = std::thread::spawn(move || {
        let mut v = Vec::new();
        let _ = std::io::Read::read_to_end(&mut so, &mut v);
        v
    });
    let te = std::thread::spawn(move || {
        let mut v = Vec::new();
        let _ = std::io::Read::read_to_end(&mut se, &mut v);
        v
    });
    let t0 = Instant::now();
    let status = loop {
        if let Some(s) = ch.try_wait()? {
            break Some(s);
        }
        if tempo.is_some_and(|t| t0.elapsed() > Duration::from_secs(t)) {
            let _ = ch.kill();
            let _ = ch.wait();
            break None;
        }
        std::thread::sleep(Duration::from_millis(200));
    };
    let stdout = to.join().unwrap_or_default();
    let stderr = te.join().unwrap_or_default();
    use std::os::unix::process::ExitStatusExt;
    Ok(std::process::Output { status: status.unwrap_or(std::process::ExitStatus::from_raw(124 << 8)), stdout, stderr })
}

pub fn segundos(v: &Value) -> f64 {
    if let Some(x) = v.as_f64() {
        return x;
    }
    v.as_str().map(|s| s.trim().split(':').filter_map(|p| p.parse::<f64>().ok()).fold(0.0, |a, p| a * 60.0 + p)).unwrap_or(0.0)
}

pub fn relogio(s: f64) -> String {
    let s = s.max(0.0) as u64;
    format!("{}:{:02}:{:02}", s / 3600, s / 60 % 60, s % 60)
}

pub fn relogio_d(s: f64) -> String {
    format!("{}.{}", relogio(s), ((s.max(0.0) % 1.0) * 10.0) as u32)
}

pub fn duracao_falada(s: f64) -> String {
    let s = s.round() as u64;
    let (h, m, sg) = (s / 3600, s / 60 % 60, s % 60);
    if h > 0 {
        format!("{h} h {m:02} min")
    } else if m > 0 {
        format!("{m} min {sg:02} s")
    } else {
        format!("{sg} s")
    }
}

pub fn ler_json(p: &Path) -> Option<Value> {
    std::fs::read(p).ok().and_then(|b| serde_json::from_slice(&b).ok())
}

/// quanto tempo cada passo levou (tempos.json ao lado da live)
pub struct Tempos {
    arq: PathBuf,
    pub dado: serde_json::Map<String, Value>,
    t: Option<(String, Instant)>,
}

impl Tempos {
    pub fn new(pasta: &Path) -> Tempos {
        let arq = pasta.join("tempos.json");
        let dado = ler_json(&arq).and_then(|v| v.as_object().cloned()).unwrap_or_default();
        Tempos { arq, dado, t: None }
    }
    pub fn comeca(&mut self, nome: &str) {
        self.t = Some((nome.into(), Instant::now()));
    }
    pub fn termina(&mut self) -> f64 {
        let (n, t) = self.t.take().expect("comeca antes de termina");
        let s = (t.elapsed().as_secs_f64() * 10.0).round() / 10.0;
        self.dado.insert(n, s.into());
        let _ = write_json(&self.arq, &self.dado);
        s
    }
    pub fn get(&self, n: &str) -> f64 {
        self.dado.get(n).and_then(|v| v.as_f64()).unwrap_or(0.0)
    }
}

/// áudio mono 16 kHz em i16 de [ini, ini+dur) (None = tudo)
pub fn audio(arq: &Path, ini: Option<f64>, dur: Option<f64>) -> Result<Vec<i16>> {
    let mut cmd = Command::new(crate::util::ffmpeg());
    cmd.args(["-v", "error", "-nostdin"]);
    if let Some(i) = ini {
        cmd.args(["-ss", &format!("{:.3}", i.max(0.0))]);
    }
    cmd.arg("-i").arg(arq);
    if let Some(d) = dur {
        cmd.args(["-t", &format!("{d:.3}")]);
    }
    cmd.args(["-vn", "-ac", "1", "-ar", &TAXA.to_string(), "-f", "s16le", "-"]);
    let o = cmd.output().context("ffmpeg (áudio)")?;
    Ok(o.stdout.chunks_exact(2).map(|c| i16::from_le_bytes([c[0], c[1]])).collect())
}

// ------------------------------------------------------------------ achar
fn achar(assunto: &str, quando: &str, minutos: u32, quantas: usize, lingua: &str) -> Result<()> {
    let sp = match quando {
        "hoje" => "EgIIAg%253D%253D",
        "mes" => "EgIIBA%253D%253D",
        _ => "EgIIAw%253D%253D",
    };
    let jeitos: &[&str] = match lingua {
        "en" => &["{} live", "{} live stream", "{} full stream", "{} gameplay live"],
        "es" => &["{} en vivo", "{} directo", "{} live", "{} directo completo"],
        _ => &["{} live", "{} ao vivo", "{} live completa", "{} gameplay ao vivo"],
    };
    let mut vistos: std::collections::BTreeMap<String, Value> = Default::default();
    for j in jeitos {
        let q: String = j.replace("{}", assunto).bytes().map(|b| if b.is_ascii_alphanumeric() { (b as char).to_string() } else { format!("%{b:02X}") }).collect();
        let url = format!("https://www.youtube.com/results?search_query={q}&sp={sp}");
        let o = ytdlp(&["--flat-playlist", "--playlist-end", "40", "--print", "%(id)s\t%(duration)s\t%(view_count)s\t%(channel)s\t%(title)s", &url], "", Some(120))?;
        for l in String::from_utf8_lossy(&o.stdout).lines() {
            let p: Vec<&str> = l.split('\t').collect();
            if p.len() < 5 || vistos.contains_key(p[0]) {
                continue;
            }
            let (Ok(dur), Ok(vis)) = (p[1].parse::<f64>(), p[2].parse::<f64>()) else { continue };
            if dur >= minutos as f64 * 60.0 {
                vistos.insert(p[0].into(), serde_json::json!({"link": format!("https://www.youtube.com/watch?v={}", p[0]), "duracao": dur, "visualizacoes": vis as u64, "canal": p[3], "titulo": p[4]}));
            }
        }
    }
    let mut lista: Vec<Value> = vistos.into_values().collect();
    lista.sort_by_key(|x| std::cmp::Reverse(x["visualizacoes"].as_u64().unwrap_or(0)));
    lista.truncate(quantas);
    if lista.is_empty() {
        bail!("Não achei lives de \"{assunto}\" com mais de {minutos} minutos ({quando}). Tente --quando mes.");
    }
    write_json(Path::new("lives-achadas.json"), &lista)?;
    for (i, x) in lista.iter().enumerate() {
        println!(
            "{:2}. {} | {} | {} visualizações\n    {}\n    {}",
            i + 1,
            x["canal"].as_str().unwrap_or(""),
            duracao_falada(x["duracao"].as_f64().unwrap_or(0.0)),
            x["visualizacoes"],
            x["titulo"].as_str().unwrap_or(""),
            x["link"].as_str().unwrap_or("")
        );
    }
    Ok(())
}

// ------------------------------------------------------------------ conferir
const MULETAS: &[&str] = &["é...", "então", "aí", "e aí", "tipo", "mas", "e ", "só que", "enfim", "ou seja", "so ", "and ", "but ", "uh", "um "];

#[derive(Deserialize, Serialize, Clone, Debug)]
pub struct Frase {
    pub s: f64,
    pub e: f64,
    pub t: String,
}

/// um momento conferido: o que veio do momentos.json + os campos medidos
pub fn conferir_momentos(momentos: &[Value], frases: &[Frase], sinais: &Value, manter: usize, minimo: f64, maximo: f64) -> Vec<Value> {
    let mut saida: Vec<Value> = Vec::new();
    for (k, m) in momentos.iter().enumerate() {
        let n = k + 1;
        let (mut ini, mut fim) = (segundos(&m["inicio"]), segundos(&m["fim"]));
        let mut avisos: Vec<String> = Vec::new();
        let dentro: Vec<&Frase> = frases.iter().filter(|f| f.e > ini + 0.5 && f.s < fim - 0.5).collect();
        if dentro.is_empty() {
            avisos.push("não há fala nesse trecho".into());
        } else {
            if (dentro[0].s - ini).abs() <= 4.0 {
                ini = dentro[0].s;
            }
            if (dentro[dentro.len() - 1].e - fim).abs() <= 4.0 {
                fim = dentro[dentro.len() - 1].e;
            }
        }
        ini = (ini - 0.25).max(0.0);
        fim += 0.35;
        let dur = fim - ini;
        if dur < minimo {
            avisos.push(format!("curto demais ({dur:.0} s)"));
        }
        if dur > maximo {
            avisos.push(format!("longo demais ({dur:.0} s): corte o que não precisa"));
        }
        let texto = dentro.iter().map(|f| f.t.as_str()).collect::<Vec<_>>().join(" ");
        let primeira = texto.to_lowercase();
        let primeira = primeira.trim_start_matches(['¿', '¡', ' ']);
        if MULETAS.iter().any(|x| primeira.starts_with(x)) {
            avisos.push(format!("começa no meio de um raciocínio (\"{}\")", texto.chars().take(25).collect::<String>()));
        }
        let titulo = m["titulo"].as_str().unwrap_or("");
        if titulo.chars().count() > 60 {
            avisos.push("título com mais de 60 letras".into());
        }
        if titulo.is_empty() {
            avisos.push("sem título".into());
        }
        for o in &saida {
            if ini < o["fim_s"].as_f64().unwrap_or(0.0) && fim > o["inicio_s"].as_f64().unwrap_or(0.0) {
                avisos.push(format!("cruza com o momento {}", o["n"]));
            }
        }
        let grito = sinais["gritos"].as_array().into_iter().flatten().filter(|g| g["s"].as_f64().unwrap_or(0.0) <= fim && g["e"].as_f64().unwrap_or(0.0) >= ini).filter_map(|g| g["db"].as_f64()).fold(0.0, f64::max);
        let chat = sinais["chat"].as_array().into_iter().flatten().filter(|c| c["s"].as_f64().unwrap_or(0.0) <= fim + 15.0 && c["e"].as_f64().unwrap_or(0.0) >= ini).filter_map(|c| c["vezes"].as_f64()).fold(0.0, f64::max);
        let mut item = m.as_object().cloned().unwrap_or_default();
        let r2 = |x: f64| (x * 100.0).round() / 100.0;
        for (k, v) in [
            ("n", Value::from(n)),
            ("inicio_s", r2(ini).into()),
            ("fim_s", r2(fim).into()),
            ("duracao", ((dur * 10.0).round() / 10.0).into()),
            ("inicio", relogio(ini).into()),
            ("fim", relogio(fim).into()),
            ("grito_db", grito.into()),
            ("chat_vezes", chat.into()),
            ("texto", texto.into()),
            ("avisos", serde_json::json!(avisos)),
            ("nota", segundos(&m["nota"]).into()),
        ] {
            item.insert(k.into(), v);
        }
        saida.push(Value::Object(item));
    }
    let mut ordem: Vec<usize> = (0..saida.len()).collect();
    ordem.sort_by(|&a, &b| saida[b]["nota"].as_f64().unwrap_or(0.0).total_cmp(&saida[a]["nota"].as_f64().unwrap_or(0.0)));
    let bons: Vec<usize> = ordem
        .iter()
        .copied()
        .filter(|&i| !saida[i]["avisos"].as_array().into_iter().flatten().filter_map(|w| w.as_str()).any(|w| w.contains("cruza") || w.contains("não há fala") || w.contains("demais")))
        .take(manter)
        .collect();
    for (i, x) in saida.iter_mut().enumerate() {
        x["manter"] = bons.contains(&i).into();
    }
    saida
}

fn conferir(pasta: &Path, manter: usize, minimo: f64, maximo: f64) -> Result<()> {
    let dado = ler_json(&pasta.join("momentos.json")).with_context(|| format!("não achei momentos em {}", pasta.join("momentos.json").display()))?;
    let momentos = dado["momentos"].as_array().cloned().unwrap_or_default();
    if momentos.is_empty() {
        bail!("não achei momentos em {}", pasta.join("momentos.json").display());
    }
    let tr = ler_json(&pasta.join("transcricao.json")).context("transcricao.json (rode vf cortes ouvir)")?;
    let frases: Vec<Frase> = serde_json::from_value(tr["frases"].clone())?;
    let sinais = ler_json(&pasta.join("sinais.json")).unwrap_or(serde_json::json!({"gritos": [], "chat": []}));
    let saida = conferir_momentos(&momentos, &frases, &sinais, manter, minimo, maximo);
    write_json(&pasta.join("momentos-conferidos.json"), &serde_json::json!({ "momentos": saida }))?;
    let mantidos = saida.iter().filter(|x| x["manter"] == true).count();
    println!("{} momentos conferidos, {mantidos} mantidos para o corte\n", saida.len());
    let mut ordem: Vec<&Value> = saida.iter().collect();
    ordem.sort_by(|a, b| b["nota"].as_f64().unwrap_or(0.0).total_cmp(&a["nota"].as_f64().unwrap_or(0.0)));
    let mut avisos = 0;
    for x in ordem {
        let g = x["grito_db"].as_f64().unwrap_or(0.0);
        let c = x["chat_vezes"].as_f64().unwrap_or(0.0);
        let sinal = format!("{}{}", if g > 0.0 { format!("ALTO+{g:.0}dB ") } else { String::new() }, if c > 0.0 { format!("CHAT x{c:.1}") } else { String::new() });
        println!(
            "{} {:2} | nota {:3.0} | {} a {} | {:2.0} s | {} {sinal}",
            if x["manter"] == true { "CORTA" } else { "     " },
            x["n"],
            x["nota"].as_f64().unwrap_or(0.0),
            x["inicio"].as_str().unwrap_or(""),
            x["fim"].as_str().unwrap_or(""),
            x["duracao"].as_f64().unwrap_or(0.0),
            x["tipo"].as_str().unwrap_or("")
        );
        println!("        título: {}", x["titulo"].as_str().unwrap_or(""));
        println!("        fala:   {}", x["texto"].as_str().unwrap_or(""));
        for w in x["avisos"].as_array().into_iter().flatten() {
            avisos += 1;
            println!("        AVISO:  {}", w.as_str().unwrap_or(""));
        }
        println!();
    }
    if avisos > 0 {
        println!("Há avisos. Arrume momentos.json (ou troque o momento) e rode de novo antes de cortar.");
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tempos_de_relogio() {
        assert_eq!(segundos(&"1:02:03".into()), 3723.0);
        assert_eq!(segundos(&"62:03".into()), 3723.0);
        assert_eq!(segundos(&3723.into()), 3723.0);
        assert_eq!(relogio(3723.9), "1:02:03");
        assert_eq!(duracao_falada(3723.0), "1 h 02 min");
    }

    #[test]
    fn conferir_acerta_e_avisa() {
        let fr: Vec<Frase> = ["Olha o tamanho desse mapa.", "Gente, eu não acredito.", "Isso é maior que o estado!", "Caramba.", "Então, voltando.", "Tipo assim.", "Mas enfim.", "Bora."]
            .iter()
            .enumerate()
            .map(|(i, t)| Frase { s: 3600.0 + i as f64 * 4.0, e: 3603.6 + i as f64 * 4.0, t: t.to_string() })
            .collect();
        let ms: Vec<Value> = serde_json::from_str(
            r#"[{"inicio":"1:00:01","fim":"1:00:15","nota":82,"titulo":"Ele vê o mapa"},
                {"inicio":"1:00:16","fim":"1:00:31","nota":65,"titulo":"Volta"},
                {"inicio":"1:00:05","fim":"1:00:12","nota":70,"titulo":"cruza"}]"#,
        )
        .unwrap();
        let s = conferir_momentos(&ms, &fr, &serde_json::json!({"gritos":[{"s":3610,"e":3612,"db":11.0}],"chat":[]}), 2, 10.0, 60.0);
        assert_eq!(s[0]["inicio_s"], 3599.75);
        assert_eq!(s[0]["grito_db"], 11.0);
        assert!(s[0]["manter"] == true);
        assert!(s[1]["avisos"].to_string().contains("meio de um raciocínio"));
        assert!(s[2]["avisos"].to_string().contains("cruza com o momento 1") && s[2]["manter"] == false);
    }
}
