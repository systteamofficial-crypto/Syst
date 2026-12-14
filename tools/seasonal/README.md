# Syst Asset Processor — módulo 01

Processamento offline dos 10 assets de Natal. O site original ainda não importa estes recursos: o tema e o renderer serão integrados no módulo seguinte. O ZIP de originais é separado para não duplicar o tamanho de publicação do site.

## Reproduzir (Windows PowerShell)

Extraia `Syst Christmas - Originais.zip` fora da pasta do site. A partir da raiz `Syst Team`:

```powershell
py -m venv .venv
.\.venv\Scripts\python -m pip install -r tools/seasonal/requirements.txt
.\.venv\Scripts\python tools/seasonal/asset_processor.py --source "../Christmas Masters"
.\.venv\Scripts\python tools/seasonal/validate_assets.py
```

Em Linux/macOS, substitua o executável por `python3` ou `.venv/bin/python`. A geração é determinística com as mesmas versões das bibliotecas. A saída padrão é `assets/seasonal/christmas/`; o diretório é substituído somente após processamento bem-sucedido. Não publique `.venv` ou os originais.

## Contrato para o renderer

Carregue `assets/seasonal/christmas/manifest.json` somente no tema sazonal ativo. URLs das texturas são relativas ao manifesto. O manifesto fornece dimensões, limites UV, padding, hash SHA-256 e método de profundidade de cada asset. Use a mesma UV normalizada para todos os mapas; a origem dos retângulos é superior esquerda (converta Y se necessário no espaço UV do Three.js). A cor usa sRGB, os mapas de dados não devem passar por conversão sRGB. Use `ClampToEdgeWrapping`; respeite alpha de `color.webp` em toda amostragem.

- `color.webp`: RGBA lossless em relação à textura preparada (alguns originais foram reduzidos por Lanczos para limite de 1024/1536 px; PNGs originais estão preservados no ZIP separado). A margem transparente evita cortes; não se alterou intencionalmente a opacidade interna da taça.
- `surface.png`: R=depth relativo (0 longe, 1 perto); G/B=normal X/Y codificadas 0..255 com Y para cima. `n.xy = surface.gb * 2.0 - 1.0; n.z = sqrt(max(0.0, 1.0 - dot(n.xy,n.xy)));`. Normalize após amostragem. Não usar R como luminância. Profundidades não são comparáveis entre objetos; o renderer controla Z global.
- `dissolve.png`: limiar procedural; combinar com alpha de cor. `progress==0` deve manter a imagem integral; `progress==1` deve zerar alpha. Para valores intermediários, use smoothstep ao redor do limiar. Não renderizar os dados em áreas transparentes.
- `optics.png`: R=transmissão estimada, G=realce incorporado estimado, B=espessura estimada; apenas cristal e líquido cenográfico. Não é um mapa óptico medido; a refração de fundo ainda exige uma implementação no renderer e composição cuidadosa.
- `dof-soft.webp`, `dof-strong.webp`: duas pré-filtragens da guirlanda frontal com alpha premultiplicado durante o cálculo; máximo 768 px. Alternar/interpolar com a cor original, sem exigir DOF fullscreen. A textura final é RGBA straight alpha.

A profundidade atual é **procedural aproximada**: distância à silhueta, modelos geométricos por tipo e planos triangulares da estrela. Não houve inferência por rede neural. Para substituir por profundidade estimada externamente, forneça `--depth-dir <pasta>` com PNGs grayscale nomeados `<id>.png`, exatamente alinhados à resolução do original e branco=perto (8 ou 16 bits). O processador aplica padding e reamostragem, e registra o método no manifesto. A textura halftone permanece plana. A profundidade e as normais não recuperam o verso nem a geometria real; mantenha os movimentos de câmera sutis. O cristal original tem interior quase opaco e reflexos incorporados, exigindo cuidado especial no shader seguinte.

## Validação

`validate_assets.py` verifica os 10 IDs, 34 texturas, hashes, canais, dimensões, padding, alinhamento da máscara de dissolução e normais. A codificação WebP é validada também durante o processamento: alpha e RGBA visível idênticos à textura preparada. Nenhum teste de desempenho ou de integração do hero foi realizado neste módulo.
