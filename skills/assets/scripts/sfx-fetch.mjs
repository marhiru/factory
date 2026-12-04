// SFX reais com licença registrada. Ideia do fetch_assets.py do reelmimic (MIT), reescrita em Bun para a nossa fábrica.
//   bun sfx-fetch.mjs search --q "door slam" [--n 8] [--max-dur 6]        busca fontes que permitem uso comercial e modificação
//   bun sfx-fetch.mjs get --projeto <dir> --url <arquivo> --nome porta.mp3 --fonte openverse --licenca "CC BY 4.0" --autor "x" [--atribuicao "texto completo"] --pagina <url>
//   bun sfx-fetch.mjs --selftest
// Fontes: openverse (sem chave; CC0 e CC BY), freesound (env FREESOUND_KEY; CC0 e CC BY). Só CC0 e CC BY entram: CC BY-SA e NC ficam de fora.
// Todo arquivo baixado vai para <projeto>/audio/sfx/ e ganha uma linha em <projeto>/audio/SFX-LICENCAS.md; os que exigem atribuição (CC BY)
// também vão para <projeto>/audio/atribuicoes.txt, para colar na descrição do vídeo.
import fs from "node:fs";
import path from "node:path";

const UA = { "User-Agent": "video-factory-sfx/0.1 (busca de efeitos sonoros)" };
export const PERMITIDAS = [/^CC0$/i, /^CC BY( \d+(\.\d+)?)?$/i];
export const licencaOk = (l) => PERMITIDAS.some((r) => r.test(String(l).trim()));
export const exigeAtribuicao = (l) => /^CC BY/i.test(String(l).trim());

const getJson = async (url) => { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`HTTP ${r.status} em ${new URL(url).host}`); return r.json(); };

export const openverse = async (q, n) => {
  const d = await getJson(`https://api.openverse.org/v1/audio/?q=${encodeURIComponent(q)}&license=cc0,by&license_type=commercial,modification&page_size=${n}`);
  return (d.results || []).map((r) => ({
    fonte: `openverse/${r.source || ""}`, titulo: r.title, url: r.url, pagina: r.foreign_landing_url,
    licenca: r.license === "cc0" ? "CC0" : `CC BY ${r.license_version || ""}`.trim(), autor: r.creator || "", atribuicao: r.attribution || "", duracao_s: r.duration ? r.duration / 1000 : null,
  }));
};
export const freesound = async (q, n) => {
  const key = process.env.FREESOUND_KEY; if (!key) return [];
  const f = encodeURIComponent('license:("Creative Commons 0" OR "Attribution")');
  const d = await getJson(`https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(q)}&filter=${f}&fields=name,url,license,username,previews,duration&page_size=${n}&token=${key}`);
  return (d.results || []).map((r) => ({ fonte: "freesound", titulo: r.name, url: r.previews["preview-hq-mp3"], pagina: r.url, licenca: /zero/.test(r.license) ? "CC0" : "CC BY", autor: r.username, atribuicao: "", duracao_s: r.duration }));
};

export const buscar = async (q, n = 8, maxDur = null) => {
  const todos = [...(await openverse(q, n)), ...(await freesound(q, n))].filter((x) => licencaOk(x.licenca) && x.url);
  return todos.filter((x) => !maxDur || x.duracao_s == null || x.duracao_s <= maxDur).slice(0, n * 2);
};

const esc = (s) => String(s ?? "").replace(/\|/g, "/").replace(/\n/g, " ");
export const registrar = (projeto, { nome, fonte, pagina, url, licenca, autor, atribuicao }) => {
  const dir = path.join(projeto, "audio"), led = path.join(dir, "SFX-LICENCAS.md");
  if (!fs.existsSync(led)) fs.writeFileSync(led, "| arquivo | fonte | página original | licença | autor |\n|---|---|---|---|---|\n");
  fs.appendFileSync(led, `| ${esc(nome)} | ${esc(fonte)} | ${esc(pagina || url)} | ${esc(licenca)} | ${esc(autor)} |\n`);
  if (exigeAtribuicao(licenca)) fs.appendFileSync(path.join(dir, "atribuicoes.txt"), `${nome}: ${atribuicao || `${autor || "autor não informado"} (${licenca}) ${pagina || url}`}\n`);
};

export const baixar = async (projeto, a) => {
  if (!a.licenca || !licencaOk(a.licenca)) throw new Error(`licença "${a.licenca}" não permitida (só CC0 e CC BY). Nada foi baixado.`);
  if (!/^[\w.-]+$/.test(a.nome)) throw new Error("--nome deve ser só letras, números, ponto, hífen e sublinhado");
  const dir = path.join(projeto, "audio", "sfx"); fs.mkdirSync(dir, { recursive: true });
  const r = await fetch(a.url, { headers: UA }); if (!r.ok) throw new Error(`download: HTTP ${r.status}`);
  const dst = path.join(dir, a.nome); fs.writeFileSync(dst, Buffer.from(await r.arrayBuffer()));
  registrar(projeto, a);
  return { arquivo: path.relative(projeto, dst), bytes: fs.statSync(dst).size };
};

const arg = (k, def) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : def; };

if (process.argv[2] === "--selftest") {
  const tmp = fs.mkdtempSync("/tmp/sfx-"); let fails = 0; const ok = (c, m) => { console.log(`${c ? "ok  " : "FALHA"} ${m}`); if (!c) fails++; };
  ok(licencaOk("CC0") && licencaOk("CC BY 4.0") && licencaOk("CC BY"), "CC0 e CC BY permitidas");
  ok(!licencaOk("CC BY-SA 4.0") && !licencaOk("CC BY-NC 4.0") && !licencaOk("Pixabay Content License"), "BY-SA, NC e outras ficam de fora");
  const real = globalThis.fetch;
  globalThis.fetch = async (u) => ({ ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode("RIFF-fake").buffer, json: async () => ({}) });
  const r = await baixar(tmp, { url: "https://x/y.mp3", nome: "porta.mp3", fonte: "openverse/x", licenca: "CC BY 4.0", autor: "Fulano | Silva", pagina: "https://x/p" });
  ok(r.bytes === 9 && fs.existsSync(path.join(tmp, "audio/sfx/porta.mp3")), "baixa para audio/sfx/");
  ok(/porta\.mp3 \| openverse\/x/.test(fs.readFileSync(path.join(tmp, "audio/SFX-LICENCAS.md"), "utf8")), "registra no SFX-LICENCAS.md");
  ok(/Fulano \/ Silva/.test(fs.readFileSync(path.join(tmp, "audio/SFX-LICENCAS.md"), "utf8")), "barra vertical do autor não quebra a tabela");
  ok(/porta\.mp3: .*CC BY 4\.0/.test(fs.readFileSync(path.join(tmp, "audio/atribuicoes.txt"), "utf8")), "CC BY gera atribuição");
  await baixar(tmp, { url: "https://x/z.wav", nome: "pop.wav", fonte: "openverse/x", licenca: "CC0", autor: "a" });
  ok(!/pop\.wav/.test(fs.readFileSync(path.join(tmp, "audio/atribuicoes.txt"), "utf8")), "CC0 não gera atribuição");
  let rec = false; try { await baixar(tmp, { url: "https://x/w.mp3", nome: "w.mp3", fonte: "x", licenca: "CC BY-NC 4.0" }); } catch { rec = true; }
  ok(rec && !fs.existsSync(path.join(tmp, "audio/sfx/w.mp3")), "licença não permitida recusa e não baixa");
  let rec2 = false; try { await baixar(tmp, { url: "https://x/w.mp3", nome: "../fora.mp3", fonte: "x", licenca: "CC0" }); } catch { rec2 = true; }
  ok(rec2, "nome com caminho (..) recusado");
  globalThis.fetch = real; fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? `${fails} falha(s)` : "sfx-fetch.selftest ok"); process.exit(fails ? 1 : 0);
} else if (process.argv[2] === "search") {
  try { console.log(JSON.stringify(await buscar(arg("q"), +arg("n", 8), arg("max-dur") ? +arg("max-dur") : null), null, 1)); } catch (e) { console.error(`busca falhou: ${e.message}`); process.exit(1); }
} else if (process.argv[2] === "get") {
  try { console.log(JSON.stringify(await baixar(arg("projeto"), { url: arg("url"), nome: arg("nome"), fonte: arg("fonte"), licenca: arg("licenca"), autor: arg("autor"), atribuicao: arg("atribuicao"), pagina: arg("pagina") }))); } catch (e) { console.error(`get falhou: ${e.message}`); process.exit(1); }
} else if (import.meta.main) { console.error("uso: sfx-fetch.mjs search --q <termo> [--n 8] [--max-dur 6] | get --projeto <dir> --url <u> --nome <arq> --fonte <f> --licenca <l> [--autor a] [--pagina p] | --selftest"); process.exit(2); }
