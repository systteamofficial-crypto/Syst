# Módulo 06 — Correção de ativação sazonal

Natal: 1–31 de dezembro inclusive no fuso local (24–25 celebração; 26–31 afterglow). Ano-Novo: somente 1º de janeiro. Demais datas: original.

A seleção do tema agora é independente da disponibilidade da GPU. O fallback DOM/CSS utiliza os próprios assets e DOF pré-calculado; não oferece os mesmos efeitos de shader que o WebGL. O canvas original fica oculto e o loop pausado durante o fallback. Em falha de cena, o controlador tenta recuperar WebGL após 60s.

O relógio consulta HEAD do probe, GET do probe e GET de index.html, com nonce e no-store, Date HTTP e Age válido (até 3600s, compensado). A âncora monotônica permanece válida até 24h em uma sessão; após expiração ou sem sincronização inicial, o tema original permanece até obter uma fonte válida. Não usa relógio de parede local. Fuso é o do navegador. Não há garantia de sincronização sem resposta confiável da hospedagem.

Se index.html for aberto diretamente via file://, existe somente uma prévia natalina estática marcada como local, com data fixa (14/12, 12h). Para testar o relógio real e o renderer, use HTTP.

Na raiz: `python -m http.server 8080`; abra `http://localhost:8080/` ou `http://localhost:8080/seasonal-preview.html`. No console do navegador, `SystSeasonalStatus()` retorna fonte do relógio, tema esperado, renderTheme, erro de relógio e erro de renderização. No laboratório, essas informações ficam visíveis.

Antes do deploy exclua `seasonal-preview.html`, publique todos os arquivos do ZIP e atualize com Ctrl+F5. As URLs dos scripts e CSS sazonais foram versionadas para evitar cache antigo.

Testes: `node tools/seasonal/test_time.cjs`, `node tools/seasonal/test_engine.cjs`, `node tools/seasonal/test_renderer.cjs`, `node tools/seasonal/test_fallback.cjs`, `python tools/seasonal/validate_assets.py`, `python tools/seasonal/test_shaders_linux.py`. Navegador local bloqueado por ERR_BLOCKED_BY_ADMINISTRATOR; validação visual WebGL e FPS em dispositivo real pendentes. A causa exata da captura do usuário não pode ser comprovada sem os logs daquele navegador.
