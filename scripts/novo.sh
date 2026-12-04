#!/usr/bin/env bash
# Cria um projeto de vídeo da fábrica.
# uso: novo.sh <pasta> --formato yt-short[,tiktok] [--perfil cartoon-3d] [--tema <tema>] [--motor <override>] [--idioma pt] [--duracao 60]
#              [--canal ~/Projects/canais/<c>] [--plataformas yt,tiktok] [--existente] [--install]
# perfil (perfis.yaml, `vf perfil`): decide motor, roteiro, leituras obrigatórias e travas. Sem --perfil: o do canal,
# senão o padrão do tipo (short: cartoon-3d, long: estatico). --motor só troca o motor (vira `custom.motor`).
# --existente: inicializa dentro de uma pasta que já tem arquivos (o `vf init` usa); nunca sobrescreve nada.
# motores: cutout-2d (padrão: animação de personagens/props) | estatico (yt-long com tema: imagens caprichadas + zoom leve)
#          | remotion-2d | ia-video | kenburns (só fotos, a pedido) | remotion-three | mapas-3d
set -euo pipefail
ROOT="$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)"  # readlink: funciona também via link em ~/.local/bin
[ $# -ge 1 ] || { sed -n 2,5p "$0"; exit 2; }
DEST="$1"; shift
FORMATOS="yt-short"; MOTOR=""; PERFIL=""; IDIOMA="pt"; DURACAO=""; INSTALL=0; CANAL=""; TEMA=""; PLATAFORMAS=""; EXISTENTE=0
while [ $# -gt 0 ]; do
  case "$1" in
    --formato|--formatos) FORMATOS="$2"; shift 2;;
    --motor) MOTOR="$2"; shift 2;;
    --perfil) PERFIL="$2"; shift 2;;
    --idioma) IDIOMA="$2"; shift 2;;
    --duracao) DURACAO="$2"; shift 2;;
    --install) INSTALL=1; shift;;
    --existente) EXISTENTE=1; shift;;
    --plataformas) PLATAFORMAS="$2"; shift 2;;
    --tema) TEMA="$2"; shift 2;;
    --canal) CANAL="$(cd "$2" && pwd)"; shift 2;;
    *) echo "opção desconhecida: $1" >&2; exit 2;;
  esac
done
PRINCIPAL="${FORMATOS%%,*}"
case "$PRINCIPAL" in
  yt-long)  WPM=160; DUR_DEF=720;;
  yt-short) WPM=222; DUR_DEF=60;;
  tiktok)   WPM=222; DUR_DEF=35;;
  *) echo "formato inválido: $PRINCIPAL (yt-long | yt-short | tiktok)" >&2; exit 2;;
esac
# perfil -> motor (fonte: perfis.yaml via `vf perfil`)
VFBIN="$ROOT/bin/vf"; MOTOR_EXPLICITO="$MOTOR"
if [ -x "$VFBIN" ]; then
  [ -z "$PERFIL" ] && [ -n "$CANAL" ] && PERFIL="$("$VFBIN" perfil canal "$CANAL" 2>/dev/null || true)"
  [ -z "$PERFIL" ] && PERFIL="$("$VFBIN" perfil padrao "$PRINCIPAL")"
  PERFIL="$("$VFBIN" perfil resolve "$PERFIL")" || { echo "perfil inválido: $PERFIL (vf perfil)" >&2; exit 2; }
  [ -z "$MOTOR" ] && MOTOR="$("$VFBIN" perfil campo "$PERFIL" motor)"
  case ",$("$VFBIN" perfil campo "$PERFIL" precisa)," in
    *,cortes,*) "$VFBIN" cortes preparar --conferir >/dev/null 2>&1 || echo "aviso: o perfil $PERFIL precisa de: vf cortes preparar" >&2;;
  esac
  case ",$("$VFBIN" perfil campo "$PERFIL" precisa)," in
    *,bun,*) if command -v bun >/dev/null; then INSTALL=1; else echo "aviso: o perfil $PERFIL precisa de Bun (curl -fsSL https://bun.sh/install | bash) e de 'bun install' no projeto" >&2; fi;;
  esac
else
  echo "aviso: $VFBIN não existe (scripts/build.sh): sem perfil, só motor" >&2
  [ -z "$MOTOR" ] && { [ "$PRINCIPAL" = yt-long ] && MOTOR=estatico || MOTOR=cutout-2d; }
fi
IFS=',' read -ra FS <<< "$FORMATOS"
for f in "${FS[@]}"; do case "$f" in yt-long|yt-short|tiktok) ;; *) echo "formato inválido: $f" >&2; exit 2;; esac; done
case "$MOTOR" in cutout-2d|estatico|blender-3d|remotion-2d|kenburns|ia-video|remotion-three|mapas-3d|cortes) ;; *) echo "motor inválido: $MOTOR" >&2; exit 2;; esac
[ "$MOTOR" = estatico ] && [ "$PRINCIPAL" != yt-long ] && { echo "motor estatico é só para yt-long (shorts são animados)" >&2; exit 2; }
case "$MOTOR" in blender-3d) echo "motor blender-3d ainda não implementado (especificação: skills/animacao/templates/mundo-3d-blender.md); use cutout-2d" >&2; exit 2;; esac
for f in "${FS[@]}"; do [ "$f" = yt-long ] && [ "$MOTOR" = blender-3d ] && { echo "blender-3d é só para yt-short/tiktok" >&2; exit 2; }; done
[ "$MOTOR" = kenburns ] && echo "aviso: kenburns é vídeo de fotos, sem animação; use só se o usuário pediu isso (a trava edl-check reprova)" >&2
DURACAO="${DURACAO:-$DUR_DEF}"
# renderer: mygo (GPU nativa) para motores 2D quando o binário existe; senão Remotion
# hyperframes (HTML + GSAP) para vídeo longo sem clipes `scene`: cartelas, acabamento de filme, tipografia web
RENDERER="remotion"
case "$MOTOR" in cutout-2d|remotion-2d|kenburns|ia-video) [ -x "$ROOT/bin/vf-mygo" ] && RENDERER="mygo";; esac
case "$MOTOR" in estatico) RENDERER="hyperframes";; kenburns|ia-video) [ "$PRINCIPAL" = yt-long ] && RENDERER="hyperframes";; esac
if [ -z "$PLATAFORMAS" ]; then
  PLATAFORMAS=""
  case ",$FORMATOS," in *,yt-long,*|*,yt-short,*) PLATAFORMAS="yt";; esac
  case ",$FORMATOS," in *,tiktok,*) PLATAFORMAS="${PLATAFORMAS:+$PLATAFORMAS,}tiktok";; esac
fi
[ -f "$DEST/factory.yaml" ] && { echo "$DEST já é um projeto da fábrica (factory.yaml existe)" >&2; exit 1; }
if [ "$EXISTENTE" = 0 ] && [ -e "$DEST" ] && [ -n "$(ls -A "$DEST" 2>/dev/null)" ]; then echo "$DEST já existe e não está vazia (use vf init dentro dela)" >&2; exit 1; fi
# put: copia; numa pasta existente (--existente) nunca sobrescreve arquivo do usuário
put() { if [ "$EXISTENTE" = 1 ]; then rsync -a --ignore-existing "$@"; else cp -R "$@"; fi; }
mkdir -p "$DEST"
NOME="$(basename "$DEST")"

put "$ROOT/templates/projeto/." "$DEST/"
case "$MOTOR" in
  cutout-2d|remotion-2d|kenburns|ia-video)
    # todos renderizam o mesmo data/edl.json (mygo ou o template Remotion)
    put "$ROOT/skills/animacao/templates/remotion-2d/." "$DEST/"
    mkdir -p "$DEST/sprites" "$DEST/public/sprites" "$DEST/public/img/plates"
    put "$ROOT/skills/animacao/templates/sprites/"*.ts* "$ROOT/skills/animacao/templates/sprites/export-sprites.mjs" "$ROOT/skills/animacao/templates/sprites/README.md" "$DEST/sprites/"
    put "$ROOT/skills/animacao/templates/cenas/vfscene.py" "$DEST/roteiro/"
    put "$ROOT/skills/animacao/templates/cenas/cenas.exemplo.py" "$DEST/roteiro/cenas.py"
    ;;
  estatico)
    put "$ROOT/skills/animacao/templates/hyperframes/package.json" "$DEST/package.json"
    mkdir -p "$DEST/public/img/planos" "$DEST/assets/flow" "$DEST/assets/ref"
    put "$ROOT/skills/animacao/templates/cenas/vfscene.py" "$DEST/roteiro/"
    put "$ROOT/skills/animacao/templates/cenas/estatico.py" "$DEST/roteiro/cenas.py"
    put "$ROOT/skills/assets/templates/flow-estilo.json" "$DEST/assets/flow/estilo.json"
    ;;
  remotion-three)
    put "$ROOT/skills/animacao/templates/remotion-three/." "$DEST/"
    mkdir -p "$DEST/scripts" "$DEST/public/clips" "$DEST/public/bridge/kenney"
    put "$ROOT/skills/edicao/templates/cartoon/cartoon-stills.mjs" "$ROOT/skills/edicao/templates/cartoon/cartoon-plan.mjs" "$ROOT/skills/edicao/templates/cartoon/sbs_sheet.py" "$DEST/scripts/"
    put "$ROOT/skills/edicao/templates/cartoon/LICENSE" "$DEST/scripts/LICENSE-cartoon"
    ;;
  mapas-3d)
    echo "motor mapas-3d: siga a skill mapas-3d-videos-virais (kit-mapas-3d)" ;;
  cortes)
    mkdir -p "$DEST/lives"
    echo "motor cortes: siga a skill cortes (vf cortes preparar uma vez; lives em lives/<id>/)" ;;
esac
if [ "$MOTOR" = estatico ]; then
  put "$ROOT/skills/assets/templates/style-bible-tema.md" "$DEST/assets/style-bible.md"
else
  put "$ROOT/skills/assets/templates/style-bible.md" "$DEST/assets/style-bible.md"
fi

# canal: a style bible e o kit do canal valem para todo vídeo dele
if [ -n "$CANAL" ]; then
  [ -f "$CANAL/canal.yaml" ] || { echo "$CANAL/canal.yaml não existe (skill canal: novo)" >&2; exit 1; }
  [ -f "$CANAL/style-bible.md" ] && cp "$CANAL/style-bible.md" "$DEST/assets/style-bible.md"
  [ -d "$CANAL/kit/sprites" ] && mkdir -p "$DEST/public/sprites" && put "$CANAL/kit/sprites/." "$DEST/public/sprites/"
  # contas do canal (vf auth) valem para o vídeo: `contas: { yt: x, tiktok: y }` em uma linha
  CONTAS="$(grep -E '^contas:[[:space:]]*\{' "$CANAL/canal.yaml" | head -1 | sed -E 's/^contas:[[:space:]]*(\{[^}]*\}).*/\1/')"
  if [ -n "$CONTAS" ] && [ "$CONTAS" != "{}" ]; then
    sed -i '' -E "s|^contas: \{\}|contas: $CONTAS|" "$DEST/factory.yaml"
  fi
fi

LIST="$(printf '%s' "$FORMATOS" | sed 's/,/, /g')"
PLAT_LIST="$(printf '%s' "$PLATAFORMAS" | sed 's/,/, /g')"
# só os arquivos com marcadores (num projeto existente, os arquivos do usuário não são tocados)
grep -rl --null --include='*.yaml' --include='*.md' --include='*.json' --exclude-dir=node_modules --exclude-dir=.git '__[A-Z]*__' "$DEST" |
  xargs -0 sed -i '' -e "s|__NOME__|$NOME|g" -e "s|__DATA__|$(date +%F)|g" -e "s|__FORMATOS__|$LIST|g" \
    -e "s|__PRINCIPAL__|$PRINCIPAL|g" -e "s|__MOTOR__|$MOTOR|g" -e "s|__IDIOMA__|$IDIOMA|g" \
    -e "s|__DURACAO__|$DURACAO|g" -e "s|__WPM__|$WPM|g" -e "s|__RENDERER__|$RENDERER|g" -e "s|__CANAL__|$CANAL|g" -e "s|__PLATAFORMAS__|$PLAT_LIST|g"

if [ -n "$PERFIL" ]; then
  "$VFBIN" perfil set "$PERFIL" dir="$DEST" ${CANAL:+canal="$CANAL"} ${MOTOR_EXPLICITO:+motor="$MOTOR_EXPLICITO"} ${TEMA:+tema="$TEMA"} >/dev/null
fi
[ -d "$DEST/.git" ] || (cd "$DEST" && git init -q 2>/dev/null || true)
if [ "$INSTALL" = 1 ] && [ -f "$DEST/package.json" ]; then (cd "$DEST" && bun install --silent); fi
echo "projeto criado: $DEST  (formatos: $LIST · plataformas: ${PLAT_LIST:-nenhuma} · perfil: ${PERFIL:-—} · motor: $MOTOR · duração alvo: ${DURACAO}s · ${WPM} wpm · renderer: $RENDERER)"
