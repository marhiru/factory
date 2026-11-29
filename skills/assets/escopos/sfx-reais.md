# Escopo `sfx-reais` da skill assets

Efeito sonoro em **gravação real**, no quadro exato do evento (como no vídeo de referência do cartoon-3d v2), com **licença registrada**. Origem da ideia: `fetch_assets.py` do reelmimic (MIT); aqui reescrita em Bun (`skills/assets/scripts/sfx-fetch.mjs`).

## Quando
Qualquer perfil que queira SFX real. O som procedural (`audio/procedural/`) continua como reserva e para o que não existe em biblioteca. Gravações do próprio usuário valem sempre (registre-as no mesmo arquivo de licenças com `fonte: usuario`).

## Fluxo
1. **Lista de eventos** do vídeo (um por impacto, passo, porta, whoosh...), do `beats.json`/cartões.
2. **Buscar:** `bun skills/assets/scripts/sfx-fetch.mjs search --q "door slam" --n 6 --max-dur 6` (termo em inglês rende mais). Só aparecem CC0 e CC BY com uso comercial e modificação permitidos. Openverse não pede chave (indexa muito do Freesound); com `FREESOUND_KEY` no ambiente, o Freesound entra direto.
3. **Ouvir antes de usar:** baixe 2-3 candidatos, confira duração e pico (`ffmpeg ... astats`) e escolha o que casa com a ação. Nunca escolha só pelo título.
4. **Baixar com registro:** `bun skills/assets/scripts/sfx-fetch.mjs get --projeto . --url <url> --nome porta.mp3 --fonte openverse/freesound --licenca "CC BY 4.0" --autor <autor> --pagina <página> [--atribuicao "<texto completo>"]`. Grava em `audio/sfx/`, registra em `audio/SFX-LICENCAS.md` e, se for CC BY, acrescenta a `audio/atribuicoes.txt`.
5. **Mix:** a mesma regra de timing do som procedural: pico do efeito no quadro do contato; efeito sob a voz (ganho do perfil), música com ducking.
6. **Entrega:** cole `audio/atribuicoes.txt` na descrição do vídeo (confira antes do `vf publish`; ainda não há trava automática para isso). Sem licença registrada, o efeito não entra no vídeo.

## Regras
- **Só CC0 e CC BY.** CC BY-SA (compartilhamento pela mesma licença), NC, "livre mas sem licença clara" e músicas comerciais ficam de fora. Pixabay (licença própria, exige chave) não está ligado.
- O arquivo baixado do Freesound é a **prévia** em MP3 (qualidade boa, não o original). Para um efeito central, considere baixar o original pela conta do usuário e registrar do mesmo jeito.
- Registro de licença é parte da entrega: regra `sfx-licenca-registrada` em `skills/factory/regras.yaml`.
- Não é aconselhamento jurídico: confirme a licença na página original quando o efeito for central.
