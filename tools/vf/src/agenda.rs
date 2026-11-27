//! Agenda local de posts: `vf publish ... platform=tiktok at=...` grava o pedido aqui, porque a API do TikTok
//! não agenda. `vf agenda run` posta o que venceu; `vf agenda install` liga um LaunchAgent (macOS) que roda
//! isso a cada 5 min. O YouTube usa por padrão o publishAt nativo (publica mesmo com o Mac desligado); com
//! `vf publish ... platform=yt at=... local=1` (ou conta marcada com `vf agenda local <conta>`) o pedido também
//! vem para cá e o vídeo sobe como público na hora.
//!
//!   ~/.config/vf/agenda/pendente/<id>.json   {id, quando, plataforma, conta, cwd, args}
//!   ~/.config/vf/agenda/feito/<id>.json      + resultado
//!   ~/.config/vf/agenda/falhou/<id>.json     + erro (não tenta de novo sozinho: `vf agenda retry id=`)
use crate::kv::Kv;
use crate::tempo;
use anyhow::{bail, Context, Result};
use serde_json::{json, Value};
use std::path::PathBuf;

const LABEL: &str = "com.video-factory.agenda";

/// Pré-publicação: o vídeo sobe como não-listado esta quantidade de segundos antes da hora pública.
const ANTE_SEG: i64 = 3 * 3600;

/// Pedido público do YouTube na agenda local: entra na pré-publicação não-listada.
fn pre_publicar(args: &[String]) -> bool {
    args.iter().any(|a| matches!(a.as_str(), "mode=publico" | "modo=publico" | "mode=público" | "modo=público" | "mode=public" | "modo=public"))
}

fn dir(sub: &str) -> PathBuf {
    crate::auth::cfg_dir().join("agenda").join(sub)
}

fn read(p: &std::path::Path) -> Option<Value> {
    serde_json::from_slice(&std::fs::read(p).ok()?).ok()
}

fn jobs(sub: &str) -> Vec<(PathBuf, Value)> {
    let mut v: Vec<(PathBuf, Value)> = std::fs::read_dir(dir(sub))
        .map(|d| d.filter_map(|e| e.ok()).map(|e| e.path()).filter(|p| p.extension().is_some_and(|x| x == "json")).filter_map(|p| Some((p.clone(), read(&p)?))).collect())
        .unwrap_or_default();
    v.sort_by_key(|(_, j)| j["quando"].as_i64().unwrap_or(0));
    v
}

fn plist_path() -> PathBuf {
    PathBuf::from(std::env::var("HOME").unwrap_or_default()).join("Library/LaunchAgents").join(format!("{LABEL}.plist"))
}

fn runner_on() -> bool {
    if cfg!(target_os = "macos") {
        plist_path().exists()
    } else {
        std::process::Command::new("crontab").arg("-l").output().map(|o| String::from_utf8_lossy(&o.stdout).contains("vf agenda run") || String::from_utf8_lossy(&o.stdout).contains("agenda run")).unwrap_or(false)
    }
}

/// grava o pedido; devolve o registro que o `vf publish` imprime
pub fn enqueue(args: &[String], quando: i64, plataforma: &str, conta: &str) -> Result<Value> {
    let d = dir("pendente");
    std::fs::create_dir_all(&d)?;
    let id = format!("{}-{}", tempo::rfc3339(quando).replace([':', '-'], "").trim_end_matches('Z'), crate::net::rand_hex(3));
    let mut job = json!({
        "id": id, "quando": quando, "quando_local": tempo::local(quando), "plataforma": plataforma, "conta": conta,
        "cwd": std::env::current_dir()?.display().to_string(), "args": args, "criado": tempo::rfc3339(tempo::now())
    });
    if plataforma == "yt" && pre_publicar(args) {
        let pre = quando.saturating_sub(ANTE_SEG);
        job["pre_quando"] = json!(pre);
        job["pre_local"] = json!(tempo::local(pre));
    }
    crate::util::write_json(&d.join(format!("{id}.json")), &job)?;
    if !runner_on() {
        eprintln!("ATENÇÃO: nada está rodando a agenda nesta máquina. Rode uma vez: vf agenda install\n  (o post sai na hora só se o computador estiver ligado; com ele desligado, sai na próxima vez que ligar)");
    }
    eprintln!("não mova nem apague {} até a hora do post", args.first().map(|s| s.as_str()).unwrap_or("o vídeo"));
    Ok(json!({ "plataforma": plataforma, "conta": conta, "estado": format!("agendado localmente para {}", tempo::local(quando)), "agenda_id": id, "cancelar": format!("vf agenda cancel id={id}") }))
}

fn local_path() -> PathBuf {
    dir("").join("local.json")
}

/// a conta usa a agenda local no YouTube (em vez do publishAt nativo)? Ajuste: `vf agenda local <conta> [off]`.
pub fn is_local(plataforma: &str, conta: &str) -> bool {
    read(&local_path()).and_then(|v| v.get(plataforma)?.as_array().map(|a| a.iter().any(|x| x.as_str() == Some(conta)))).unwrap_or(false)
}

fn local_cmd(args: &[String]) -> Result<()> {
    let mut v = read(&local_path()).unwrap_or_else(|| json!({}));
    let lista = |v: &Value| -> Vec<String> { v.get("yt").and_then(|x| x.as_array()).map(|a| a.iter().filter_map(|x| x.as_str().map(String::from)).collect()).unwrap_or_default() };
    let (conta, off) = match args {
        [] => {
            let l = lista(&v);
            println!("contas do YouTube com agenda local: {}", if l.is_empty() { "nenhuma".into() } else { l.join(", ") });
            println!("ligar: vf agenda local <conta>   desligar: vf agenda local <conta> off");
            return Ok(());
        }
        [c] => (c.as_str(), false),
        [c, o] if matches!(o.as_str(), "off" | "desligar" | "0") => (c.as_str(), true),
        _ => bail!("uso: vf agenda local [<conta> [off]]"),
    };
    let conta = crate::auth::resolve("yt", Some(conta))?;
    let mut l = lista(&v);
    l.retain(|c| c != &conta);
    if !off {
        l.push(conta.clone());
    }
    v["yt"] = json!(l);
    std::fs::create_dir_all(dir(""))?;
    crate::util::write_json(&local_path(), &v)?;
    if off {
        println!("YouTube/{conta}: volta ao publishAt nativo");
    } else {
        println!("YouTube/{conta}: vf publish ... at=... agora passa pela agenda local (não-listado 3 h antes, público na hora; precisa de vf agenda install e do Mac ligado). `local=0` num comando força o publishAt nativo.");
    }
    Ok(())
}

pub fn run(args: &[String]) -> Result<()> {
    if args.first().map(|s| s.as_str()) == Some("local") {
        return local_cmd(&args[1..]);
    }
    let (action, rest) = match args.first().map(|s| s.as_str()) {
        Some(a @ ("list" | "ls" | "run" | "cancel" | "retry" | "publicar" | "install" | "uninstall")) => (a, &args[1..]),
        Some(x) if !x.contains('=') => bail!("ação desconhecida: {x} (list | run | cancel id= | retry id= | publicar id= | local <conta> [off] | install | uninstall)"),
        _ => ("list", args),
    };
    let kv = Kv::parse(rest, &[])?;
    kv.check_known(&["id", "conta", "account"])?;
    match action {
        "list" | "ls" => list(),
        "run" => run_due(),
        "publicar" => {
            let id = kv.get("id").context("diga o ID do vídeo: id=<ID> (vf agenda list)")?;
            let res = crate::platform::yt_set_public(kv.get("conta").or(kv.get("account")), id)?;
            println!("{}", serde_json::to_string_pretty(&res)?);
            Ok(())
        }
        "cancel" | "retry" => {
            let id = kv.get("id").context("diga qual: id=<id> (vf agenda list)")?;
            let (from, to) = if action == "cancel" { ("pendente", "cancelado") } else { ("falhou", "pendente") };
            let src = dir(from).join(format!("{id}.json"));
            if !src.exists() {
                bail!("{id} não está em {from} (vf agenda list)");
            }
            std::fs::create_dir_all(dir(to))?;
            std::fs::rename(&src, dir(to).join(format!("{id}.json")))?;
            println!("{id}: {from} -> {to}");
            Ok(())
        }
        "install" => install(),
        _ => uninstall(),
    }
}

fn list() -> Result<()> {
    let now = tempo::now();
    for sub in ["pendente", "falhou", "feito"] {
        let js = jobs(sub);
        if js.is_empty() {
            continue;
        }
        println!("== {sub}");
        for (_, j) in js.iter().rev().take(if sub == "feito" { 10 } else { usize::MAX }).collect::<Vec<_>>().into_iter().rev() {
            let q = j["quando"].as_i64().unwrap_or(0);
            let mut nota = String::new();
            if sub == "pendente" {
                if let Some(vid) = j["video_id"].as_str() {
                    nota.push_str(&format!("  [não-listado {vid} → público {}]", j["quando_local"].as_str().unwrap_or("")));
                } else if let Some(pre) = j["pre_local"].as_str() {
                    nota.push_str(&format!("  [não-listado às {pre}]"));
                }
                if q <= now {
                    nota.push_str("  (vencido: sai no próximo vf agenda run)");
                }
            } else if sub == "falhou" {
                nota = format!("  erro: {}", j["erro"].as_str().unwrap_or(""));
            }
            println!(
                "{:<28} {} {:<8} {:<16} {}{}",
                j["id"].as_str().unwrap_or(""),
                j["quando_local"].as_str().unwrap_or(""),
                j["plataforma"].as_str().unwrap_or(""),
                j["conta"].as_str().unwrap_or(""),
                j["args"].get(0).and_then(|x| x.as_str()).unwrap_or(""),
                nota
            );
        }
    }
    println!("executor: {}", if runner_on() { "ligado" } else { "DESLIGADO (vf agenda install)" });
    Ok(())
}

fn run_due() -> Result<()> {
    std::fs::create_dir_all(dir("pendente"))?;
    // trava simples contra duas execuções ao mesmo tempo (launchd + manual)
    let lock = dir("").join(".lock");
    if let Ok(m) = std::fs::metadata(&lock) {
        let idade = m.modified().ok().and_then(|t| t.elapsed().ok()).map(|d| d.as_secs()).unwrap_or(0);
        if idade < 3600 {
            eprintln!("outra vf agenda run em andamento ({lock:?}); saindo");
            return Ok(());
        }
    }
    std::fs::write(&lock, std::process::id().to_string())?;
    let now = tempo::now();
    let original = std::env::current_dir()?;
    let mut n = 0;
    for (path, mut j) in jobs("pendente") {
        let args: Vec<String> = j["args"].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(String::from)).collect()).unwrap_or_default();
        let id = j["id"].as_str().unwrap_or("").to_string();
        let plataforma = j["plataforma"].as_str().unwrap_or("").to_string();
        let conta = j["conta"].as_str().unwrap_or("").to_string();
        let q = j["quando"].as_i64().unwrap_or(i64::MAX);

        // pedidos gravados antes da pré-publicação também passam a subir não-listado antes da hora
        if plataforma == "yt" && pre_publicar(&args) && j["pre_quando"].is_null() && j["video_id"].is_null() {
            let pre = q.saturating_sub(ANTE_SEG);
            j["pre_quando"] = json!(pre);
            j["pre_local"] = json!(tempo::local(pre));
            crate::util::write_json(&path, &j)?;
        }

        // 1) 3 h antes: sobe como não-listado para o algoritmo começar a analisar
        if plataforma == "yt" && j["video_id"].is_null() && j["pre_quando"].as_i64().is_some_and(|pre| pre <= now) {
            n += 1;
            let pre_args: Vec<String> = args.iter().map(|a| {
                if pre_publicar(std::slice::from_ref(a)) { "mode=nao-listado".to_string() } else { a.clone() }
            }).collect();
            eprintln!("[{}] pré-publicando {id} como não-listado…", tempo::local(now));
            let r = std::env::set_current_dir(j["cwd"].as_str().unwrap_or("."))
                .context("pasta do projeto sumiu")
                .and_then(|_| crate::platform::publish_run(&pre_args, true));
            let _ = std::env::set_current_dir(&original);
            match r {
                Ok(res) => {
                    let vid = res.first().and_then(|x| x["id"].as_str()).unwrap_or("").to_string();
                    if vid.is_empty() {
                        j["erro"] = json!("YouTube não devolveu o ID na pré-publicação");
                        j["executado"] = json!(tempo::rfc3339(tempo::now()));
                        std::fs::create_dir_all(dir("falhou"))?;
                        crate::util::write_json(&dir("falhou").join(format!("{id}.json")), &j)?;
                        let _ = std::fs::remove_file(&path);
                        continue;
                    }
                    j["video_id"] = json!(vid);
                    j["pre_resultado"] = json!(res);
                    j["pre_executado"] = json!(tempo::rfc3339(tempo::now()));
                    if let Some(o) = j.as_object_mut() {
                        o.remove("erro");
                    }
                    crate::util::write_json(&path, &j)?;
                    eprintln!("{id}: não-listado {vid} no ar; troca para público às {}", tempo::local(q));
                }
                Err(e) => {
                    eprintln!("{id}: pré-publicação falhou: {e:#}");
                    j["erro"] = json!(format!("pré-publicação: {e:#}"));
                    j["executado"] = json!(tempo::rfc3339(tempo::now()));
                    std::fs::create_dir_all(dir("falhou"))?;
                    crate::util::write_json(&dir("falhou").join(format!("{id}.json")), &j)?;
                    let _ = std::fs::remove_file(&path);
                    continue;
                }
            }
        }

        if q > now {
            continue;
        }
        n += 1;
        // 2) hora marcada: troca o não-listado por público; se não houve pré-publicação, posta direto
        let r = if let Some(vid) = j["video_id"].as_str() {
            eprintln!("[{}] tornando {id} ({vid}) público…", tempo::local(now));
            crate::platform::yt_set_public(Some(&conta), vid)
        } else {
            eprintln!("[{}] postando {id}…", tempo::local(now));
            std::env::set_current_dir(j["cwd"].as_str().unwrap_or("."))
                .context("pasta do projeto sumiu")
                .and_then(|_| crate::platform::publish_run(&args, true))
                .map(|res| res.into_iter().next().unwrap_or(json!({})))
        };
        let _ = std::env::set_current_dir(&original);
        match r {
            Ok(res) => {
                let mut final_res = j["pre_resultado"].clone();
                if final_res.is_array() {
                    if let Some(first) = final_res.get_mut(0) {
                        first["privacidade"] = json!("public");
                        first["estado"] = json!("PÚBLICO");
                        first["publicado_em"] = json!(tempo::rfc3339(tempo::now()));
                        first["trocado_para_publico"] = json!(res);
                    }
                } else {
                    final_res = json!([res]);
                }
                j["resultado"] = final_res;
                j["executado"] = json!(tempo::rfc3339(tempo::now()));
                std::fs::create_dir_all(dir("feito"))?;
                crate::util::write_json(&dir("feito").join(format!("{id}.json")), &j)?;
                let _ = std::fs::remove_file(&path);
            }
            Err(e) => {
                eprintln!("{id}: {e:#}");
                if j["video_id"].as_str().is_some() {
                    // vídeo já está no ar como não-listado: não reenvia, só repete a troca na próxima rodada
                    j["erro_publicar"] = json!(format!("{e:#}"));
                    crate::util::write_json(&path, &j)?;
                } else {
                    j["erro"] = json!(format!("{e:#}"));
                    j["executado"] = json!(tempo::rfc3339(tempo::now()));
                    std::fs::create_dir_all(dir("falhou"))?;
                    crate::util::write_json(&dir("falhou").join(format!("{id}.json")), &j)?;
                    let _ = std::fs::remove_file(&path);
                }
            }
        }
    }
    let _ = std::fs::remove_file(&lock);
    if n == 0 {
        eprintln!("nada vencido na agenda");
    }
    Ok(())
}

fn install() -> Result<()> {
    let exe = std::env::current_exe()?.canonicalize()?;
    let log = dir("").join("agenda.log");
    std::fs::create_dir_all(dir(""))?;
    if !cfg!(target_os = "macos") {
        println!("adicione ao crontab (crontab -e):\n*/5 * * * * {} agenda run >> {} 2>&1", exe.display(), log.display());
        return Ok(());
    }
    let path_env = std::env::var("PATH").unwrap_or_default();
    let plist = format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>{LABEL}</string>
  <key>ProgramArguments</key><array><string>{exe}</string><string>agenda</string><string>run</string></array>
  <key>StartInterval</key><integer>300</integer>
  <key>RunAtLoad</key><true/>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>{path}</string></dict>
  <key>StandardOutPath</key><string>{log}</string>
  <key>StandardErrorPath</key><string>{log}</string>
</dict>
</plist>
"#,
        exe = xml(&exe.display().to_string()),
        path = xml(&path_env),
        log = xml(&log.display().to_string())
    );
    let p = plist_path();
    std::fs::create_dir_all(p.parent().unwrap())?;
    let _ = std::process::Command::new("launchctl").args(["unload", &p.display().to_string()]).output();
    std::fs::write(&p, plist)?;
    let st = std::process::Command::new("launchctl").args(["load", "-w", &p.display().to_string()]).status()?;
    if !st.success() {
        bail!("launchctl load falhou ({})", p.display());
    }
    println!("agenda ligada: {} roda `vf agenda run` a cada 5 min (log: {})", p.display(), log.display());
    Ok(())
}

fn uninstall() -> Result<()> {
    let p = plist_path();
    if p.exists() {
        let _ = std::process::Command::new("launchctl").args(["unload", &p.display().to_string()]).output();
        std::fs::remove_file(&p)?;
        println!("agenda desligada ({} removido); pedidos pendentes continuam em {}", p.display(), dir("pendente").display());
    } else {
        println!("a agenda não estava ligada");
    }
    Ok(())
}

fn xml(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}
