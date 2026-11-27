#!/usr/bin/env bash
# Regressão da trava de roteiro de Short. Os avisos são hipóteses e NÃO reprovam (o Brasil v1 estourou com 8 deles):
# v1 e v2 saem 0; v1 dispara os avisos de gancho/costura/fecho; v2 não dispara os de gancho/costura.
set -u
cd "$(dirname "$0")/../.."
S=skills/roteiro/scripts/roteiro-check-short.mjs
o1=$(bun $S tests/roteiro-short/brasil-v1.json); r1=$?
o2=$(bun $S tests/roteiro-short/brasil-v2.json); r2=$?
ok=1
[ "$r1" = 0 ] && [ "$r2" = 0 ] || { echo "saída: v1=$r1 v2=$r2 (esperado 0 e 0)"; ok=0; }
echo "$o1" | grep -q "beat 2 abre descrevendo" || { echo "v1 deveria avisar do beat 2"; ok=0; }
echo "$o1" | grep -q "fecho" || { echo "v1 deveria avisar do fecho"; ok=0; }
echo "$o2" | grep -q "beat 2 abre descrevendo" && { echo "v2 não deveria avisar do beat 2"; ok=0; }
echo "$o2" | grep -q "1ª frase sem número" && { echo "v2 não deveria avisar da 1ª frase"; ok=0; }
# C2 (Plano v4): bloco copy. Ausente só avisa; válido não avisa; valor fora da lista reprova; --gravar-copy grava derivados.
echo "$o1" | grep -q 'sem bloco "copy"' || { echo "v1 deveria avisar da falta de copy"; ok=0; }
o3=$(bun $S tests/roteiro-short/brasil-v2-copy.json); r3=$?
[ "$r3" = 0 ] || { echo "v2-copy deveria sair 0 (saiu $r3)"; ok=0; }
echo "$o3" | grep -q 'AVISO  copy\.' && { echo "v2-copy não deveria avisar de copy"; ok=0; }
o4=$(bun $S tests/roteiro-short/brasil-copy-invalido.json); r4=$?
[ "$r4" = 1 ] && echo "$o4" | grep -q 'copy.abertura = "pergunta" fora da lista' || { echo "copy inválido deveria reprovar"; ok=0; }
tmp=$(mktemp -d); cp tests/roteiro-short/brasil-v2-copy.json "$tmp/b.json"
bun $S "$tmp/b.json" --gravar-copy >/dev/null
grep -q '"duracao_s"' "$tmp/b.json" && grep -q '"abertura": "pergunta-hipotetica"' "$tmp/b.json" && ! grep -q '"_a"' "$tmp/b.json" || { echo "--gravar-copy deveria gravar derivados sem apagar os do roteirista"; ok=0; }
rm -rf "$tmp"
[ $ok = 1 ] && echo "ok" || exit 1
