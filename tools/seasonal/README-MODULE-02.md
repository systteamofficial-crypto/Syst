> Nota: no módulo 03, o calendário automático substitui `?theme=christmas`; use `seasonal-preview.html` conforme README-MODULE-03.md.

# Syst Team — Módulo 02: Syst 2.5D Renderer

## Executar

Sirva a pasta do site por HTTP (por exemplo `python -m http.server 8080`) e abra:
- `http://localhost:8080/index.html?theme=christmas` para a prévia natalina.
- `http://localhost:8080/index.html` para o tema original.

O HTML não deve ser aberto via `file://` para testar o tema: o manifesto é obtido por fetch. Não há relógio externo nem ativação automática neste módulo. O seletor de prévia não é persistido.

## Integração para o módulo 03

```js
await window.SystSeasonalPreview.setTheme('christmas'); // true se a cena foi ativada
window.SystSeasonalPreview.setLighting(0.72); // normalizado [0,1]; 0 = mais frio, 1 = mais quente
await window.SystSeasonalPreview.setTheme('default');
```

O sistema conserva o renderer WebGL original, a animação principal, o viewport 980px, a observação de visibilidade, a pausa fora de tela e o tratamento de contexto perdido. A cena natalina só é carregada quando solicitada. A troca cancela inicializações pendentes e libera as texturas, materiais e geometrias da cena natalina. A cena do notebook é mantida para retorno imediato.

## Implementação

- Sete planos 2.5D com geometria e posicionamento proporcionais à área do hero.
- Mapas RGB compactados do módulo 01: profundidade relativa, normal X e Y; reconstrução da normal Z.
- Parallax por camada e UV dependente da profundidade, iluminação aproximada, máscara de dissolução dos dois assets do Santa.
- Textura de DOF pré-filtrada forte interpolada com textura nítida, sem passe de tela inteira.
- Cristal e fluido decorativo dourado em camadas distintas, movimento sincronizado, transmissão aproximada com os mapas ópticos. Não é refração física do fundo da cena nem simulação de fluidos.
- Fita subdividida e deformada no vertex shader. O movimento é deliberadamente limitado para evitar distorções em texturas pré-renderizadas.
- Oito esferas em geometria real, dois arcos orbitais, 65 pontos em um lote e mapa de reflexão de estúdio procedural.
- Três guirlandas secundárias carregadas sob demanda nas seções; não interceptam interações.
- Compatível com o Three.js r160 já incluso, sem novas bibliotecas de execução.
- Redução de movimento respeitada. Em caso de falha na inicialização, retorna ao tema original.

## Validação e limitações

Execute `node tools/seasonal/test_renderer.cjs` (Node.js) e `python tools/seasonal/validate_assets.py` (dependências do módulo 01). O teste Node usa as classes reais do Three.js com IO/GPU simulados; verifica carregamento dos arquivos, objetos, posicionamento em três tamanhos, parâmetros de dissolução, iluminação, redução de movimento e descarte. Não comprova compilação GLSL ou aparência na GPU.

Foi tentada a abertura pelo Chromium/Playwright no ambiente de desenvolvimento, mas a navegação local foi bloqueada por ERR_BLOCKED_BY_ADMINISTRATOR. Não foram obtidas capturas reais, testes de renderização ou benchmarks de FPS. O encaixe visual do fluido na taça, a intensidade de DOF e a composição precisam de validação em navegador real. Não foi feita publicação ou alteração de backend.
