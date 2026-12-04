# Origem: pacote `cortes-de-live`

- Recebido do usuário em 2026-11-18 (pasta `~/Downloads/cortes-de-live`). O pacote **não traz licença nem autor**.
- Lido por inteiro antes de entrar na fábrica: usa yt-dlp, Whisper local, OpenCV e ffmpeg; instala só num venv próprio
  em `~/.cortes-de-live`; baixa o modelo YuNet (`opencv/opencv_zoo`) e a fonte Anton (`google/fonts`, OFL); não posta
  nem envia dados.
- **Portado para Rust** em `tools/vf/src/cortes/` (`vf cortes preparar|achar|ouvir|conferir|cortar`); os `.py`
  saíram da fábrica. Mesmos arquivos de saída (`transcricao.json`, `sinais.json`, `janelas/`, `momentos-conferidos.json`,
  `cortes/`). Trocas: whisper.cpp (`whisper-cli` + VAD Silero) no lugar de mlx/faster-whisper; YuNet pelo `tract` (ONNX em
  Rust puro) no lugar do OpenCV; texto com `ab_glyph`; enquadramento pelo ffmpeg; sem venv. A mais: arquivo local como
  entrada e o formato de QA `corte`.
- Mantido sem mudança: a seção «Como escolher os momentos» do `SKILL.md` (o `LEIA-ME.md` original está na seção «Cortes de live…» do mesmo arquivo).
- Uso interno da fábrica; licença e autorização dos canais de origem são responsabilidade do usuário.
