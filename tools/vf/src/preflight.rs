//! `vf preflight previa=<mp4> [dir=.] [rotulo=] [aprovado=<camera.json>] [legendado=<mp4>] [cortes=<json>] [edl=data/edl.json] [pular="nome:motivo,…"]`
//!
//! Checagem na PRÉVIA, antes do render final caro (Plano Mestre v4, item 2.1; trava `preflight` do cartoon-3d).
//! Roda checagens nomeadas e grava `out/preflight/<rotulo>/preflight.json` com comando, limite, resultado, código de saída e
//! hashes (prévia + código do projeto). Sai 1 se qualquer checagem não passou. O QA estrito da entrega continua obrigatório.
//!
//! Checagens:
//!   camera-limpo      camera.py --confere na prévia (segmentação por vales do caso 42, faixa de legenda já mascarada)
//!   camera-legendado  idem na prévia legendada, se `legendado=` vier; limpo aprova e legendado reprova = caso 33 (legenda)
//!   edl-check         bun edl-check.mjs <edl> no projeto
//!   contatos          comando do projeto em factory.yaml > preflight.contatos (ex.: bun scripts/contatos-lotes.mjs p2 pre 1933)
//!   trilha            comando do projeto em factory.yaml > preflight.trilha (trilha-analise: SALTO, SURGE, SOME, VIRA_SECO)
//!
//! Lição do caso 42 (a4 p2 r12/r13): o medidor de câmera é global e o movimento do ator entra nele. Quando a câmera reprova e
//! existe a medição da última versão aprovada (`aprovado=`), o preflight roda camera-vs-ator.py e diz se mudou a CÂMERA (fundo)
//! ou o ATOR (atuação). Veredito ATOR continua reprovando, mas a correção indicada é na atuação/velocidade do ator, não na câmera,
//! e nenhum limite é afrouxado. Sem `aprovado=`, o relatório avisa que a causa não foi separada.
//! Checagem sem comando definido fica `pendente` e reprova; `pular=nome:motivo` registra exceção com motivo (não reprova).
use crate::kv::Kv;
use crate::perfis::root;
use anyhow::{bail, Context, Result};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::Instant;

#[derive(Debug, Clone, PartialEq)]
pub enum Estado {
    Ok,
    Reprovado,
    Pendente,
    Pulado,
}

impl Estado {
    fn nome(&self) -> &'static str {
        match self {
            Estado::Ok => "ok",
            Estado::Reprovado => "reprovado",
            Estado::Pendente => "pendente",
            Estado::Pulado => "pulado",
        }
    }
    fn passa(&self) -> bool {
        matches!(self, Estado::Ok | Estado::Pulado)
    }
}

pub struct Check {
    nome: String,
    comando: String,
    limite: String,
    estado: Estado,
    codigo: Option<i32>,
    segundos: f64,
    nota: String,
    log: Option<String>,
}

/// `pular="contatos:motivo, trilha:outro motivo"` -> [(nome, motivo)]. Motivo é obrigatório.
pub fn parse_pular(s: &str) -> Result<Vec<(String, String)>> {
    let mut v = vec![];
    for item in s.split(',').map(str::trim).filter(|x| !x.is_empty()) {
        let (n, m) = item.split_once(':').with_context(|| format!("pular= precisa de motivo: \"{item}\" (use nome:motivo)"))?;
        let (n, m) = (n.trim(), m.trim());
        if m.is_empty() {
            bail!("pular= sem motivo para \"{n}\"");
        }
        v.push((n.to_string(), m.to_string()));
    }
    Ok(v)
}

/// Lê a linha "VEREDITO: X" do camera-vs-ator.py.
pub fn veredito(saida: &str) -> Option<String> {
    saida.lines().find_map(|l| l.trim().strip_prefix("VEREDITO:").map(|x| x.trim().to_string()))
}

/// Diagnóstico do caso 42 a partir do veredito.
pub fn diagnostico(v: Option<&str>) -> String {
    match v {
        Some("ATOR") => "caso 42: o fundo (câmera) é igual ao da versão aprovada e só o movimento do ator mudou. Corrija a atuação \
            (velocidade/parada do ator na trilha, PASSO_RAPIDO), não a câmera; não afrouxe limites."
            .into(),
        Some("CAMERA") => "a câmera mudou em relação à versão aprovada: corrija a curva de câmera (camera-picos.py aponta o plano)".into(),
        Some("IGUAL") => "câmera e atuação iguais à versão aprovada: confira se o alvo ou o corte mudou (camera_eventos.py)".into(),
        _ => "causa não separada: rode de novo com aprovado=<camera.json da última versão aprovada> (caso 42)".into(),
    }
}

/// Comandos do projeto em factory.yaml > preflight: { contatos: "...", trilha: "..." }.
pub fn comandos_projeto(yaml: &str) -> (Option<String>, Option<String>) {
    let v: serde_yaml::Value = serde_yaml::from_str(yaml).unwrap_or(serde_yaml::Value::Null);
    let p = &v["preflight"];
    let s = |k: &str| p[k].as_str().map(str::trim).filter(|x| !x.is_empty()).map(String::from);
    (s("contatos"), s("trilha"))
}

pub fn status_final(checks: &[Check]) -> bool {
    checks.iter().all(|c| c.estado.passa())
}

fn python() -> String {
    let venv = root().join("tests/skills/.venv/bin/python");
    if venv.is_file() {
        venv.display().to_string()
    } else {
        "python3".into()
    }
}

fn sha_arquivo(p: &Path) -> Option<String> {
    let b = std::fs::read(p).ok()?;
    Some(format!("{:x}", Sha256::digest(&b)))
}

/// Hash do código do projeto: src/ e scripts/ em ordem, ignorando node_modules.
fn sha_codigo(dir: &Path) -> Option<String> {
    let mut files = vec![];
    for sub in ["src", "scripts"] {
        let mut stack = vec![dir.join(sub)];
        while let Some(d) = stack.pop() {
            let Ok(rd) = std::fs::read_dir(&d) else { continue };
            for e in rd.flatten() {
                let p = e.path();
                if p.file_name().map_or(false, |n| n == "node_modules") {
                    continue;
                }
                if p.is_dir() {
                    stack.push(p)
                } else {
                    files.push(p)
                }
            }
        }
    }
    if files.is_empty() {
        return None;
    }
    files.sort();
    let mut h = Sha256::new();
    for f in &files {
        h.update(f.strip_prefix(dir).unwrap_or(f).to_string_lossy().as_bytes());
        h.update(std::fs::read(f).unwrap_or_default());
    }
    Some(format!("{:x} ({} arquivos)", h.finalize(), files.len()))
}

fn rodar(nome: &str, cmd: &str, cwd: &Path, logs: &Path, limite: &str) -> Check {
    let t = Instant::now();
    let out = Command::new("sh").arg("-c").arg(cmd).current_dir(cwd).output();
    let segundos = t.elapsed().as_secs_f64();
    let log = logs.join(format!("{nome}.log"));
    match out {
        Ok(o) => {
            let mut texto = String::from_utf8_lossy(&o.stdout).to_string();
            texto.push_str(&String::from_utf8_lossy(&o.stderr));
            let _ = std::fs::write(&log, &texto);
            let ok = o.status.success();
            Check {
                nome: nome.into(),
                comando: cmd.into(),
                limite: limite.into(),
                estado: if ok { Estado::Ok } else { Estado::Reprovado },
                codigo: o.status.code(),
                segundos,
                nota: String::new(),
                log: Some(log.display().to_string()),
            }
        }
        Err(e) => Check {
            nome: nome.into(),
            comando: cmd.into(),
            limite: limite.into(),
            estado: Estado::Reprovado,
            codigo: None,
            segundos,
            nota: format!("não executou: {e}"),
            log: None,
        },
    }
}

fn pendente(nome: &str, limite: &str, nota: &str) -> Check {
    Check { nome: nome.into(), comando: String::new(), limite: limite.into(), estado: Estado::Pendente, codigo: None, segundos: 0.0, nota: nota.into(), log: None }
}

fn q(p: &Path) -> String {
    format!("'{}'", p.display().to_string().replace('\'', "'\\''"))
}

pub fn run(args: &[String]) -> Result<()> {
    let kv = Kv::parse(args, &[])?;
    kv.check_known(&["previa", "dir", "rotulo", "aprovado", "legendado", "cortes", "edl", "pular"])?;
    let dir = PathBuf::from(kv.get("dir").unwrap_or(".")).canonicalize().context("dir= não existe")?;
    let previa = PathBuf::from(kv.get("previa").context("uso: vf preflight previa=<prévia integral .mp4> [dir=] [aprovado=<camera.json aprovado>] [legendado=<mp4>] [pular=nome:motivo]")?);
    let previa = if previa.is_absolute() { previa } else { dir.join(previa) };
    if !previa.is_file() {
        bail!("prévia não encontrada: {}", previa.display());
    }
    let abs = |s: &str| {
        let p = PathBuf::from(s);
        if p.is_absolute() { p } else { dir.join(p) }
    };
    let rotulo = kv.get("rotulo").map(String::from).unwrap_or_else(|| previa.file_stem().unwrap_or_default().to_string_lossy().to_string());
    let outdir = dir.join("out/preflight").join(&rotulo);
    std::fs::create_dir_all(&outdir)?;
    let pular = parse_pular(kv.get("pular").unwrap_or(""))?;
    let yaml = std::fs::read_to_string(dir.join("factory.yaml")).unwrap_or_default();
    let (cmd_contatos, cmd_trilha) = comandos_projeto(&yaml);
    let r = root();
    let py = python();
    let camera_py = r.join("skills/analise/scripts/camera.py");
    let cva = r.join("skills/animacao/scripts/camera-vs-ator.py");
    let cortes = kv.get("cortes").map(|c| format!(" --cortes {}", q(&abs(c)))).unwrap_or_default();
    let lim_cam = "alvos cartoon-3d de camera.py --confere (mediana 3,5-6 px/f, parados <= 6 %, glide 22-38 f/pico <= 22/simetria 0,4-0,6, whips >= 1 por 15 s, 9-14 f, pico 40-60)";

    let mut checks: Vec<Check> = vec![];
    // camera-limpo (+ diagnóstico do caso 42)
    let cam_json = outdir.join("camera.json");
    let mut c = rodar("camera-limpo", &format!("{py} -I {} {} -o {}{cortes} --confere", q(&camera_py), q(&previa), q(&cam_json)), &dir, &outdir, lim_cam);
    if c.estado == Estado::Reprovado {
        let v = kv.get("aprovado").map(|a| {
            let cmd = format!("{py} -I {} {} {}", q(&cva), q(&abs(a)), q(&cam_json));
            let o = Command::new("sh").arg("-c").arg(&cmd).current_dir(&dir).output();
            let s = o.map(|o| String::from_utf8_lossy(&o.stdout).to_string()).unwrap_or_default();
            let _ = std::fs::write(outdir.join("camera-vs-ator.log"), &s);
            veredito(&s)
        });
        c.nota = diagnostico(v.flatten().as_deref());
    }
    let limpo_ok = c.estado == Estado::Ok;
    checks.push(c);
    // camera-legendado / pareado (caso 33)
    if let Some(l) = kv.get("legendado") {
        let mut c = rodar(
            "camera-legendado",
            &format!("{py} -I {} {} -o {}{cortes} --confere", q(&camera_py), q(&abs(l)), q(&outdir.join("camera_legendado.json"))),
            &dir,
            &outdir,
            lim_cam,
        );
        if c.estado == Estado::Reprovado && limpo_ok {
            c.nota = "caso 33: a versão limpa aprova e a legendada reprova; a legenda queimada muda o fluxo. Compare com a mesma faixa coberta nas duas, sem afrouxar limites".into();
        }
        checks.push(c);
    }
    // edl-check
    let edl = abs(kv.get("edl").unwrap_or("data/edl.json"));
    checks.push(if edl.is_file() {
        rodar("edl-check", &format!("bun {} {}", q(&r.join("skills/animacao/scripts/edl-check.mjs")), q(&edl)), &dir, &outdir, "animação real >= 70 % e <= 6 s seguidos sem animação")
    } else {
        pendente("edl-check", "animação real >= 70 %", &format!("{} não existe (use edl=)", edl.display()))
    });
    // contatos e trilha: comandos do projeto
    for (nome, cmd, lim) in [
        ("contatos", &cmd_contatos, "0 violações (sólido, ator, sem chão, pé afundado > 5 cm), todos os quadros, sem lacuna nem repetição, raio do figurino atual"),
        ("trilha", &cmd_trilha, "sem SALTO, SURGE/SOME longe da borda ou VIRA_SECO sem justificativa"),
    ] {
        checks.push(match cmd {
            Some(cmd) => rodar(nome, cmd, &dir, &outdir, lim),
            None => pendente(nome, lim, &format!("defina factory.yaml > preflight.{nome} com o comando do projeto")),
        });
    }
    // exceções com motivo
    for (n, m) in &pular {
        match checks.iter_mut().find(|c| &c.nome == n) {
            Some(c) => {
                c.estado = Estado::Pulado;
                c.nota = format!("pulado: {m}");
            }
            None => bail!("pular=: checagem desconhecida \"{n}\""),
        }
    }

    let ok = status_final(&checks);
    let rel = json!({
        "previa": previa.display().to_string(),
        "previa_sha256": sha_arquivo(&previa),
        "codigo_sha256": sha_codigo(&dir),
        "rotulo": rotulo,
        "aprovado": ok,
        "checagens": checks.iter().map(|c| json!({
            "nome": c.nome, "estado": c.estado.nome(), "comando": c.comando, "limite": c.limite,
            "codigo": c.codigo, "segundos": (c.segundos * 10.0).round() / 10.0, "nota": c.nota, "log": c.log,
        })).collect::<Vec<Value>>(),
    });
    let out_json = outdir.join("preflight.json");
    crate::util::write_json(&out_json, &rel)?;
    println!("preflight {} · {}", rotulo, if ok { "APROVADO" } else { "REPROVADO" });
    for c in &checks {
        let extra = if c.nota.is_empty() { String::new() } else { format!(" — {}", c.nota) };
        println!("  {:<17} {:<9}{}", c.nome, c.estado.nome().to_uppercase(), extra);
    }
    println!("  relatório: {}", out_json.display());
    if !ok {
        std::process::exit(1);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pular_exige_motivo() {
        assert_eq!(parse_pular("contatos: lote antigo, trilha:x").unwrap(), vec![("contatos".into(), "lote antigo".into()), ("trilha".into(), "x".into())]);
        assert!(parse_pular("contatos").is_err());
        assert!(parse_pular("contatos:  ").is_err());
        assert!(parse_pular("").unwrap().is_empty());
    }

    #[test]
    fn caso42_veredito_ator_aponta_atuacao() {
        let s = "quadros 1902 (sem trocas de cena): fundo dif mediana 0.08\nVEREDITO: ATOR\n  f206: mag 3.3 -> 7.5";
        let v = veredito(s);
        assert_eq!(v.as_deref(), Some("ATOR"));
        let d = diagnostico(v.as_deref());
        assert!(d.contains("caso 42") && d.contains("não a câmera"));
        assert!(diagnostico(None).contains("aprovado="));
        assert!(diagnostico(Some("CAMERA")).contains("curva de câmera"));
    }

    #[test]
    fn comandos_do_factory_yaml() {
        let y = "perfil: cartoon-3d\npreflight:\n  contatos: \"bun scripts/contatos-lotes.mjs p2 pre 1933\"\n  trilha: ''\n";
        let (c, t) = comandos_projeto(y);
        assert_eq!(c.as_deref(), Some("bun scripts/contatos-lotes.mjs p2 pre 1933"));
        assert!(t.is_none());
        assert_eq!(comandos_projeto("perfil: x\n"), (None, None));
    }

    #[test]
    fn pendente_reprova_pulado_passa() {
        let mk = |e: Estado| Check { nome: "x".into(), comando: String::new(), limite: String::new(), estado: e, codigo: None, segundos: 0.0, nota: String::new(), log: None };
        assert!(status_final(&[mk(Estado::Ok), mk(Estado::Pulado)]));
        assert!(!status_final(&[mk(Estado::Ok), mk(Estado::Pendente)]));
        assert!(!status_final(&[mk(Estado::Reprovado)]));
    }
}
