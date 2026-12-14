# Módulo 05 — Dynamic Reflections & Cinematic Bloom

Base: Módulo 04. Sem alterações aos originais, calendário, servidor, viewport ou DOF.

- Quatro mapas `effects.png` (estrela, cristal, líquido cenográfico, fita) com canais R=refletividade estimada, G=realces filtrados com raio menor, B=realces filtrados com raio maior. Bright-pass em luz linear, ponderado pelo alfa. Os mapas são dados, não imagens sRGB.
- Dynamic Reflections: iluminação especular aproximada a partir das normais procedurais, realces modulados por material e direção de luz móvel, cursor e atmosfera. As esferas e os arcos usam as luzes de cena móveis e variação do peso das reflexões ambientais. Não há reflexões ray-traced nem captura dinâmica de ambiente; os reflexos originais das imagens continuam incorporados.
- Cinematic Bloom: halos seletivos pré-filtrados, compostos dentro do mesmo shader de cada camada; partículas recebem núcleo e halo procedurais. Intensidade ligada ao brilho festivo da atmosfera. Sem render targets adicionais, sem bloom de tela inteira e sem novos draw calls para esses efeitos. O custo inclui uma amostra de mapa nas quatro camadas, além de cálculos especulares. Não há garantia de FPS.
- O laboratório na raiz tem controles independentes de 0–100% para os efeitos, comparação sem efeitos e restauração. Os comandos de prévia só são aceitos do iframe autorizado pela origem e referrer, sem persistência. Remova `seasonal-preview.html` para publicar.
- Caso um mapa de efeitos falhe ao carregar, a respectiva camada conserva seu visual-base. O renderer mantém o fallback de cena e a preferência de movimento reduzido.

## Reproduzir
`python tools/seasonal/effects_maps.py` gera os quatro mapas a partir das cores já existentes e atualiza o manifesto; o processador completo também gera os mapas durante o preparo. Requer as dependências já listadas em requirements.txt.

## Verificações
`node tools/seasonal/test_renderer.cjs`, `node tools/seasonal/test_engine.cjs`, `node tools/seasonal/test_time.cjs`, `python tools/seasonal/validate_assets.py`, `python tools/seasonal/test_shaders_linux.py`. Node verifica estados e transformações usando Three.js real com I/O/GPU simulados; Mesa EGL compila e linka os pares de shaders customizados. A tentativa de abrir o Chromium headless nesta rodada não produziu DOM nem imagens, portanto não houve homologação visual WebGL ou benchmark de FPS.
