//! Perfis da fábrica (`perfis.yaml`): o que cada tipo de vídeo usa e o que cada etapa LÊ e TRAVA.
//!
//! `vf perfil`                              lista os perfis
//! `vf perfil leitura etapa=animacao`       leituras obrigatórias da etapa (projeto atual)
//! `vf perfil travas [etapa=edicao]`        travas do projeto atual
//! `vf perfil set <perfil|apelido> [dir=]`  grava/troca o bloco do perfil no factory.yaml
//! `vf perfil resolve "<pedido>"`           perfil para um pedido em linguagem natural
use crate::kv::Kv;
use anyhow::{bail, Context, Result};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

const DEFAULT: &str = include_str!("../../../perfis.yaml");
pub const ETAPAS: &[&str] = &["canal", "roteiro", "assets", "animacao", "edicao", "analise"];
const INI: &str = "# >>> perfil (gerado por `vf perfil set`; troque o perfil com ele, não à mão)";
const FIM: &str = "# <<< perfil";

#[derive(Deserialize, Serialize, Clone, Debug, Default)]
#[serde(default)]
pub struct Perfil {
    pub descricao: String,
    pub tipos: Vec<String>,
    pub motor: String,
    pub renderer: String,
    pub estilo: String,
    pub roteiro: String,
    pub precisa: Vec<String>,
    pub render_s_por_s: f64,
    pub flow_prompts: u32,
    pub leitura: BTreeMap<String, Vec<String>>,
    pub travas: BTreeMap<String, Vec<String>>,
    /// etapas em que a leitura `comum` não entra (ex.: cortes não tem roteiro escrito)
    pub sem_comum: Vec<String>,
}

#[derive(Deserialize, Clone, Debug)]
pub struct Perfis {
    pub padrao: BTreeMap<String, String>,
    pub apelidos: BTreeMap<String, Vec<String>>,
    #[serde(default)]
    pub comum: BTreeMap<String, Vec<String>>,
    pub perfis: BTreeMap<String, Perfil>,
}

/// O que um canal ou vídeo muda no perfil-base (`custom:` no canal.yaml/factory.yaml).
#[derive(Deserialize, Serialize, Clone, Debug, Default)]
#[serde(default)]
pub struct Custom {
    pub motor: Option<String>,
    pub estilo: Option<String>,
    pub roteiro: Option<String>,
    /// assunto do vídeo/canal: `skills/canal/temas/<tema>.md` entra na leitura de canal, roteiro e assets
    pub tema: Option<String>,
    /// leituras a mais por etapa (somadas às do perfil)
    pub leitura: BTreeMap<String, Vec<String>>,
    /// travas a mais por etapa
    pub travas: BTreeMap<String, Vec<String>>,
}

pub fn load() -> Result<Perfis> {
    // VF_PERFIS > perfis.yaml da fábrica em disco (editável sem recompilar) > cópia embutida no binário
    let disco = root().join("perfis.yaml");
    let text = match std::env::var("VF_PERFIS") {
        Ok(p) => std::fs::read_to_string(&p).with_context(|| format!("ler {p}"))?,
        Err(_) => std::fs::read_to_string(&disco).unwrap_or_else(|_| DEFAULT.to_string()),
    };
    Ok(serde_yaml::from_str(&text)?)
}

fn norm(s: &str) -> String {
    s.to_lowercase()
        .chars()
        .map(|c| match c {
            'á' | 'à' | 'â' | 'ã' => 'a',
            'é' | 'ê' => 'e',
            'í' => 'i',
            'ó' | 'ô' | 'õ' => 'o',
            'ú' => 'u',
            'ç' => 'c',
            _ => c,
        })
        .collect()
}

/// temas disponíveis (`skills/canal/temas/*.md`; os que começam com `_` são modelos)
pub fn temas(root: &Path) -> Vec<String> {
    let mut v: Vec<String> = std::fs::read_dir(root.join("skills/canal/temas"))
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|e| e.file_name().to_str().and_then(|n| n.strip_suffix(".md")).map(String::from))
        .filter(|n| !n.starts_with('_'))
        .collect();
    v.sort();
    v
}

impl Perfis {
    /// nome exato, apelido exato, ou o apelido mais longo contido no pedido
    pub fn resolve(&self, pedido: &str) -> Option<String> {
        let p = norm(pedido.trim());
        if self.perfis.contains_key(&p) {
            return Some(p);
        }
        let mut best: Option<(usize, &String)> = None;
        for (nome, als) in &self.apelidos {
            for a in als {
                let a = norm(a);
                let hit = p == a || p.split(|c: char| !c.is_alphanumeric() && c != '-').any(|w| w == a) || (a.contains(' ') && p.contains(&a));
                if hit && best.map_or(true, |(l, _)| a.len() > l) {
                    best = Some((a.len(), nome));
                }
            }
        }
        best.map(|(_, n)| n.clone())
    }
    pub fn get(&self, nome: &str) -> Result<(String, Perfil)> {
        let n = self.resolve(nome).with_context(|| format!("perfil '{nome}' desconhecido; use um de {:?}", self.perfis.keys().collect::<Vec<_>>()))?;
        Ok((n.clone(), self.perfis[&n].clone()))
    }
    pub fn padrao_para(&self, long: bool) -> String {
        self.padrao.get(if long { "long" } else { "short" }).cloned().unwrap_or_else(|| "cartoon-3d".into())
    }
    /// perfil-base + comum + custom, com caminhos absolutos
    pub fn efetivo(&self, nome: &str, custom: &Custom, root: &Path) -> Result<(String, Perfil)> {
        let (n, mut p) = self.get(nome)?;
        for (e, v) in self.comum.iter().filter(|(e, _)| !p.sem_comum.contains(e)) {
            let l = p.leitura.entry(e.clone()).or_default();
            for f in v.iter().rev() {
                if !l.contains(f) {
                    l.insert(0, f.clone());
                }
            }
        }
        if let Some(t) = custom.tema.as_deref().filter(|t| !t.is_empty()) {
            let rel = format!("skills/canal/temas/{t}.md");
            if !root.join(&rel).exists() {
                bail!("tema '{t}' desconhecido: não existe {rel} (temas: {})", temas(root).join(", "));
            }
            for e in ["canal", "roteiro", "assets"] {
                let l = p.leitura.entry(e.into()).or_default();
                if !l.contains(&rel) {
                    l.push(rel.clone());
                }
            }
        }
        for (e, v) in &custom.leitura {
            let l = p.leitura.entry(e.clone()).or_default();
            l.extend(v.iter().filter(|f| !l.contains(f)).cloned().collect::<Vec<_>>());
        }
        for (e, v) in &custom.travas {
            let l = p.travas.entry(e.clone()).or_default();
            l.extend(v.iter().filter(|f| !l.contains(f)).cloned().collect::<Vec<_>>());
        }
        if let Some(m) = &custom.motor {
            p.motor = m.clone();
        }
        if let Some(s) = &custom.estilo {
            p.estilo = s.clone();
        }
        if let Some(r) = &custom.roteiro {
            p.roteiro = r.clone();
        }
        for l in p.leitura.values_mut() {
            for f in l.iter_mut() {
                if !Path::new(f.as_str()).is_absolute() {
                    *f = root.join(&*f).display().to_string();
                }
            }
        }
        Ok((n, p))
    }
}

fn q(s: &str) -> String {
    serde_json::to_string(s).unwrap()
}

/// bloco YAML do perfil que vai no factory.yaml (entre os marcadores)
pub fn bloco(nome: &str, p: &Perfil, custom: &Custom) -> String {
    let mut s = format!("{INI}\nperfil: {nome}                   # {}\n", p.descricao);
    s += &format!("estilo: {}\n", q(&p.estilo));
    s += &format!("roteiro_template: {}\n", p.roteiro);
    let c = serde_yaml::to_string(custom).unwrap_or_default();
    let vazio = custom.motor.is_none() && custom.estilo.is_none() && custom.roteiro.is_none() && custom.tema.is_none() && custom.leitura.is_empty() && custom.travas.is_empty();
    if vazio {
        s += "custom: {}                       # o que este vídeo muda no perfil (motor, estilo, roteiro, tema, leitura, travas)\n";
    } else {
        s += "custom:\n";
        for l in c.lines() {
            s += &format!("  {l}\n");
        }
    }
    s += "leitura:                         # OBRIGATÓRIA: cada etapa lê todos os seus arquivos antes de começar\n";
    for e in ETAPAS {
        if let Some(v) = p.leitura.get(*e).filter(|v| !v.is_empty()) {
            s += &format!("  {e}:\n");
            for f in v {
                s += &format!("    - {}\n", q(f));
            }
        }
    }
    s += "travas:                          # a etapa só vira `feito` com todas satisfeitas\n";
    for (e, v) in &p.travas {
        s += &format!("  {e}: [{}]\n", v.join(", "));
    }
    s + FIM + "\n"
}

/// grava (ou troca) o bloco e os campos motor/estilo no factory.yaml
pub fn gravar(factory: &Path, nome: &str, p: &Perfil, custom: &Custom) -> Result<()> {
    let txt = std::fs::read_to_string(factory).with_context(|| format!("ler {}", factory.display()))?;
    let b = bloco(nome, p, custom);
    let mut out = String::new();
    let mut dentro = false;
    let tem_bloco = txt.lines().any(|l| l.starts_with(INI));
    let mut posto = false;
    for line in txt.lines() {
        if line.starts_with(INI) {
            dentro = true;
            continue;
        }
        if dentro {
            if line.starts_with(FIM) {
                dentro = false;
                out += &b;
                posto = true;
            }
            continue;
        }
        // campos soltos que o perfil passa a dar
        if line.starts_with("estilo:") {
            continue;
        }
        if line.starts_with("renderer:") {
            let longo = txt.lines().any(|l| l.starts_with("formatos:") && l.contains("yt-long"));
            let r = if longo && matches!(p.motor.as_str(), "estatico" | "kenburns" | "ia-video") { "hyperframes" } else { p.renderer.as_str() };
            let resto = line.split_once('#').map(|(_, c)| format!("  #{c}")).unwrap_or_default();
            out += &format!("renderer: {r}{resto}\n");
            continue;
        }
        if line.starts_with("motor:") {
            let resto = line.split_once('#').map(|(_, c)| format!("  #{c}")).unwrap_or_default();
            out += &format!("motor: {}{resto}\n", p.motor);
            if !posto && !tem_bloco {
                out += &b;
                posto = true;
            }
            continue;
        }
        out += line;
        out.push('\n');
    }
    if !posto {
        out += &b;
    }
    std::fs::write(factory, out)?;
    Ok(())
}

/// lê perfil + custom do factory.yaml de um projeto
pub fn do_projeto(factory: &Path) -> Result<(String, Custom)> {
    let v: serde_yaml::Value = serde_yaml::from_str(&std::fs::read_to_string(factory).with_context(|| format!("ler {}", factory.display()))?)?;
    let nome = v.get("perfil").and_then(|x| x.as_str()).map(String::from);
    let custom: Custom = v.get("custom").cloned().map(serde_yaml::from_value).transpose()?.unwrap_or_default();
    let nome = match nome {
        Some(n) => n,
        None => {
            // projeto antigo: deduz pelo motor
            let motor = v.get("motor").and_then(|x| x.as_str()).unwrap_or("");
            let ps = load()?;
            ps.perfis.iter().find(|(_, p)| p.motor == motor).map(|(n, _)| n.clone()).context("factory.yaml sem perfil; rode `vf perfil set <perfil>`")?
        }
    };
    Ok((nome, custom))
}

/// perfil + custom de um canal (`canal.yaml > perfil, custom`)
pub fn do_canal(dir: &Path) -> Result<Option<(String, Custom)>> {
    let f = dir.join("canal.yaml");
    if !f.exists() {
        return Ok(None);
    }
    let v: serde_yaml::Value = serde_yaml::from_str(&std::fs::read_to_string(&f)?)?;
    let Some(n) = v.get("perfil").and_then(|x| x.as_str()).filter(|s| !s.is_empty()) else { return Ok(None) };
    let c: Custom = v.get("custom").cloned().map(serde_yaml::from_value).transpose()?.unwrap_or_default();
    Ok(Some((n.to_string(), c)))
}

/// `b` (vídeo) por cima de `a` (canal)
pub fn merge(mut a: Custom, b: Custom) -> Custom {
    a.motor = b.motor.or(a.motor);
    a.estilo = b.estilo.or(a.estilo);
    a.roteiro = b.roteiro.or(a.roteiro);
    a.tema = b.tema.or(a.tema);
    for (k, v) in b.leitura {
        let l = a.leitura.entry(k).or_default();
        l.extend(v.into_iter().filter(|x| !l.contains(x)).collect::<Vec<_>>());
    }
    for (k, v) in b.travas {
        let l = a.travas.entry(k).or_default();
        l.extend(v.into_iter().filter(|x| !l.contains(x)).collect::<Vec<_>>());
    }
    a
}

pub fn root() -> PathBuf {
    // binário em <root>/bin/vf; em dev, o manifesto
    if let Ok(r) = std::env::var("VF_ROOT") {
        return PathBuf::from(r);
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(r) = exe.canonicalize().ok().and_then(|e| e.parent()?.parent().map(Path::to_path_buf)) {
            if r.join("perfis.yaml").exists() {
                return r;
            }
        }
    }
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..")
}

pub fn run(args: &[String]) -> Result<()> {
    let (sub, rest) = match args.split_first() {
        Some((s, r)) if !s.contains('=') && !s.starts_with('-') => (s.as_str(), r),
        _ => ("lista", args),
    };
    let ps = load()?;
    let root = root().canonicalize().unwrap_or_else(|_| root());
    match sub {
        "lista" | "list" => {
            for (n, p) in &ps.perfis {
                let pad: Vec<_> = ps.padrao.iter().filter(|(_, v)| *v == n).map(|(k, _)| k.as_str()).collect();
                let pad = if pad.is_empty() { String::new() } else { format!("  [padrão de {}]", pad.join(", ")) };
                println!("{n:11} {:15} {:12} {}{pad}", p.motor, p.renderer, p.descricao);
            }
        }
        "temas" => {
            for t in temas(&root) {
                println!("{t}");
            }
        }
        "resolve" => {
            let pedido = rest.join(" ");
            match ps.resolve(&pedido) {
                Some(n) => println!("{n}"),
                None => bail!("nenhum perfil para '{pedido}'"),
            }
        }
        "set" => {
            let (nome, rest) = rest.split_first().context("uso: vf perfil set <perfil> [dir=<projeto>] [canal=<pasta>] [motor=<override>] [tema=<tema>]")?;
            let kv = Kv::parse(rest, &[])?;
            let dir = PathBuf::from(kv.get("dir").unwrap_or("."));
            let f = dir.join("factory.yaml");
            let antes = std::fs::read_to_string(&f).ok().and_then(|t| serde_yaml::from_str::<serde_yaml::Value>(&t).ok()).and_then(|v| v.get("motor")?.as_str().map(String::from));
            let mut custom = do_projeto(&f).map(|(_, c)| c).unwrap_or_default();
            if let Some(c) = kv.get("canal").filter(|c| !c.is_empty()) {
                if let Some((_, cc)) = do_canal(Path::new(c))? {
                    custom = merge(cc, custom);
                }
            }
            if let Some(m) = kv.get("motor") {
                custom.motor = Some(m.to_string());
            }
            if let Some(t) = kv.get("tema") {
                custom.tema = Some(t.to_string());
            }
            let (n, p) = ps.efetivo(nome, &custom, &root)?;
            gravar(&f, &n, &p, &custom)?;
            if antes.as_deref().is_some_and(|m| m != p.motor && Path::new(&dir).join("roteiro").exists() && std::fs::read_dir(dir.join("data")).map(|mut d| d.next().is_some()).unwrap_or(false)) {
                eprintln!("aviso: motor trocado de {} para {} num projeto já em andamento: os templates do motor novo não são copiados; para recomeçar limpo crie o projeto de novo com perfil={n}", antes.unwrap_or_default(), p.motor);
            }
            println!("perfil {n} gravado em {} (motor {}, {} leituras)", f.display(), p.motor, p.leitura.values().map(Vec::len).sum::<usize>());
        }
        "padrao" => {
            let t = rest.first().map(String::as_str).unwrap_or("short");
            println!("{}", ps.padrao_para(t == "long" || t == "yt-long"));
        }
        "campo" => {
            let (nome, campo) = match rest {
                [n, c, ..] => (n, c),
                _ => bail!("uso: vf perfil campo <perfil> <motor|renderer|estilo|roteiro|precisa|descricao|tipos>"),
            };
            let (_, p) = ps.get(nome)?;
            let v = match campo.as_str() {
                "motor" => p.motor,
                "renderer" => p.renderer,
                "estilo" => p.estilo,
                "roteiro" => p.roteiro,
                "descricao" => p.descricao,
                "precisa" => p.precisa.join(","),
                "tipos" => p.tipos.join(","),
                _ => bail!("campo desconhecido: {campo}"),
            };
            println!("{v}");
        }
        "canal" => {
            let dir = rest.first().context("uso: vf perfil canal <pasta do canal>")?;
            match do_canal(Path::new(dir))? {
                Some((n, _)) => println!("{n}"),
                None => bail!("{dir}/canal.yaml sem `perfil:` (rode a entrevista do canal)"),
            }
        }
        "leitura" | "travas" => {
            let kv = Kv::parse(rest, &[])?;
            let dir = PathBuf::from(kv.get("dir").unwrap_or("."));
            let f = dir.join("factory.yaml");
            let (nome, custom) = match kv.get("perfil") {
                Some(p) => (p.to_string(), Custom::default()),
                None => do_projeto(&f)?,
            };
            let (n, p) = ps.efetivo(&nome, &custom, &root)?;
            let mapa = if sub == "leitura" { &p.leitura } else { &p.travas };
            match kv.get("etapa") {
                Some(e) => {
                    for x in mapa.get(e).into_iter().flatten() {
                        if sub == "leitura" && !Path::new(x).is_file() {
                            eprintln!("aviso: leitura inexistente: {x}");
                        }
                        println!("{x}");
                    }
                }
                None => {
                    println!("# perfil {n}");
                    for (e, v) in mapa {
                        println!("{e}:");
                        for x in v {
                            println!("  {x}");
                        }
                    }
                }
            }
        }
        _ => bail!("uso: vf perfil [lista] | padrao short|long | campo <p> <campo> | canal <pasta> | resolve \"<pedido>\" | set <perfil> [dir=] | leitura [etapa=] [perfil=] | travas [etapa=]"),
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn r() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..").canonicalize().unwrap()
    }

    #[test]
    fn carrega_e_padroes() {
        let ps = load().unwrap();
        assert_eq!(ps.padrao_para(false), "cartoon-3d");
        assert_eq!(ps.padrao_para(true), "long");
        assert_eq!(ps.perfis["cartoon-3d"].motor, "remotion-three");
    }

    #[test]
    fn apelidos() {
        let ps = load().unwrap();
        assert_eq!(ps.resolve("2D").as_deref(), Some("cartoon-2d"));
        assert_eq!(ps.resolve("faz em 2d em 3d").as_deref(), Some("cartoon-3d"));
        assert_eq!(ps.resolve("um vídeo de fotos").as_deref(), Some("fotos"));
        assert_eq!(ps.resolve("Infográfico").as_deref(), Some("motion"));
        assert_eq!(ps.resolve("cartoon-2d").as_deref(), Some("cartoon-2d"));
        assert!(ps.resolve("qualquer coisa").is_none());
    }

    #[test]
    fn toda_leitura_existe() {
        let ps = load().unwrap();
        for n in ps.perfis.keys() {
            let (_, p) = ps.efetivo(n, &Custom::default(), &r()).unwrap();
            for f in p.leitura.values().flatten() {
                assert!(Path::new(f).is_file(), "{n}: {f} não existe");
            }
        }
    }

    /// O bloco `leitura:` gravado em cada proj/*/factory.yaml é o que o agente lê ao abrir o projeto:
    /// nenhum caminho dele pode apontar para arquivo inexistente (eram 20 em 26/11/2026; Plano Mestre v4, item 1.1).
    #[test]
    fn leitura_gravada_nos_projetos_existe() {
        let proj = r().join("proj");
        let Ok(rd) = std::fs::read_dir(&proj) else { return };
        let mut ruins = vec![];
        for e in rd.flatten() {
            let f = e.path().join("factory.yaml");
            let Ok(t) = std::fs::read_to_string(&f) else { continue };
            let mut dentro = false;
            for l in t.lines() {
                if l.starts_with("leitura:") { dentro = true; continue; }
                if dentro && !l.starts_with(' ') && !l.is_empty() { dentro = false; }
                if !dentro { continue; }
                if let Some(c) = l.trim().strip_prefix("- ") {
                    let c = c.trim_matches('"');
                    if !Path::new(c).is_file() { ruins.push(format!("{}: {c}", f.display())); }
                }
            }
        }
        assert!(ruins.is_empty(), "leitura inexistente em factory.yaml ({}):\n{}", ruins.len(), ruins.join("\n"));
    }

    #[test]
    fn cortes_sem_leitura_de_roteiro_escrito() {
        let ps = load().unwrap();
        let (_, p) = ps.efetivo("cortes", &Custom::default(), Path::new("/r")).unwrap();
        assert!(!p.leitura["roteiro"].iter().any(|f| f.ends_with("ganchos.md")));
        assert!(p.leitura["roteiro"].iter().any(|f| f.ends_with("como-escolher.md")));
    }

    #[test]
    fn custom_soma_e_troca() {
        let ps = load().unwrap();
        let c = Custom { estilo: Some("noir".into()), leitura: [("edicao".into(), vec!["x.md".into()])].into(), ..Default::default() };
        let (_, p) = ps.efetivo("cartoon-3d", &c, Path::new("/r")).unwrap();
        assert_eq!(p.estilo, "noir");
        assert!(p.leitura["edicao"].contains(&"/r/x.md".to_string()));
        assert!(p.leitura["edicao"].iter().any(|f| f.ends_with("qa-visual.md")));
        assert!(p.leitura["edicao"][0].ends_with("SKILL.md"), "comum vem primeiro");
    }

    #[test]
    fn grava_e_regrava_bloco() {
        let d = std::env::temp_dir().join(format!("vf-perfil-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        let f = d.join("factory.yaml");
        std::fs::write(&f, "nome: x\nmotor: cutout-2d   # comentario\nestilo: \"\"\netapas:\n  roteiro: pendente\n").unwrap();
        let ps = load().unwrap();
        let (n, p) = ps.efetivo("cartoon-3d", &Custom::default(), &r()).unwrap();
        gravar(&f, &n, &p, &Custom::default()).unwrap();
        let (n2, p2) = ps.efetivo("cartoon-2d", &Custom::default(), &r()).unwrap();
        gravar(&f, &n2, &p2, &Custom::default()).unwrap();
        let t = std::fs::read_to_string(&f).unwrap();
        assert_eq!(t.matches(INI).count(), 1, "{t}");
        let v: serde_yaml::Value = serde_yaml::from_str(&t).unwrap();
        assert_eq!(v["perfil"].as_str(), Some("cartoon-2d"));
        assert_eq!(v["motor"].as_str(), Some("cutout-2d"));
        assert_eq!(v["etapas"]["roteiro"].as_str(), Some("pendente"));
        assert!(v["leitura"]["animacao"].as_sequence().unwrap().len() >= 3);
        assert_eq!(do_projeto(&f).unwrap().0, "cartoon-2d");
        let _ = std::fs::remove_dir_all(&d);
    }
}
