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
# Ofício (skills/roteiro/templates/oficio-profissional.md): só avisos; o erro vale apenas para laço inconsistente.
# maria-antes = roteiro real do a4 (tiques, 0 falas, sem laços, beat 2 "Veja, em 1789..."); maria-depois = reescrita no ofício novo.
o5=$(bun $S tests/roteiro-short/maria-antes.json); r5=$?
[ "$r5" = 1 ] || { echo "maria-antes deveria reprovar pela 1ª frase de 17 palavras (saiu $r5)"; ok=0; }
echo "$o5" | grep -q 'beat 2 abre descrevendo' || { echo 'maria-antes: "Veja," não pode esconder o beat 2 descritivo'; ok=0; }
echo "$o5" | grep -q '"por sorte/por azar" 2×' || { echo "maria-antes deveria acusar o tique sorte/azar"; ok=0; }
echo "$o5" | grep -q '"Veja," 2×' || { echo 'maria-antes deveria acusar "Veja," repetido'; ok=0; }
echo "$o5" | grep -q '0 fala(s) citada(s)' || { echo "maria-antes deveria acusar a falta de falas"; ok=0; }
echo "$o5" | grep -q 'sem laços abertos' || { echo "maria-antes deveria acusar a falta de laços"; ok=0; }
o6=$(bun $S tests/roteiro-short/maria-depois.json); r6=$?
[ "$r6" = 0 ] && echo "$o6" | grep -qx 'APROVADO' || { echo "maria-depois deveria sair APROVADO sem avisos (saiu $r6)"; echo "$o6"; ok=0; }
tmp=$(mktemp -d)
python3 - "$tmp/l.json" <<'PY'
import json,sys
d=json.load(open("tests/roteiro-short/maria-depois.json")); d["beats"][2]["fecha"]=["L9"]; json.dump(d,open(sys.argv[1],"w"),ensure_ascii=False)
PY
o7=$(bun $S "$tmp/l.json"); r7=$?
[ "$r7" = 1 ] && echo "$o7" | grep -q 'fecha o laço "L9"' || { echo "laço fechado sem ter sido aberto deveria reprovar"; ok=0; }
python3 - "$tmp/g.json" <<'PY'
import json,sys
d=json.load(open("tests/roteiro-short/maria-depois.json")); d["beats"][4].pop("abre",None); d["beats"][5]["fecha"]=["L2","L5"]; json.dump(d,open(sys.argv[1],"w"),ensure_ascii=False)
PY
o8=$(bun $S "$tmp/g.json"); r8=$?
[ "$r8" = 0 ] && echo "$o8" | grep -q 'sem abrir laço novo' || { echo "buraco de laço (> 10 s) deveria só avisar"; ok=0; }
python3 - "$tmp/a.json" <<'PY'
import json,sys
d=json.load(open("tests/roteiro-short/maria-depois.json")); d["copy"]["arco"]="inventado"; json.dump(d,open(sys.argv[1],"w"),ensure_ascii=False)
PY
o9=$(bun $S "$tmp/a.json"); r9=$?
[ "$r9" = 1 ] && echo "$o9" | grep -q 'copy.arco = "inventado" fora da lista' || { echo "arco fora da lista deveria reprovar"; ok=0; }
rm -rf "$tmp"
[ $ok = 1 ] && echo "ok" || exit 1
