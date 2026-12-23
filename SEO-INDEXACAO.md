# SEO técnico — Syst Team

## Já incluído no site

- Verificação Google por meta tag no `index.html`.
- `robots.txt` liberando o rastreamento público e apontando para o sitemap.
- `sitemap.xml` com a URL pública principal.
- URL canônica, meta description, Open Graph e Twitter Card.
- Dados estruturados `Organization` e `WebSite` em JSON-LD.
- `noindex, follow` nas páginas de login, checkout e demonstrações conceituais, para manter o foco de indexação na página comercial principal.
- `og-syst-team.png` para prévias quando o endereço for compartilhado.

## Google Search Console

Selecione a propriedade de domínio `systteam.com.br`, verificada por TXT no Registro.br. Após publicar, envie `https://systteam.com.br/sitemap.xml` em **Sitemaps** e acompanhe a home em **Inspeção de URL**.

## Bing Webmaster Tools

Depois da publicação, adicione a mesma URL ao Bing Webmaster Tools e importe a propriedade do Google Search Console, quando essa opção estiver disponível. Se preferir verificação por meta tag, use o código específico fornecido pelo Bing; não reutilize o token do Google.

## Divulgação orgânica e manutenção

- Compartilhe a página principal com o link direto, acompanhado de uma descrição curta e consistente com o conteúdo real.
- Mantenha links para o site no perfil oficial do Instagram e no perfil/README do GitHub.
- Publique estudos de caso reais no portfólio, descrevendo o problema, as decisões de interface, o resultado e imagens próprias com texto alternativo descritivo.
- Use títulos e descrições únicos nas novas páginas; evite repetir palavras-chave artificialmente.
- Comprima imagens, preserve dimensões explícitas e acompanhe desempenho móvel no PageSpeed Insights.
- Confira o relatório de indexação e os Core Web Vitals no Search Console periodicamente.

**Importante:** sitemap, dados estruturados e verificação ajudam os mecanismos de busca a descobrir e interpretar o site, mas não garantem posição, tráfego ou indexação imediata. O conteúdo útil, a experiência da página, a reputação e a divulgação consistente continuam importantes.

## Páginas com redirecionamento no Search Console

Esse relatório lista URLs que o Google encontrou e que respondem com um redirecionamento. Elas não precisam ser indexadas se forem versões alternativas intencionais (por exemplo, HTTP ou www); o endereço final é o candidato à indexação. Não remova redirecionamentos de HTTPS ou de domínio apenas para zerar o relatório.

1. Abra **Indexação > Páginas > Página com redirecionamento** e confira cada URL de exemplo e seu destino em **Inspeção de URL**.
2. Se for uma página pública que deve aparecer no Google, confirme que o destino final responde HTTP 200, permite indexação e declara sua própria URL canônica. Atualize links internos e sitemap para apontarem diretamente para esse destino.
3. Caso haja cadeia, loop, destino inesperado ou uma URL canônica que redireciona, corrija a regra específica na hospedagem. As regras de domínio, HTTPS e reescrita do Render podem ser configuradas fora deste repositório.
4. Após o deploy, teste novamente as URLs reais, reenvie o sitemap se necessário e use **Validar correção** para problemas efetivamente corrigidos. A atualização do relatório depende de novo rastreamento.

O `llms.txt` apresenta um resumo e links oficiais para ferramentas que escolham usá-lo. Ele não garante rastreamento, citações ou indexação.
