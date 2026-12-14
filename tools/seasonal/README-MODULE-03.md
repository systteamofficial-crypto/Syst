# Módulo 03 — Syst Seasonal Engine + Dynamic Atmosphere

## Executar e testar

Na raiz do site, execute `python -m http.server 8080` e abra `http://localhost:8080/seasonal-preview.html`. O simulador contém data, hora, slider minuto a minuto, atalhos sazonais, reprodução de 24h e larguras de prévia. A prévia é um iframe do próprio `index.html`, não um mockup. O modo “Relógio real” usa a mesma lógica da página pública. As dimensões são larguras de CSS no iframe; não emulam o dispositivo físico.

**Antes de publicar, exclua somente `seasonal-preview.html` da raiz do site.** O arquivo tem noindex/nofollow, mas deve ser removido do deploy. Não há seleção por query string, cookie ou localStorage. O site recebe simulação apenas de um iframe cujo documento pai é a página de prévia de mesma origem, via postMessage validando origem e remetente. Isso isola o recurso para uso normal; não é uma barreira de segurança contra DevTools, scripts locais ou um usuário que controla o próprio navegador. O controlador de cenas continua acessível em JavaScript para integração. O simulador não altera o tema de outros visitantes.

## Syst Time

- HEAD HTTPS de mesma origem a `js/seasonal/time-probe.json`, com nonce, `cache: no-store`, sem credenciais e sem aceitar redirecionamento. Usa o cabeçalho HTTP `Date` enviado pela infraestrutura de hospedagem. Não requer mudança no backend nem serviço de terceiros.
- O host/CDN deve fornecer `Date` atual em respostas HEAD e não devolver resposta de cache antigo. Respostas com `Age > 0`, cabeçalho ausente ou inválido, erro HTTP ou latência acima de 8s são rejeitadas. O parâmetro de cache é aleatório, não derivado do relógio local.
- Sincronização estimada com compensação de latência e resolução de um segundo do cabeçalho; o avanço usa `performance.now()`. Não usa `Date.now()` nem data/hora do sistema para decidir o tema. Não há persistência entre navegações, pois não é possível garantir passagem de tempo entre sessões sem um relógio confiável.
- Nova sincronização a cada 15 minutos e ao voltar à aba, voltar do BFCache ou reconectar. Timeout de 6,5s, backoff de 30s a 5min. Última âncora válida por até 1h de tempo monotônico; depois disso, ou se nunca sincronizou, o tema original é exibido até recuperar a fonte. Suspensão do sistema pode interromper o relógio monotônico em alguns navegadores; a revalidação ao retornar limita o problema, mas não garante precisão offline durante suspensão.
- Fuso IANA via Intl.DateTimeFormat, incluindo horário de verão. Alterar a hora/data local não muda a data estimada; mudar o próprio fuso pode mudar a interpretação local. Não há coleta de localização por IP.

## Calendário recorrente

Datas inclusivas no fuso local:
- 1–23 de dezembro: Christmas Season.
- 24–25: Celebration (brilhos e realces reforçados).
- 26–30: Afterglow (mais discreto).
- 31 de dezembro–1 de janeiro: New Year (variante simplificada da escultura existente, sem Santa, folhagens e fita; não há novos assets).
- 2 de janeiro–30 de novembro: tema original.

## Atmosfera dinâmica

Nove pontos de controle interpolados com smoothstep, ciclo periódico de 24h. Uniforms de temperatura, exposição e brilho, intensidade das três luzes da geometria procedural, partículas e gradientes CSS são atualizados a cada 15s ou na fronteira do minuto. O simulador atualiza ao alterar os controles. O renderer aproxima os parâmetros com interpolação temporal (imediata com reduced motion); CSS usa propriedades registradas e transições quando suportadas. Não há segundo canvas, pós-processamento de tela inteira ou nova dependência. Horários são artísticos fixos, não cálculo astronômico de nascer/pôr do sol.

## Validação

`node tools/seasonal/test_time.cjs`, `node tools/seasonal/test_engine.cjs`, `node tools/seasonal/test_renderer.cjs`, `python tools/seasonal/validate_assets.py`. Os testes Node são de lógica/CPU; não validam GPU. O módulo 02 continua documentado historicamente, mas o antigo parâmetro `?theme=christmas` foi removido. Verifique o cabeçalho Date do host publicado, o carregamento da prévia e o FPS em navegador real. Nenhum deploy ou backend foi modificado.

HEAD local confirmado com HTTP 200 e Date válido. A tentativa de abrir o laboratório no Chromium foi bloqueada por ERR_BLOCKED_BY_ADMINISTRATOR; testes de UI visual e GPU continuam pendentes.
