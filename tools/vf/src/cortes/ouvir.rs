//! Ouve a live inteira: só o áudio, transcrição em blocos (whisper.cpp), volume por segundo, picos do chat,
//! janelas de leitura e resumo. Retomável: cada bloco transcrito fica em `partes/`.
use super::{duracao_falada, ler_json, relogio, ytdlp, Frase, Tempos, TAXA};
use crate::transcribe::{self, TranscribeOpts};
use crate::util::write_json;
use anyhow::{bail, Context, Result};
use serde_json::{json, Value};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

const BLOCO: usize = 600; // segundos por bloco do whisper
const FOLGA: usize = 20; // o corte entre blocos cai no segundo mais quieto desta folga

pub struct OuvirOpts {
    pub link: String,
    pub pasta: PathBuf,
    pub lingua: String,
    pub cookies: String,
    pub sem_chat: bool,
    pub tempo_chat: u64,
    pub janela: u32,
    pub modelo: String,
    pub threads: usize,
}

fn info(link: &str, pasta: &Path, cookies: &str) -> Result<(Value, PathBuf)> {
    // arquivo no disco (podcast, vídeo longo já baixado): sem yt-dlp e sem chat
    let local = Path::new(link);
    if local.is_file() {
        let abs = local.canonicalize()?;
        let p = crate::probe::probe(&abs)?;
        let stem = abs.file_stem().map(|s| s.to_string_lossy().to_string()).unwrap_or("video".into());
        let info = json!({"id": stem, "titulo": stem, "canal": "", "duracao": p.duration, "link": abs.display().to_string(),
                          "site": "local", "lingua": null, "visualizacoes": null, "ao_vivo": "local"});
        let id: String = stem.chars().map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' { c } else { '_' }).collect();
        let destino = pasta.join(id);
        std::fs::create_dir_all(&destino)?;
        write_json(&destino.join("info.json"), &info)?;
        return Ok((info, destino));
    }
    let o = ytdlp(&["-J", "--skip-download", link], cookies, None)?;
    if !o.status.success() {
        let e = String::from_utf8_lossy(&o.stderr);
        bail!("Não consegui ler a live:\n{}\nSe o site pede login ou a live tem restrição de idade, rode de novo com --cookies chrome", tail(&e, 1200));
    }
    let d: Value = serde_json::from_slice(&o.stdout)?;
    let info = json!({
        "id": d["id"], "titulo": d["title"], "canal": d.get("channel").filter(|v| !v.is_null()).unwrap_or(&d["uploader"]),
        "duracao": d["duration"], "link": d.get("webpage_url").filter(|v| !v.is_null()).cloned().unwrap_or(link.into()),
        "site": d["extractor_key"], "lingua": d["language"].as_str().map(|s| s.chars().take(2).collect::<String>()),
        "visualizacoes": d["view_count"], "ao_vivo": d["live_status"],
    });
    if info["ao_vivo"] == "is_live" {
        bail!("Essa live ainda está no ar. Espere ela terminar e o replay aparecer.");
    }
    let id: String = info["id"].as_str().unwrap_or("live").chars().map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' { c } else { '_' }).collect();
    let destino = pasta.join(id);
    std::fs::create_dir_all(&destino)?;
    write_json(&destino.join("info.json"), &info)?;
    Ok((info, destino))
}

fn tail(s: &str, n: usize) -> String {
    let c: Vec<char> = s.chars().collect();
    c[c.len().saturating_sub(n)..].iter().collect()
}

fn audio_pronto(destino: &Path) -> Option<PathBuf> {
    std::fs::read_dir(destino).ok()?.flatten().map(|e| e.path()).find(|p| {
        let n = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
        n.starts_with("audio.") && !n.ends_with(".part") && !n.ends_with(".ytdl")
    })
}

fn baixar_audio(info: &Value, destino: &Path, cookies: &str) -> Result<(PathBuf, bool)> {
    if let Some(p) = audio_pronto(destino) {
        return Ok((p, false));
    }
    if info["site"] == "local" {
        let out = destino.join("audio.m4a");
        crate::util::run(Command::new(crate::util::ffmpeg()).args(["-v", "error", "-nostdin", "-y", "-i", info["link"].as_str().unwrap_or("")]).args(["-vn", "-ac", "1", "-c:a", "aac", "-b:a", "96k"]).arg(&out))?;
        return Ok((out, true));
    }
    // nunca um formato "drc": ele achata os momentos altos que procuramos. Site sem só-áudio (Kick): o menor vídeo
    let out = destino.join("audio.%(ext)s");
    let o = ytdlp(
        &["-f", "ba[abr<=70][format_id!*=drc][protocol^=http]/ba[format_id!*=drc][protocol^=http]/ba[format_id!*=drc]/ba/w", "-o", out.to_str().unwrap(), info["link"].as_str().unwrap_or("")],
        cookies,
        None,
    )?;
    match audio_pronto(destino) {
        Some(p) if o.status.success() => Ok((p, true)),
        _ => bail!("Não consegui baixar o áudio:\n{}", tail(&String::from_utf8_lossy(&o.stderr), 1200)),
    }
}

/// replay do chat (YouTube live_chat, Twitch rechat); melhor esforço, nunca para a execução
fn baixar_chat(info: Value, destino: PathBuf, cookies: String, limite: u64) {
    let ja = std::fs::read_dir(&destino).into_iter().flatten().flatten().any(|e| {
        let n = e.file_name().to_string_lossy().to_string();
        n.starts_with("chat") && n.ends_with(".json") && n != "chat-contagem.json"
    });
    if ja {
        return;
    }
    let lingua = if info["site"] == "TwitchVod" { "rechat" } else { "live_chat" };
    let out = destino.join("chat");
    let _ = ytdlp(&["--skip-download", "--write-subs", "--sub-langs", lingua, "-o", out.to_str().unwrap(), info["link"].as_str().unwrap_or("")], &cookies, Some(limite));
}

pub fn tempos_do_chat(destino: &Path) -> Vec<f64> {
    let mut t = Vec::new();
    let mut arqs: Vec<PathBuf> = std::fs::read_dir(destino).into_iter().flatten().flatten().map(|e| e.path()).filter(|p| {
        let n = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
        n.starts_with("chat") && !n.ends_with(".md") && n != "chat-contagem.json"
    }).collect();
    arqs.sort();
    for a in arqs {
        let Ok(txt) = std::fs::read(&a).map(|b| String::from_utf8_lossy(&b).into_owned()) else { continue };
        if a.to_string_lossy().contains("rechat") {
            if let Ok(Value::Array(v)) = serde_json::from_str::<Value>(&txt) {
                t.extend(v.iter().map(|m| m["content_offset_seconds"].as_f64().unwrap_or(0.0)));
            }
            continue;
        }
        for l in txt.lines() {
            if !l.contains("\"addChatItemAction\"") {
                continue;
            }
            if let Some(i) = l.find("\"videoOffsetTimeMsec\"") {
                let resto = &l[i + 21..];
                let num: String = resto.chars().skip_while(|c| !c.is_ascii_digit() && *c != '-').take_while(|c| c.is_ascii_digit() || *c == '-').collect();
                if let Ok(ms) = num.parse::<i64>() {
                    if ms >= 0 {
                        t.push(ms as f64 / 1000.0);
                    }
                }
            }
        }
    }
    t.sort_by(|a, b| a.total_cmp(b));
    t
}

/// nível de cada segundo em dB (relógio da própria live, nenhum segundo pulado)
pub fn volume_por_segundo(arq: &Path) -> Result<Vec<f64>> {
    let mut ch = Command::new(crate::util::ffmpeg())
        .args(["-v", "error", "-nostdin", "-i"])
        .arg(arq)
        .args(["-vn", "-ac", "1", "-ar", &TAXA.to_string(), "-f", "s16le", "-"])
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .context("ffmpeg (volume)")?;
    let mut rd = std::io::BufReader::with_capacity(1 << 20, ch.stdout.take().unwrap());
    let mut buf = vec![0u8; TAXA * 2];
    let mut niveis = Vec::new();
    loop {
        let mut n = 0;
        while n < buf.len() {
            match rd.read(&mut buf[n..])? {
                0 => break,
                k => n += k,
            }
        }
        if n < TAXA {
            break; // menos de meio segundo sobrando
        }
        let s = &buf[..n / 2 * 2];
        let soma: f64 = s.chunks_exact(2).map(|c| {
            let v = i16::from_le_bytes([c[0], c[1]]) as f64 / 32768.0;
            v * v
        }).sum();
        let rms = (soma / (s.len() / 2) as f64 + 1e-10).sqrt();
        niveis.push((20.0 * rms.log10() * 10.0).round() / 10.0);
        if n < buf.len() {
            break;
        }
    }
    let _ = ch.wait();
    Ok(niveis)
}

pub fn mediana_que_anda(x: &[f64], meia: usize) -> Vec<f64> {
    (0..x.len())
        .map(|i| {
            let mut w: Vec<f64> = x[i.saturating_sub(meia)..(i + meia + 1).min(x.len())].to_vec();
            w.sort_by(|a, b| a.total_cmp(b));
            let n = w.len();
            if n % 2 == 1 { w[n / 2] } else { (w[n / 2 - 1] + w[n / 2]) / 2.0 }
        })
        .collect()
}

/// percentil com interpolação linear (como o numpy)
pub fn percentil(x: &[f64], p: f64) -> f64 {
    if x.is_empty() {
        return 0.0;
    }
    let mut v = x.to_vec();
    v.sort_by(|a, b| a.total_cmp(b));
    let k = (v.len() - 1) as f64 * p / 100.0;
    let (f, c) = (k.floor() as usize, k.ceil() as usize);
    v[f] + (v[c] - v[f]) * (k - f as f64)
}

/// índices ligados -> (primeiro, último), juntando vãos até `vao` e tirando trechos menores que `minimo`
pub fn juntar(marcas: &[bool], vao: usize, minimo: usize) -> Vec<(usize, usize)> {
    let mut ev: Vec<(usize, usize)> = Vec::new();
    for (i, _) in marcas.iter().enumerate().filter(|(_, m)| **m) {
        match ev.last_mut() {
            Some(l) if i - l.1 <= vao => l.1 = i,
            _ => ev.push((i, i)),
        }
    }
    ev.into_iter().filter(|(a, b)| b - a + 1 >= minimo).collect()
}

pub fn ouvir(o: &OuvirOpts) -> Result<()> {
    let (info, destino) = info(&o.link, &o.pasta, &o.cookies)?;
    let mut tempos = Tempos::new(&destino);
    let dur_info = info["duracao"].as_f64().unwrap_or(0.0);
    println!("Live: {} | {} | {}", info["canal"].as_str().unwrap_or("?"), info["titulo"].as_str().unwrap_or("?"), duracao_falada(dur_info));

    let fio = (!o.sem_chat && info["site"] != "local").then(|| {
        let (i, d, c, t) = (info.clone(), destino.clone(), o.cookies.clone(), o.tempo_chat);
        std::thread::spawn(move || baixar_chat(i, d, c, t))
    });

    tempos.comeca("baixar_audio");
    let (arq, novo) = baixar_audio(&info, &destino, &o.cookies)?;
    let mb = arq.metadata().map(|m| m.len() as f64 / 1e6).unwrap_or(0.0);
    if novo {
        println!("1/4 áudio baixado: {mb:.0} MB em {}", duracao_falada(tempos.termina()));
    } else {
        println!("1/4 áudio já estava aqui: {mb:.0} MB");
    }

    // volume primeiro (uma passada barata): ele escolhe onde cortar os blocos do whisper
    tempos.comeca("ouvir");
    let tr_path = destino.join("transcricao.json");
    let feito = ler_json(&tr_path).filter(|v| v["completa"] == true && v["versao"] == 3);
    let (frases, lingua, volume, levou) = match feito {
        Some(v) => {
            let fr: Vec<Frase> = serde_json::from_value(v["frases"].clone())?;
            let vol: Vec<f64> = serde_json::from_value(v["volume"].clone())?;
            (fr, v["lingua"].as_str().map(String::from), vol, tempos.get("ouvir"))
        }
        None => {
            let volume = volume_por_segundo(&arq)?;
            let total = volume.len();
            let partes = destino.join("partes");
            std::fs::create_dir_all(&partes)?;
            let mut lingua: Option<String> = Some(o.lingua.clone()).filter(|s| !s.is_empty()).or(info["lingua"].as_str().map(String::from));
            let mut frases = Vec::new();
            let mut ini = 0usize;
            let mut k = 0;
            while ini < total {
                // fim do bloco: o segundo mais quieto em [ini+BLOCO, ini+BLOCO+FOLGA)
                let fim = if ini + BLOCO + FOLGA >= total {
                    total
                } else {
                    (ini + BLOCO..ini + BLOCO + FOLGA).min_by(|a, b| volume[*a].total_cmp(&volume[*b])).unwrap() + 1
                };
                let cache = partes.join(format!("{k:04}.json"));
                let bloco: Option<(Vec<Frase>, Option<String>)> = ler_json(&cache)
                    .filter(|v| v["ini"].as_u64() == Some(ini as u64) && v["fim"].as_u64() == Some(fim as u64))
                    .and_then(|v| Some((serde_json::from_value(v["frases"].clone()).ok()?, v["lingua"].as_str().map(String::from))));
                let (fr, lg) = match bloco {
                    Some(b) => b,
                    None => {
                        let to = TranscribeOpts { model: o.modelo.clone(), lang: lingua.clone().unwrap_or("auto".into()), threads: o.threads, prompt: None, dtw: false };
                        let (fr, lg) = transcribe::frases(&arq, &partes, ini as f64, (fim - ini) as f64, &to)?;
                        let fr: Vec<Frase> = fr.into_iter().map(|f| Frase { s: f.s, e: f.e, t: f.t }).collect();
                        write_json(&cache, &json!({"ini": ini, "fim": fim, "lingua": lg, "frases": fr}))?;
                        (fr, lg)
                    }
                };
                lingua = lingua.or(lg);
                frases.extend(fr);
                println!("    ouvido até {}{}", relogio(fim as f64), if total > 0 { format!(" de {}", relogio(total as f64)) } else { String::new() });
                ini = fim;
                k += 1;
            }
            write_json(&tr_path, &json!({"completa": true, "versao": 3, "lingua": lingua, "frases": frases, "volume": volume}))?;
            let _ = std::fs::remove_dir_all(&partes);
            (frases, lingua, volume, tempos.termina())
        }
    };
    let _ = lingua;
    println!("2/4 live ouvida: {} de áudio, {} frases, em {}", duracao_falada(volume.len() as f64), frases.len(), duracao_falada(levou));

    // 3: onde o streamer ficou bem mais alto que os minutos em volta
    let base = mediana_que_anda(&volume, 150);
    let sobra: Vec<f64> = volume.iter().zip(&base).map(|(v, b)| v - b).collect();
    let p40 = percentil(&volume, 40.0);
    let falado: Vec<bool> = volume.iter().map(|v| *v > p40).collect();
    let sf: Vec<f64> = sobra.iter().zip(&falado).filter(|(_, f)| **f).map(|(s, _)| *s).collect();
    let limite = if sf.is_empty() { 6.0 } else { percentil(&sf, 97.0).max(6.0) };
    let marcas: Vec<bool> = sobra.iter().zip(&falado).map(|(s, f)| *s >= limite && *f).collect();
    let gritos: Vec<Value> = juntar(&marcas, 2, 1)
        .into_iter()
        .map(|(a, b)| json!({"s": a, "e": b + 1, "db": (sobra[a..=b].iter().cloned().fold(f64::MIN, f64::max) * 10.0).round() / 10.0}))
        .collect();
    println!("3/4 volume medido: {} momentos bem acima do normal ({limite:.1} dB ou mais)", gritos.len());

    // 4: onde o chat de repente andou bem mais rápido
    let mut picos: Vec<Value> = Vec::new();
    let mut mensagens = 0;
    if let Some(f) = fio {
        let _ = f.join();
        let marcas = tempos_do_chat(&destino);
        mensagens = marcas.len();
        if mensagens >= 200 {
            let n = (volume.len() / 10 + 1).max(marcas.last().map(|m| (m / 10.0) as usize + 1).unwrap_or(0));
            let mut caixas = vec![0f64; n];
            for m in &marcas {
                caixas[(m / 10.0) as usize] += 1.0;
            }
            let normal: Vec<f64> = mediana_que_anda(&caixas, 15).into_iter().map(|x| x.max(1.0)).collect();
            let vezes: Vec<f64> = caixas.iter().zip(&normal).map(|(c, n)| c / n).collect();
            let coberto = (marcas.last().unwrap() / 10.0) as usize;
            let minimo = percentil(&caixas[..(coberto + 1).min(caixas.len())], 90.0).max(5.0);
            caixas[0] = 0.0; // tudo que foi digitado antes da live começar cai no segundo zero
            let lig: Vec<bool> = vezes.iter().zip(&caixas).map(|(v, c)| *v >= 2.5 && *c >= minimo).collect();
            for (a, b) in juntar(&lig, 1, 1) {
                picos.push(json!({"s": a * 10, "e": (b + 1) * 10, "vezes": (vezes[a..=b].iter().cloned().fold(0.0, f64::max) * 10.0).round() / 10.0, "mensagens": caixas[a..=b].iter().sum::<f64>() as u64}));
            }
            write_json(&destino.join("chat-contagem.json"), &json!({"mensagens": mensagens, "ate": marcas.last().unwrap().round(), "por_10s": caixas.iter().map(|c| *c as u64).collect::<Vec<_>>()}))?;
            println!("4/4 chat lido: {mensagens} mensagens até {}, {} picos", relogio(*marcas.last().unwrap()), picos.len());
        } else {
            println!("4/4 essa live não tem replay do chat (ou ele não veio): sigo com a transcrição e o volume");
        }
    } else {
        println!("4/4 chat pulado");
    }
    write_json(&destino.join("sinais.json"), &json!({"gritos": gritos, "chat": picos, "limite_db": (limite * 10.0).round() / 10.0, "mensagens": mensagens}))?;

    let marca = |s: f64, e: f64| -> String {
        let mut m = String::new();
        let g: Vec<f64> = gritos.iter().filter(|x| x["s"].as_f64().unwrap() <= e && x["e"].as_f64().unwrap() >= s).map(|x| x["db"].as_f64().unwrap()).collect();
        if !g.is_empty() {
            m += &format!("ALTO+{:.0}dB ", g.iter().cloned().fold(f64::MIN, f64::max));
        }
        let c: Vec<f64> = picos.iter().filter(|x| x["s"].as_f64().unwrap() <= e + 15.0 && x["e"].as_f64().unwrap() >= s).map(|x| x["vezes"].as_f64().unwrap()).collect();
        if !c.is_empty() {
            m += &format!("CHAT x{:.1} ", c.iter().cloned().fold(0.0, f64::max));
        }
        if m.is_empty() { m } else { m + "| " }
    };
    let pj = destino.join("janelas");
    std::fs::create_dir_all(&pj)?;
    for e in std::fs::read_dir(&pj)?.flatten() {
        if e.file_name().to_string_lossy().starts_with("janela-") {
            let _ = std::fs::remove_file(e.path());
        }
    }
    let passo = o.janela as f64 * 60.0;
    let len = volume.len() as f64;
    let n = ((len / passo).ceil() as usize).max(1);
    let (canal, titulo) = (info["canal"].as_str().unwrap_or(""), info["titulo"].as_str().unwrap_or(""));
    for i in 0..n {
        let (ini, fim) = (i as f64 * passo, (i + 1) as f64 * passo);
        let mut l = vec![
            format!("# Janela {} de {n}: {} a {}", i + 1, relogio(ini), relogio(fim.min(len))),
            format!("{canal} | {titulo}"),
            String::new(),
            "ALTO+9dB = o streamer ficou 9 dB acima do normal daqueles minutos. CHAT x3.1 = o chat andou 3,1 vezes mais rápido.".into(),
            String::new(),
        ];
        for s in frases.iter().filter(|s| s.s >= ini && s.s < fim) {
            l.push(format!("[{}] {}{}", relogio(s.s), marca(s.s, s.e), s.t));
        }
        std::fs::write(pj.join(format!("janela-{:02}.md", i + 1)), l.join("\n") + "\n")?;
    }
    let frase_em = |t: f64| -> String { frases.iter().find(|s| s.s - 4.0 <= t && t <= s.e + 4.0).map(|s| s.t.chars().take(90).collect()).unwrap_or_default() };
    let mut r = vec![
        format!("# {titulo}"),
        String::new(),
        format!("- Canal: {canal}"),
        format!("- Link: {}", info["link"].as_str().unwrap_or("")),
        format!("- Duração: {}", duracao_falada(len)),
        format!("- Frases transcritas: {}", frases.len()),
        format!("- Momentos de volume alto: {}", gritos.len()),
        format!("- Chat: {}", if !picos.is_empty() || mensagens >= 200 { format!("{mensagens} mensagens, {} picos", picos.len()) } else { "sem replay".into() }),
        format!("- Janelas para ler: {n} (pasta janelas/)"),
        String::new(),
        "## Os 25 maiores picos de volume".into(),
        String::new(),
    ];
    let mut gs = gritos.clone();
    gs.sort_by(|a, b| b["db"].as_f64().unwrap().total_cmp(&a["db"].as_f64().unwrap()));
    for g in gs.iter().take(25) {
        let s = g["s"].as_f64().unwrap();
        r.push(format!("- [{}] +{:.0} dB, {} s: {}", relogio(s), g["db"].as_f64().unwrap(), g["e"].as_f64().unwrap() - s, frase_em(s)));
    }
    if !picos.is_empty() {
        r.extend(["".into(), "## Os 25 maiores picos do chat".into(), "".into()]);
        let mut ps = picos.clone();
        ps.sort_by(|a, b| b["vezes"].as_f64().unwrap().total_cmp(&a["vezes"].as_f64().unwrap()));
        for c in ps.iter().take(25) {
            let s = c["s"].as_f64().unwrap();
            r.push(format!("- [{}] {:.1}x o normal, {} mensagens: {}", relogio(s), c["vezes"].as_f64().unwrap(), c["mensagens"], frase_em(s - 8.0)));
        }
    }
    std::fs::write(destino.join("resumo.md"), r.join("\n") + "\n")?;
    println!("\nPronto: {}", destino.display());
    println!("Agora leia resumo.md e cada arquivo de janelas/, e escreva momentos.json (skills/cortes/escopos/como-escolher.md#como-escolher-os-momentos).");
    let gasto = tempos.get("baixar_audio") + tempos.get("ouvir");
    println!("Baixar e ouvir levou {} ({:.0} vezes mais rápido que assistir)", duracao_falada(gasto), len / gasto.max(1.0));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn juntar_e_percentil() {
        let m = [false, true, true, false, false, true, false, false, false, false, true];
        assert_eq!(juntar(&m, 2, 1), vec![(1, 2), (5, 5), (10, 10)]);
        assert_eq!(juntar(&m, 2, 2), vec![(1, 2)]);
        assert_eq!(percentil(&[1.0, 2.0, 3.0, 4.0], 50.0), 2.5);
        assert_eq!(mediana_que_anda(&[1.0, 9.0, 2.0, 3.0], 1), vec![5.0, 2.0, 3.0, 2.5]);
    }

    #[test]
    fn chat_do_youtube_e_da_twitch() {
        let d = std::env::temp_dir().join(format!("vf-chat-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        std::fs::write(d.join("chat.live_chat.json"), "{\"replayChatItemAction\":{\"actions\":[{\"addChatItemAction\":{}}],\"videoOffsetTimeMsec\":\"12500\"}}\n{\"videoOffsetTimeMsec\":\"-300\",\"addChatItemAction\":{}}\n").unwrap();
        std::fs::write(d.join("chat.rechat.json"), r#"[{"content_offset_seconds": 3.5}]"#).unwrap();
        assert_eq!(tempos_do_chat(&d), vec![3.5, 12.5]);
        let _ = std::fs::remove_dir_all(&d);
    }
}
