//! Produção em lote: vários canais, 20+ vídeos por dia, uma aprovação de roteiros por dia.
//!
//! vf lote init                                   cria ~/.config/vf/fabrica.yaml (canais ativos + limites)
//! vf lote dia [canais=a,b] [n=] [data=]           cria os vídeos do dia pela pauta de cada canal e grava a fila
//! vf lote pagina [data=]                          aprovacao.html com todos os roteiros prontos (um campo por vídeo)
//! vf lote aprovar [data=] ok=1-7,9 refaz=8 nota8="..."   grava as decisões (refazer volta ao roteiro uma vez)
//! vf lote proximo [data=]                         próximos passos respeitando os limites (roteiros, produções, renders)
//! vf lote marca <id> <estado|inicio> [data=]      avança um vídeo (render medido vira previsão por perfil)
//! vf lote status [data=]                          fila, tempos medidos e previsão do dia
use crate::kv::Kv;
use crate::perfis;
use crate::tempo;
use crate::util::write_json;
use anyhow::{bail, Context, Result};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::process::Command;

pub const ESTADOS: &[&str] = &["roteiro", "aprovacao", "producao", "render", "qa", "entregue", "descartado", "falhou"];

fn home() -> PathBuf {
    PathBuf::from(std::env::var("HOME").unwrap_or_default())
}

fn expand(p: &str) -> PathBuf {
    match p.strip_prefix("~/") {
        Some(r) => home().join(r),
        None => PathBuf::from(p),
    }
}

fn base_dir() -> PathBuf {
    std::env::var("VF_FILA").map(PathBuf::from).unwrap_or_else(|_| home().join(".cache/vf/fila"))
}

fn fabrica_path() -> PathBuf {
    std::env::var("VF_FABRICA").map(PathBuf::from).unwrap_or_else(|_| {
        std::env::var("XDG_CONFIG_HOME").map(PathBuf::from).unwrap_or_else(|_| home().join(".config")).join("vf/fabrica.yaml")
    })
}

#[derive(Deserialize, Serialize, Debug, Clone)]
#[serde(default)]
pub struct Limites {
    /// roteiros escritos ao mesmo tempo (um sub-agente cada)
    pub roteiros: usize,
    /// vídeos na esteira de produção ao mesmo tempo (cada um com seus sub-agentes)
    pub producoes: usize,
    /// renders simultâneos (o gargalo do cartoon-3d)
    pub renders: usize,
    /// prompts/dia do Google Flow (cota global, a mesma do flow-lotes.mjs)
    pub flow_prompts_dia: u32,
    /// horas de máquina por dia para render (previsão)
    pub horas_render: f64,
}

impl Default for Limites {
    fn default() -> Self {
        Limites { roteiros: 8, producoes: 3, renders: 2, flow_prompts_dia: 20, horas_render: 12.0 }
    }
}

#[derive(Deserialize, Serialize, Debug, Default)]
#[serde(default)]
pub struct Fabrica {
    pub canais: Vec<String>,
    pub limites: Limites,
}

pub fn fabrica() -> Result<Fabrica> {
    let p = fabrica_path();
    if !p.exists() {
        bail!("{} não existe: rode `vf lote init` e liste os canais", p.display());
    }
    Ok(serde_yaml::from_str(&std::fs::read_to_string(&p)?)?)
}

#[derive(Deserialize, Serialize, Debug, Clone)]
pub struct Item {
    pub id: usize,
    pub canal: String,
    pub canal_dir: String,
    pub projeto: String,
    pub titulo: String,
    pub ideia: String,
    pub nota: f64,
    pub perfil: String,
    pub duracao: f64,
    pub estado: String,
    #[serde(default)]
    pub ativo: bool,
    #[serde(default)]
    pub refeito: u32,
    #[serde(default)]
    pub comentario: String,
    /// estado -> epoch de quando entrou; "inicio_<estado>" quando começou a trabalhar nele
    #[serde(default)]
    pub t: BTreeMap<String, i64>,
}

#[derive(Deserialize, Serialize, Debug, Default)]
pub struct Fila {
    pub data: String,
    pub itens: Vec<Item>,
}

fn hoje() -> String {
    tempo::local(tempo::now()).chars().take(10).collect()
}

fn fila_path(data: &str) -> PathBuf {
    base_dir().join(format!("{data}.json"))
}

fn ler_fila(data: &str) -> Result<Fila> {
    let p = fila_path(data);
    if !p.exists() {
        bail!("sem fila em {} (vf lote dia)", p.display());
    }
    Ok(serde_json::from_slice(&std::fs::read(&p)?)?)
}

fn gravar_fila(f: &Fila) -> Result<()> {
    std::fs::create_dir_all(base_dir())?;
    write_json(&fila_path(&f.data), f)
}

// ------------------------------------------------------------------ pauta
#[derive(Debug, Clone)]
pub struct Ideia {
    pub linha: usize,
    pub ideia: String,
    pub titulo: String,
    pub nota: f64,
}

fn celulas(l: &str) -> Vec<String> {
    let t = l.trim().trim_start_matches('|').trim_end_matches('|');
    t.split('|').map(|c| c.trim().to_string()).collect()
}

/// ideias da tabela da pauta com status ideia/fila e nota >= 7, maior nota primeiro
pub fn ideias(pauta: &str) -> Vec<Ideia> {
    let mut v = Vec::new();
    let mut cab: Option<Vec<String>> = None;
    for (i, l) in pauta.lines().enumerate() {
        if !l.trim_start().starts_with('|') {
            cab = None;
            continue;
        }
        let c = celulas(l);
        if c.iter().all(|x| x.chars().all(|ch| ch == '-' || ch == ':' || ch == ' ')) {
            continue;
        }
        match &cab {
            None => {
                if c.iter().any(|x| x.eq_ignore_ascii_case("nota")) && c.iter().any(|x| x.eq_ignore_ascii_case("status")) {
                    cab = Some(c.iter().map(|x| x.to_lowercase()).collect());
                }
            }
            Some(h) => {
                let col = |nome: &str| h.iter().position(|x| x.starts_with(nome)).and_then(|k| c.get(k)).cloned().unwrap_or_default();
                let nota: f64 = col("nota").replace(',', ".").parse().unwrap_or(0.0);
                let st = col("status").to_lowercase();
                let ideia = col("ideia");
                if nota >= 7.0 && (st == "ideia" || st == "fila" || st.is_empty()) && !ideia.is_empty() {
                    let titulo = Some(col("título")).filter(|t| !t.is_empty()).unwrap_or_else(|| col("titulo"));
                    v.push(Ideia { linha: i, ideia, titulo, nota });
                }
            }
        }
    }
    v.sort_by(|a, b| b.nota.total_cmp(&a.nota));
    v
}

fn marca_pauta(pauta: &str, linha: usize, status: &str) -> String {
    pauta
        .lines()
        .enumerate()
        .map(|(i, l)| {
            if i != linha {
                return l.to_string();
            }
            let mut c = celulas(l);
            if let Some(last) = c.last_mut() {
                *last = status.to_string();
            }
            format!("| {} |", c.join(" | "))
        })
        .collect::<Vec<_>>()
        .join("\n")
        + "\n"
}

fn slug(s: &str) -> String {
    let mut o = String::new();
    for ch in s.to_lowercase().chars() {
        let c = match ch {
            'á' | 'à' | 'â' | 'ã' => 'a',
            'é' | 'ê' => 'e',
            'í' => 'i',
            'ó' | 'ô' | 'õ' => 'o',
            'ú' => 'u',
            'ç' => 'c',
            c if c.is_ascii_alphanumeric() => c,
            _ => '-',
        };
        if c != '-' || !o.ends_with('-') {
            o.push(c);
        }
    }
    o.trim_matches('-').chars().take(40).collect::<String>().trim_end_matches('-').to_string()
}

// ------------------------------------------------------------------ canal
struct Canal {
    nome: String,
    dir: PathBuf,
    perfil: String,
    formatos: String,
    por_dia: usize,
    duracao: f64,
}

fn canal(dir: &Path) -> Result<Canal> {
    let y: serde_yaml::Value = serde_yaml::from_str(&std::fs::read_to_string(dir.join("canal.yaml")).with_context(|| format!("{}/canal.yaml", dir.display()))?)?;
    let nome = dir.file_name().unwrap().to_string_lossy().to_string();
    let ent = y["etapas"]["entrevista"].as_str().unwrap_or("pendente");
    if ent != "feito" {
        bail!("canal {nome}: entrevista {ent} (posto 0 da esteira: skill canal, `novo`)");
    }
    let perfil = y["perfil"].as_str().filter(|s| !s.is_empty()).context(format!("canal {nome} sem perfil"))?.to_string();
    let principal = y["formatos"]["principal"].as_str().unwrap_or("yt-short").to_string();
    let mut fs = vec![principal.clone()];
    if let Some(d) = y["formatos"]["derivados"].as_sequence() {
        // derivados de um longo saem por recorte depois; no projeto ficam só os formatos do mesmo vídeo
        if principal != "yt-long" {
            fs.extend(d.iter().filter_map(|x| x.as_str().map(String::from)).filter(|x| x != "yt-long"));
        }
    }
    let por_dia = y["cadencia"]["por_dia"].as_u64().unwrap_or(1) as usize;
    let duracao = y["formatos"]["duracao_alvo"].as_f64().unwrap_or(if principal == "yt-long" { 720.0 } else { 60.0 });
    Ok(Canal { nome, dir: dir.to_path_buf(), perfil, formatos: fs.join(","), por_dia, duracao })
}

// ------------------------------------------------------------------ medidas (render real por perfil)
fn medidas_path() -> PathBuf {
    base_dir().join("medidas.json")
}

fn medidas() -> BTreeMap<String, Vec<f64>> {
    std::fs::read(medidas_path()).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
}

fn rsps(perfil: &str, ps: &perfis::Perfis) -> (f64, bool) {
    let m = medidas();
    match m.get(perfil).filter(|v| !v.is_empty()) {
        Some(v) => (v.iter().sum::<f64>() / v.len() as f64, true),
        None => (ps.perfis.get(perfil).map(|p| p.render_s_por_s).filter(|x| *x > 0.0).unwrap_or(1.0), false),
    }
}

fn flow_restante(lim: &Limites) -> u32 {
    let p = home().join(".cache/vf/flow-cota.json");
    let v: serde_json::Value = std::fs::read(&p).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
    let max = v["max_prompts"].as_u64().map(|x| x as u32).unwrap_or(lim.flow_prompts_dia);
    let usados = if v["dia"].as_str() == Some(&hoje()) { v["prompts"].as_u64().unwrap_or(0) as u32 } else { 0 };
    max.saturating_sub(usados)
}

fn set_factory_etapa(projeto: &Path, etapa: &str, valor: &str) -> Result<()> {
    let f = projeto.join("factory.yaml");
    let Ok(t) = std::fs::read_to_string(&f) else { return Ok(()) };
    let mut ok = false;
    let out: Vec<String> = t
        .lines()
        .map(|l| {
            let tl = l.trim_start();
            if !ok && l.starts_with("  ") && tl.starts_with(&format!("{etapa}:")) {
                ok = true;
                let resto = l.split_once('#').map(|(_, c)| format!("  #{c}")).unwrap_or_default();
                format!("  {etapa}: {valor}{resto}")
            } else {
                l.to_string()
            }
        })
        .collect();
    std::fs::write(&f, out.join("\n") + "\n")?;
    Ok(())
}

fn ids(s: &str) -> Result<Vec<usize>> {
    let mut v = Vec::new();
    for p in s.split(',').map(str::trim).filter(|p| !p.is_empty()) {
        match p.split_once('-') {
            Some((a, b)) => v.extend(a.parse::<usize>()?..=b.parse::<usize>()?),
            None => v.push(p.parse()?),
        }
    }
    Ok(v)
}

// ------------------------------------------------------------------ comandos
pub fn run(args: &[String]) -> Result<()> {
    let (sub, rest) = match args.split_first() {
        Some((s, r)) if !s.contains('=') => (s.as_str(), r),
        _ => ("status", args),
    };
    let (pos, kvs): (Vec<String>, Vec<String>) = rest.iter().cloned().partition(|a| !a.contains('=') && !a.starts_with('-'));
    let kv = Kv::parse(&kvs, &[])?;
    let data = kv.get("data").map(String::from).unwrap_or_else(hoje);
    match sub {
        "init" => {
            let p = fabrica_path();
            if p.exists() {
                println!("{} já existe", p.display());
            } else {
                std::fs::create_dir_all(p.parent().unwrap())?;
                std::fs::write(&p, FABRICA_TEMPLATE)?;
                println!("criado {}: liste as pastas dos canais em `canais:`", p.display());
            }
        }
        "dia" => dia(&data, &kv)?,
        "pagina" => {
            let f = ler_fila(&data)?;
            let out = base_dir().join(&data).join("aprovacao.html");
            std::fs::create_dir_all(out.parent().unwrap())?;
            std::fs::write(&out, pagina(&f))?;
            let n = f.itens.iter().filter(|i| i.estado == "aprovacao").count();
            println!("{} ({n} roteiros para aprovar)", out.display());
        }
        "aprovar" => aprovar(&data, &kv)?,
        "marca" => {
            let (id, est) = match pos.as_slice() {
                [a, b, ..] => (a.parse::<usize>()?, b.as_str()),
                _ => bail!("uso: vf lote marca <id> <{}|inicio> [data=]", ESTADOS.join("|")),
            };
            marca(&data, id, est)?;
        }
        "proximo" => proximo(&data)?,
        "status" => status(&data)?,
        _ => bail!("uso: vf lote init | dia [canais=a,b n= data=] | pagina | aprovar ok=1-3 refaz=4 nota4=\"...\" | proximo | marca <id> <estado|inicio> | status"),
    }
    Ok(())
}

const FABRICA_TEMPLATE: &str = r#"# Fábrica: canais em produção diária e limites da máquina (vf lote).
# Cada canal precisa de entrevista + kit feitos (canal.yaml > etapas). Vídeos/dia de cada um: canal.yaml > cadencia.por_dia.
canais:
  # - ~/Projects/canais/meu-canal
limites:
  roteiros: 8          # roteiros escritos em paralelo (um sub-agente cada)
  producoes: 3         # vídeos na esteira ao mesmo tempo
  renders: 2           # renders simultâneos (cartoon-3d é o gargalo)
  flow_prompts_dia: 20 # cota global do Google Flow
  horas_render: 12     # horas de máquina por dia para render (previsão)
"#;

fn dia(data: &str, kv: &Kv) -> Result<()> {
    let fab = fabrica()?;
    let filtro: Vec<String> = kv.get("canais").map(|s| s.split(',').map(|x| x.trim().to_string()).collect()).unwrap_or_default();
    let mut fila = ler_fila(data).unwrap_or(Fila { data: data.to_string(), itens: vec![] });
    let root = perfis::root().canonicalize().unwrap_or_else(|_| perfis::root());
    let novo = root.join("scripts/novo.sh");
    let mut erros = Vec::new();
    for c in &fab.canais {
        let dir = expand(c);
        let nome = dir.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
        if !filtro.is_empty() && !filtro.contains(&nome) {
            continue;
        }
        let ch = match canal(&dir) {
            Ok(ch) => ch,
            Err(e) => {
                erros.push(format!("{e:#}"));
                continue;
            }
        };
        let ja = fila.itens.iter().filter(|i| i.canal == ch.nome).count();
        let n = kv.get("n").and_then(|x| x.parse().ok()).unwrap_or(ch.por_dia).saturating_sub(ja);
        let pauta_p = ch.dir.join("pauta.md");
        let mut pauta = std::fs::read_to_string(&pauta_p).unwrap_or_default();
        let lista = ideias(&pauta);
        if lista.len() < n {
            erros.push(format!("canal {}: pauta com {} ideias prontas (nota >= 7), precisa de {n}: complete a pauta (skill canal, `pauta`)", ch.nome, lista.len()));
        }
        for idea in lista.into_iter().take(n) {
            let s = slug(if idea.titulo.is_empty() { &idea.ideia } else { &idea.titulo });
            let proj = ch.dir.join("videos").join(format!("{data}-{s}"));
            if !proj.join("factory.yaml").exists() {
                let st = Command::new(&novo)
                    .arg(&proj)
                    .args(["--formato", &ch.formatos, "--perfil", &ch.perfil, "--canal"])
                    .arg(&ch.dir)
                    .args(["--duracao", &format!("{}", ch.duracao as i64)])
                    .stdout(std::process::Stdio::null())
                    .status()
                    .context("rodar scripts/novo.sh")?;
                if !st.success() {
                    erros.push(format!("{}: novo.sh falhou para '{}'", ch.nome, idea.ideia));
                    continue;
                }
                // tema e briefing: o projeto nasce com o tema da pauta e o perfil do canal
                std::fs::write(proj.join("roteiro/TEMA.md"), format!("# {}\n\n{}\n\nNota na pauta: {:.1}\n", idea.titulo, idea.ideia, idea.nota)).ok();
                set_factory_etapa(&proj, "briefing", "feito")?;
            }
            pauta = marca_pauta(&pauta, idea.linha, &format!("lote {data}"));
            let id = fila.itens.iter().map(|i| i.id).max().unwrap_or(0) + 1;
            fila.itens.push(Item {
                id,
                canal: ch.nome.clone(),
                canal_dir: ch.dir.display().to_string(),
                projeto: proj.display().to_string(),
                titulo: idea.titulo.clone(),
                ideia: idea.ideia.clone(),
                nota: idea.nota,
                perfil: ch.perfil.clone(),
                duracao: ch.duracao,
                estado: "roteiro".into(),
                ativo: false,
                refeito: 0,
                comentario: String::new(),
                t: [("roteiro".to_string(), tempo::now())].into(),
            });
        }
        std::fs::write(&pauta_p, &pauta)?;
    }
    gravar_fila(&fila)?;
    println!("lote {data}: {} vídeos na fila ({})", fila.itens.len(), fila_path(data).display());
    for i in &fila.itens {
        println!("  #{:<3} {:14} {:11} {}", i.id, i.canal, i.perfil, if i.titulo.is_empty() { &i.ideia } else { &i.titulo });
    }
    for e in &erros {
        eprintln!("aviso: {e}");
    }
    println!("próximo: roteiros em paralelo (vf lote proximo), depois vf lote pagina");
    Ok(())
}

fn ler(p: &Path) -> String {
    std::fs::read_to_string(p).unwrap_or_default()
}

fn esc(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;")
}

/// perfil cortes: os momentos mantidos de cada live do projeto (lives/*/momentos-conferidos.json) em HTML
fn momentos_html(projeto: &Path) -> (String, usize) {
    let mut html = String::new();
    let mut n = 0;
    let mut dirs: Vec<PathBuf> = std::fs::read_dir(projeto.join("lives")).into_iter().flatten().flatten().map(|e| e.path()).filter(|p| p.join("momentos-conferidos.json").exists()).collect();
    dirs.sort();
    for d in dirs {
        let v: serde_json::Value = std::fs::read(d.join("momentos-conferidos.json")).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
        let titulo_live = std::fs::read(d.join("info.json")).ok().and_then(|b| serde_json::from_slice::<serde_json::Value>(&b).ok()).and_then(|i| Some(format!("{} · {}", i["canal"].as_str()?, i["titulo"].as_str()?))).unwrap_or_default();
        html += &format!("<p class=\"meta\">{}</p>", esc(&titulo_live));
        for m in v["momentos"].as_array().into_iter().flatten().filter(|m| m["manter"].as_bool() == Some(true)) {
            n += 1;
            let avisos: Vec<String> = m["avisos"].as_array().into_iter().flatten().filter_map(|a| a.as_str().map(esc)).collect();
            html += &format!(
                "<div class=\"mom\"><b>{}</b> <span class=\"meta\">{}–{} · {:.0} s · nota {} · {}</span><p>{}</p><p class=\"meta\">motivo: {}{}</p></div>",
                esc(m["titulo"].as_str().unwrap_or("")),
                esc(m["inicio"].as_str().unwrap_or("")),
                esc(m["fim"].as_str().unwrap_or("")),
                m["duracao"].as_f64().unwrap_or(0.0),
                m["nota"].as_f64().unwrap_or(0.0),
                esc(m["tipo"].as_str().unwrap_or("")),
                esc(m["texto"].as_str().unwrap_or("")),
                esc(m["motivo"].as_str().unwrap_or("")),
                if avisos.is_empty() { String::new() } else { format!(" · <b>AVISOS:</b> {}", avisos.join("; ")) }
            );
        }
    }
    (html, n)
}

fn pagina(f: &Fila) -> String {
    let mut cards = String::new();
    for i in f.itens.iter().filter(|i| i.estado == "aprovacao" && i.perfil == "cortes") {
        let (mom, n) = momentos_html(Path::new(&i.projeto));
        cards += &format!(
            r#"<article data-id="{id}"><header><span class="id">#{id}</span> <b>{tit}</b> <span class="meta">{canal} · cortes · {n} momentos mantidos{ref}</span></header>
{mom}
<div class="dec"><label><input type="radio" name="d{id}" value="ok" checked> aprovar</label> <label><input type="radio" name="d{id}" value="refaz"> refazer</label>
<input class="com" placeholder="comentário para refazer (ex.: troca o 2 pelo momento de 1:12:00)" data-id="{id}"></div></article>
"#,
            id = i.id,
            tit = esc(if i.titulo.is_empty() { &i.ideia } else { &i.titulo }),
            canal = esc(&i.canal),
            r#ref = if i.refeito > 0 { " · refeito" } else { "" },
            mom = if mom.is_empty() { "<p>Sem momentos-conferidos.json ainda.</p>".to_string() } else { mom },
        );
    }
    for i in f.itens.iter().filter(|i| i.estado == "aprovacao" && i.perfil != "cortes") {
        let p = Path::new(&i.projeto);
        let roteiro = ler(&p.join("roteiro/roteiro.txt"));
        let script = ler(&p.join("SCRIPT.md"));
        let promessa = script.lines().find(|l| l.to_lowercase().contains("promessa")).unwrap_or("").trim_start_matches(['#', '-', '*', ' ']).to_string();
        let beats: usize = std::fs::read(p.join("roteiro/beats.json"))
            .ok()
            .and_then(|b| serde_json::from_slice::<serde_json::Value>(&b).ok())
            .map(|v| v.as_array().or(v["beats"].as_array()).map(|a| a.len()).unwrap_or(0))
            .unwrap_or(0);
        let palavras = roteiro.split_whitespace().count();
        let gancho = roteiro.lines().find(|l| !l.trim().is_empty()).unwrap_or("");
        cards += &format!(
            r#"<article data-id="{id}"><header><span class="id">#{id}</span> <b>{tit}</b> <span class="meta">{canal} · {perfil} · nota {nota:.1} · {pal} palavras · {beats} beats{ref}</span></header>
<p class="gancho">{gancho}</p><p class="prom">{prom}</p>
<details><summary>roteiro completo</summary><pre>{rot}</pre></details>
<div class="dec"><label><input type="radio" name="d{id}" value="ok" checked> aprovar</label> <label><input type="radio" name="d{id}" value="refaz"> refazer</label>
<input class="com" placeholder="comentário para refazer" data-id="{id}"></div></article>
"#,
            id = i.id,
            tit = esc(if i.titulo.is_empty() { &i.ideia } else { &i.titulo }),
            canal = esc(&i.canal),
            perfil = esc(&i.perfil),
            nota = i.nota,
            pal = palavras,
            beats = beats,
            r#ref = if i.refeito > 0 { " · refeito" } else { "" },
            gancho = esc(gancho),
            prom = esc(&promessa),
            rot = esc(&roteiro)
        );
    }
    if cards.is_empty() {
        cards = "<p>Nenhum roteiro aguardando aprovação.</p>".into();
    }
    format!(
        r#"<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Aprovação de roteiros · {data}</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{{font:15px/1.5 system-ui,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem;color:#1d1d1f;background:#fafafa}}
article{{background:#fff;border:1px solid #ddd;border-radius:10px;padding:1rem 1.2rem;margin:1rem 0}}.id{{color:#888}}.meta{{color:#666;font-size:13px}}
.gancho{{font-size:17px;font-weight:600;margin:.6rem 0 .2rem}}.prom{{color:#444;margin:0 0 .4rem}}pre{{white-space:pre-wrap;background:#f4f4f4;padding:.8rem;border-radius:6px}}
.mom{{border-left:3px solid #FFD60A;padding:.2rem .8rem;margin:.6rem 0}}.dec{{display:flex;gap:1rem;align-items:center;flex-wrap:wrap}}.com{{flex:1;min-width:220px;padding:.4rem}}
#cmd{{width:100%;font:13px ui-monospace,monospace;padding:.6rem;margin-top:.5rem}}button{{font-size:15px;padding:.5rem 1rem;border-radius:8px;border:0;background:#1d1d1f;color:#fff;cursor:pointer}}</style></head>
<body><h1>Roteiros do dia · {data}</h1><p>Marque aprovar/refazer em cada um e gere o comando (ou responda em texto: <code>ok 1-7, 9; refaz 8: comentário</code>).</p>
{cards}
<button onclick="gerar()">Gerar comando</button><textarea id="cmd" rows="3" readonly></textarea>
<script>function gerar(){{const ok=[],rf=[],notas=[];document.querySelectorAll('article').forEach(a=>{{const id=a.dataset.id;const v=a.querySelector('input[type=radio]:checked').value;
if(v==='ok')ok.push(id);else{{rf.push(id);const c=a.querySelector('.com').value.replace(/"/g,"'");if(c)notas.push(`nota${{id}}="${{c}}"`);}}}});
const t=`vf lote aprovar data={data}`+(ok.length?` ok=${{ok.join(',')}}`:'')+(rf.length?` refaz=${{rf.join(',')}}`:'')+(notas.length?' '+notas.join(' '):'');
const el=document.getElementById('cmd');el.value=t;el.select();navigator.clipboard&&navigator.clipboard.writeText(t);}}</script></body></html>"#,
        data = f.data,
        cards = cards
    )
}

fn aprovar(data: &str, kv: &Kv) -> Result<()> {
    let mut f = ler_fila(data)?;
    let ok = kv.get("ok").map(ids).transpose()?.unwrap_or_default();
    let rf = kv.get("refaz").map(ids).transpose()?.unwrap_or_default();
    let now = tempo::now();
    for it in f.itens.iter_mut() {
        if ok.contains(&it.id) {
            if it.estado != "aprovacao" {
                eprintln!("aviso: #{} está em {}, não em aprovacao", it.id, it.estado);
                continue;
            }
            it.estado = "producao".into();
            it.ativo = false;
            it.t.insert("producao".into(), now);
            set_factory_etapa(Path::new(&it.projeto), "aprovacao_roteiro", "feito")?;
            println!("#{} aprovado -> produção", it.id);
        } else if rf.contains(&it.id) {
            let nota = kv.get(&format!("nota{}", it.id)).unwrap_or("").to_string();
            it.refeito += 1;
            it.comentario = nota.clone();
            it.ativo = false;
            if it.refeito > 1 {
                it.estado = "descartado".into();
                println!("#{} reprovado de novo -> descartado (volte a ideia para a pauta se quiser)", it.id);
            } else {
                it.estado = "roteiro".into();
                it.t.insert("roteiro".into(), now);
                set_factory_etapa(Path::new(&it.projeto), "roteiro", "em_andamento")?;
                std::fs::write(Path::new(&it.projeto).join("roteiro/REFAZER.md"), format!("# Refazer o roteiro\n\n{nota}\n")).ok();
                println!("#{} volta ao roteiro: {nota}", it.id);
            }
        }
    }
    gravar_fila(&f)
}

fn marca(data: &str, id: usize, est: &str) -> Result<()> {
    let mut f = ler_fila(data)?;
    let now = tempo::now();
    let it = f.itens.iter_mut().find(|i| i.id == id).with_context(|| format!("#{id} não está na fila de {data}"))?;
    if est == "inicio" {
        it.ativo = true;
        it.t.insert(format!("inicio_{}", it.estado), now);
        println!("#{id} {}: começou", it.estado);
    } else {
        if !ESTADOS.contains(&est) {
            bail!("estado desconhecido: {est} ({})", ESTADOS.join(", "));
        }
        // render terminado: mede segundos de render por segundo de vídeo para a previsão do perfil
        if it.estado == "render" && est != "render" {
            if let Some(t0) = it.t.get("inicio_render").or(it.t.get("render")).filter(|t0| now - **t0 >= 5) {
                let r = (now - t0) as f64 / it.duracao.max(1.0);
                let mut m = medidas();
                let v = m.entry(it.perfil.clone()).or_default();
                v.push((r * 100.0).round() / 100.0);
                if v.len() > 30 {
                    v.remove(0);
                }
                let n = v.len();
                std::fs::create_dir_all(base_dir())?;
                write_json(&medidas_path(), &m)?;
                println!("render de #{id}: {:.2} s por s de vídeo ({n} medidas de {})", r, it.perfil);
            }
        }
        it.estado = est.into();
        it.ativo = false;
        it.t.insert(est.into(), now);
        println!("#{id} -> {est}");
    }
    gravar_fila(&f)
}

pub struct Acao {
    pub id: usize,
    pub acao: String,
}

/// próximos passos respeitando os limites
pub fn proximas(f: &Fila, lim: &Limites) -> (Vec<Acao>, Vec<String>) {
    let mut acoes = Vec::new();
    let mut esperas = Vec::new();
    let cap = |e: &str| match e {
        "roteiro" => lim.roteiros,
        "producao" => lim.producoes,
        "render" => lim.renders,
        _ => usize::MAX,
    };
    for e in ["roteiro", "producao", "render", "qa"] {
        let ativos = f.itens.iter().filter(|i| i.estado == e && i.ativo).count();
        let livres = cap(e).saturating_sub(ativos);
        let parados: Vec<&Item> = f.itens.iter().filter(|i| i.estado == e && !i.ativo).collect();
        for (k, it) in parados.iter().enumerate() {
            let p = &it.projeto;
            let cortes = it.perfil == "cortes";
            let acao = match e {
                "roteiro" if cortes => format!("skill cortes (vf cortes ouvir a live de roteiro/TEMA.md, escolher, vf cortes conferir sem avisos) em {p}; ao terminar: vf lote marca {} aprovacao", it.id),
                "producao" if cortes => format!("skill cortes (vf cortes cortar nas lives de {p}/lives); ao terminar: vf lote marca {} qa", it.id),
                "qa" if cortes => format!("skill cortes (vf qa -f corte em cada corte, folha -conferir.jpg olhada) em {p}; ao terminar: vf lote marca {} entregue", it.id),
                "roteiro" => format!("roteiro (sub-agente, skill roteiro{}) em {p}; ao terminar: vf lote marca {} aprovacao", if it.refeito > 0 { ", ler roteiro/REFAZER.md" } else { "" }, it.id),
                "producao" => format!("esteira (voz, cartões, elenco, cenas, luz, FX, som) em {p}; ao chegar no render: vf lote marca {} render", it.id),
                "render" => format!("render + vf export em {p}; ao terminar: vf lote marca {} qa", it.id),
                _ => format!("QA estrito + QA visual + rascunho/agenda em {p}; ao terminar: vf lote marca {} entregue", it.id),
            };
            if k < livres {
                acoes.push(Acao { id: it.id, acao: format!("vf lote marca {} inicio && {acao}", it.id) });
            } else {
                esperas.push(format!("#{} esperando vaga em {e} (limite {})", it.id, cap(e)));
            }
        }
    }
    let ap = f.itens.iter().filter(|i| i.estado == "aprovacao").count();
    if ap > 0 {
        esperas.push(format!("{ap} roteiro(s) aguardando aprovação: vf lote pagina"));
    }
    (acoes, esperas)
}

fn proximo(data: &str) -> Result<()> {
    let f = ler_fila(data)?;
    let lim = fabrica().map(|x| x.limites).unwrap_or_default();
    let (acoes, esperas) = proximas(&f, &lim);
    for a in &acoes {
        println!("#{:<3} {}", a.id, a.acao);
    }
    for e in &esperas {
        println!("  … {e}");
    }
    if acoes.is_empty() && esperas.is_empty() {
        println!("lote {data}: nada pendente");
    }
    Ok(())
}

fn status(data: &str) -> Result<()> {
    let f = ler_fila(data)?;
    let ps = perfis::load()?;
    let lim = fabrica().map(|x| x.limites).unwrap_or_default();
    let mut cont: BTreeMap<&str, usize> = BTreeMap::new();
    for i in &f.itens {
        *cont.entry(i.estado.as_str()).or_default() += 1;
    }
    println!("lote {data}: {} vídeos · {}", f.itens.len(), ESTADOS.iter().filter_map(|e| cont.get(e).map(|n| format!("{e} {n}"))).collect::<Vec<_>>().join(" · "));
    for i in &f.itens {
        println!("  #{:<3} {:14} {:11} {:10}{} {}", i.id, i.canal, i.perfil, i.estado, if i.ativo { "*" } else { " " }, if i.titulo.is_empty() { &i.ideia } else { &i.titulo });
    }
    // previsão: render que falta / renders paralelos, e cota do Flow
    let falta: Vec<&Item> = f.itens.iter().filter(|i| ["roteiro", "aprovacao", "producao", "render"].contains(&i.estado.as_str())).collect();
    let mut seg = 0.0;
    let mut porp: BTreeMap<String, (f64, bool)> = BTreeMap::new();
    for i in &falta {
        let (r, medido) = rsps(&i.perfil, &ps);
        porp.insert(i.perfil.clone(), (r, medido));
        seg += r * i.duracao;
    }
    let horas = seg / lim.renders.max(1) as f64 / 3600.0;
    println!(
        "previsão de render: {:.1} h com {} render(s) em paralelo (limite do dia {} h){}",
        horas,
        lim.renders,
        lim.horas_render,
        if horas > lim.horas_render { "  ← não cabe: suba renders, use perfil mais rápido ou mova vídeos para amanhã" } else { "" }
    );
    for (p, (r, m)) in &porp {
        println!("  {p}: {r:.2} s de render por s de vídeo ({})", if *m { "medido" } else { "estimativa do perfil" });
    }
    let longos: u32 = falta.iter().filter_map(|i| ps.perfis.get(&i.perfil)).map(|p| p.flow_prompts).sum();
    if longos > 0 {
        let r = flow_restante(&lim);
        println!("Flow: os vídeos que faltam pedem {longos} prompts; restam {r} hoje{}", if longos > r { "  ← o excedente fica para amanhã (aguardando_cota)" } else { "" });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const PAUTA: &str = "# Pauta\n\n| # | Ideia (premissa em 1 frase) | Mecanismo | Título | Gancho | Mec. | Visual | Univ. | Fonte | Nota | Status |\n|---|---|---|---|---|---|---|---|---|---|---|\n| 1 | Árvore na estrada | atenção | A árvore que mata | 9 | 8 | 8 | 9 | 8 | 8,4 | ideia |\n| 2 | Ruim | x | Ruim | 5 | 5 | 5 | 5 | 5 | 5 | ideia |\n| 3 | Pombo GPS | magnetismo | O pombo que sabe | 9 | 9 | 9 | 9 | 9 | 9 | ideia |\n| 4 | Feita | x | Feita | 9 | 9 | 9 | 9 | 9 | 9 | publicado |\n";

    #[test]
    fn pauta_ordena_e_filtra() {
        let v = ideias(PAUTA);
        assert_eq!(v.iter().map(|i| i.ideia.as_str()).collect::<Vec<_>>(), vec!["Pombo GPS", "Árvore na estrada"]);
        assert_eq!(v[1].nota, 8.4);
        assert_eq!(v[0].titulo, "O pombo que sabe");
        let m = marca_pauta(PAUTA, v[0].linha, "lote 2026-11-18");
        assert!(m.contains("| 9 | lote 2026-11-18 |"));
        assert_eq!(ideias(&m).len(), 1);
    }

    #[test]
    fn slug_e_ids() {
        assert_eq!(slug("A árvore que MATA!"), "a-arvore-que-mata");
        assert_eq!(ids("1-3,7").unwrap(), vec![1, 2, 3, 7]);
    }

    fn item(id: usize, e: &str, ativo: bool) -> Item {
        Item { id, canal: "c".into(), canal_dir: String::new(), projeto: format!("/p{id}"), titulo: String::new(), ideia: "x".into(), nota: 8.0, perfil: "cartoon-3d".into(), duracao: 60.0, estado: e.into(), ativo, refeito: 0, comentario: String::new(), t: Default::default() }
    }

    #[test]
    fn limites_respeitados() {
        let f = Fila { data: "d".into(), itens: vec![item(1, "render", true), item(2, "render", false), item(3, "render", false), item(4, "roteiro", false), item(5, "aprovacao", false)] };
        let lim = Limites { renders: 2, ..Default::default() };
        let (a, e) = proximas(&f, &lim);
        let ids: Vec<usize> = a.iter().map(|x| x.id).collect();
        assert_eq!(ids, vec![4, 2], "1 render ativo + 1 vaga; roteiro livre");
        assert!(e.iter().any(|x| x.starts_with("#3 esperando")));
        assert!(e.iter().any(|x| x.contains("aguardando aprovação")));
    }

    #[test]
    fn pagina_de_cortes_mostra_momentos_mantidos() {
        let d = std::env::temp_dir().join(format!("vf-lote-cortes-{}", std::process::id()));
        let l = d.join("lives/abc");
        std::fs::create_dir_all(&l).unwrap();
        std::fs::write(l.join("info.json"), r#"{"canal":"Fulano","titulo":"Live GTA"}"#).unwrap();
        std::fs::write(l.join("momentos-conferidos.json"), r#"{"momentos":[
          {"n":1,"manter":true,"titulo":"Fulano vê o mapa","inicio":"1:00:00","fim":"1:00:30","duracao":30,"nota":87,"tipo":"primeira reação","texto":"olha isso <b>","motivo":"espanto","avisos":[]},
          {"n":2,"manter":false,"titulo":"fora","texto":"x","avisos":[]}]}"#).unwrap();
        let mut it = item(1, "aprovacao", false);
        it.perfil = "cortes".into();
        it.projeto = d.display().to_string();
        let h = pagina(&Fila { data: "d".into(), itens: vec![it, item(2, "aprovacao", false)] });
        assert!(h.contains("Fulano vê o mapa") && h.contains("1 momentos mantidos") && !h.contains(">fora<"));
        assert!(h.contains("olha isso &lt;b&gt;"), "fala escapada");
        assert_eq!(h.matches("<article").count(), 2, "cortes + roteiro normal na mesma página");
        let _ = std::fs::remove_dir_all(&d);
    }

    #[test]
    fn factory_etapa() {
        let d = std::env::temp_dir().join(format!("vf-lote-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        std::fs::write(d.join("factory.yaml"), "etapas:\n  briefing: pendente   # x\n  roteiro: pendente\n").unwrap();
        set_factory_etapa(&d, "briefing", "feito").unwrap();
        let t = std::fs::read_to_string(d.join("factory.yaml")).unwrap();
        assert!(t.contains("  briefing: feito  # x") && t.contains("  roteiro: pendente"));
        let _ = std::fs::remove_dir_all(&d);
    }
}
