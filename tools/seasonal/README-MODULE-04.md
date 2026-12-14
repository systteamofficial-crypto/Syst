# Módulo 04 — acabamento e diagnóstico

Base: Módulo 03. Não há mudança no backend, nas texturas originais ou na regra anual do relógio. O viewport de 980 CSS px permanece igual.

## Alterações
- Taça e volume dourado compartilham pivô; o encaixe usa a silhueta registrada no manifesto, com largura relativa de 84% e base do volume a 39% da altura visível da taça. O líquido é composto sobre o cristal com alfa reduzido na região inferior para preservar as caneluras. O efeito ainda é uma aproximação 2.5D, sem refração física do cenário.
- Enquadramento revisado para 1440×780, 980×960 e 390×820. O Santa fica dentro do quadro; a guirlanda de primeiro plano fica maior e continua usando o DOF pré-calculado. A fita é mais estreita para evitar cortes laterais.
- Menos trabalho na CPU: a rolagem é consultada apenas quando sua posição pode ter mudado; o ponteiro retorna ao centro ao sair do hero. Cache limitado de formatadores de fuso horário.
- Menos trabalho potencial na GPU: não amostra o mapa óptico que não usa, descarta transparência antes do cálculo de luz, não calcula iluminação quando desnecessária; não desenha as camadas dissolvidas por completo e ignora as camadas ocultas pelo Ano-Novo.
- Atmosfera e tema iniciais aplicados antes do primeiro frame sazonal; tratamento adicional de falhas de compilação. Em caso de falha, mantém o tema original.
- Novo selo sazonal, ornamento discreto na marca do cabeçalho e ajuste das decorações do orçamento e rodapé. Não interceptam eventos do usuário.
- Seasonal Lab com FPS, média/pior intervalo entre frames no último segundo, draw calls, triângulos, pontos, texturas e resolução do buffer. Medidas são do loop de renderização, não tempo isolado de execução da GPU. Diagnóstico só é ativado dentro do iframe da prévia autorizada, e não roda na página pública comum. FPS não é garantido.

## Testar
Na raiz: `python -m http.server 8080`, abra `http://localhost:8080/seasonal-preview.html`. Teste horários, o viewport 980 e o estreito, rolagem e retorno ao hero. Para publicar, exclua somente `seasonal-preview.html` para retirar a interface de simulação. A validação do cabeçalho HTTP Date na hospedagem ainda é necessária.

## Verificações offline
```
node tools/seasonal/test_time.cjs
node tools/seasonal/test_engine.cjs
node tools/seasonal/test_renderer.cjs
python tools/seasonal/validate_assets.py
# Opcional, Linux + Mesa EGL + Node:
python tools/seasonal/test_shaders_linux.py
```
Os testes Node usam Three.js r160 real para geometria, mas I/O e renderização simulados. O teste Linux compila e linka os dois pares de shaders customizados com GLSL ES 1.00, incluindo o trecho de conversão de cores da versão empacotada do Three.js. Não valida o pipeline completo de WebGL nem materiais built-in. O navegador do ambiente tem navegação bloqueada por política administrativa; a homologação em navegador e os benchmarks reais permanecem pendentes.
