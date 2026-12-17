# Correções do Lighthouse — Code Connect (`apps/web`)

## Contexto
Relatório: `lighthouse/localhost_5173-20261201T145414.json` (Lighthouse 13.5, desktop, página `/cadastro`).

| Categoria | Nota |
|---|---|
| Performance | 60 |
| Acessibilidade | 100 |
| Boas práticas | 96 |
| SEO | 83 |

**Atenção: a medição foi feita no servidor de dev do Vite (porta 5173).** Em dev, o JS é servido sem minificação, com React em modo desenvolvimento, HMR e `@react-refresh`. Por isso aparecem 6,9 MB de payload, "Minify JavaScript" (4,1 MB) e "Reduce unused JavaScript" (845 KB). O build de produção tem **270 KB de JS (85 KB gzip) e 18 KB de CSS**. Esses três itens **não são problemas reais** e não entram no plano. O mesmo vale para parte do FCP, do LCP e do TTI.

## Achados reais

| # | Auditoria | Causa | Impacto |
|---|---|---|---|
| 1 | LCP 6,2 s / *Improve image delivery* (−1,33 MB) | `banner-cadastro.png` (1,41 MB) e `banner-login.png` (1,32 MB): PNG 1344×896, sem formato moderno, sem `srcset` | **Alto**: é o elemento LCP |
| 2 | *LCP request discovery* | O `<img>` do banner não tem `fetchpriority="high"` e só é descoberto depois que o React renderiza | Médio |
| 3 | *Render-blocking requests* (−379 ms) | CSS do Google Fonts em `index.html`, de outra origem e bloqueante. Também carrega o peso 500, que não é usado (só usamos 400 e 600) | Médio |
| 4 | *Unsized images* | `<img>` de `SocialButton` sem `width`/`height`, o que permite layout shift | Baixo |
| 5 | *Serves images with low resolution* | `github.png` (40×55) e `gmail.png` (33×51) exibidos em `h-14` (56 px), ou seja, esticados mesmo em DPR 1 e borrados em telas retina | Baixo (visual) |
| 6 | *Document does not have a meta description* | `index.html` não tem `<meta name="description">` | SEO |
| 7 | *robots.txt is not valid* (24 erros) | Não existe `public/robots.txt`, e o fallback de SPA devolve o `index.html` no lugar | SEO |
| — | *(do nosso teste de a11y)* 2.4.2 título da página | As duas rotas usam o título "Code Connect" | WCAG AA. Resolvido junto com o item 6 |

## Plano

### 1. Banners: formatos modernos, tamanhos responsivos e prioridade (itens 1 e 2)
- Gerar variantes AVIF e WebP de cada banner a partir dos PNGs em `public/`, nas larguras **640, 1040 e 1344**, com `sharp` como devDependency e um script `apps/web/scripts/optimize-images.mjs` (comando `pnpm web images`). Assim o processo fica reprodutível quando o Figma exportar novos banners. Saída: `public/banner-login-640.avif`, `…-640.webp` etc. Ficam em `public/`, como manda o CLAUDE.md.
  - Ganho estimado: cerca de 1,4 MB para menos de 120 KB por banner.
  - O `banner-cadastro.png` é RGBA. Conferir se a transparência é usada; se não for, descartar o canal alfa.
- `AuthLayout` passa a receber o banner como objeto: `banner: { src, alt, position?, sources? }`, onde `sources` é a lista de `{ type, srcSet }`. Ele renderiza `<picture>` com `<source type="image/avif">`, `<source type="image/webp">` e o `<img>` em PNG como fallback.
- No `<img>`: `width={1344} height={896}`, `fetchPriority="high"`, `loading="eager"` e `sizes="(min-width: 1024px) 1040px, (min-width: 768px) 624px, 540px"`.
  - O `sizes` leva em conta o `object-cover`. No desktop a moldura tem 407×689, então a imagem é escalada pela altura e renderizada com cerca de 1033 px de largura, e não 407.
- Em `LoginPage` e `RegisterPage`, chamar `preload(...)` do `react-dom` (React 19) com `imageSrcSet` e `imageSizes`, para o pedido do banner começar assim que a página renderiza.
- *Fora do escopo, só registrado:* para o banner ser descoberto já no HTML inicial seria preciso prerender/SSR. Com o JS de produção em 85 KB gzip, o ganho restante é pequeno.
- *Opcional (art direction):* no desktop a moldura é retrato e a imagem é paisagem, então cerca de 60% dos pixels são cortados. Um recorte retrato próprio para `lg`, via `<source media>`, economiza mais, mas depende de um export novo do Figma.

### 2. Fonte Prompt hospedada no próprio app (item 3)
- `pnpm web add @fontsource/prompt` e importar só os pesos usados em `main.tsx`: `@fontsource/prompt/latin-400.css` e `latin-600.css`.
- Remover do `index.html` os dois `preconnect` e o `<link>` do Google Fonts. O `--font-sans` em `index.css` não muda.
- Efeito: a fonte deixa de depender de outra origem (sem DNS/TLS extra e sem bloqueio de terceiros), vem com `font-display: swap` e não manda mais o IP do usuário ao Google, o que também ajuda com a LGPD.

### 3. Ícones sociais (itens 4 e 5)
- **Preferível:** reexportar Github e Gmail do Figma como **SVG** (nítidos em qualquer DPR e mais leves). Para isso preciso do link do frame no Figma.
- Alternativa: exportar PNG em 2× e 3× e usar `srcSet` (`/github@2x.png 2x, /github@3x.png 3x`).
- `SocialButton` e `SocialProvider` ganham `iconWidth`/`iconHeight` (as dimensões intrínsecas), que vão como `width`/`height` no `<img>`. Manter `h-14 w-auto`.

### 4. Título e meta description por rota (item 6 e WCAG 2.4.2)
- No React 19, `<title>` e `<meta>` renderizados num componente são levados para o `<head>` automaticamente.
- Em `LoginPage`: `<title>Login | Code Connect</title>` e `<meta name="description" content="Acesse sua conta do Code Connect…">`. O mesmo em `RegisterPage`, com "Cadastro".
- O nível correto é a página: no Atomic Design, é ela que define o conteúdo real.
- Manter no `index.html` uma `<meta name="description">` genérica, para crawlers que não executam JS.

### 5. robots.txt (item 7)
- Criar `apps/web/public/robots.txt`:
  ```
  User-agent: *
  Allow: /
  ```
- Adicionar `Sitemap:` quando existir domínio de produção.

### 6. Medição confiável
- Rodar o Lighthouse sempre em `pnpm web build && pnpm web preview` (porta 4173), nunca em `pnpm dev`. Medir `/` e `/cadastro`, em desktop **e** mobile.
- *Opcional:* `@lhci/cli` com `lighthouserc.json` (servidor `vite preview`, 3 execuções por URL e asserts como `largest-contentful-paint < 2500`, `categories:accessibility = 1`, `categories:seo >= 0.95`), num script `pnpm web test:lighthouse` para evitar regressões.

## Testes a atualizar/criar
- `AuthLayout.test.tsx`: renderiza `<picture>` com as `source` AVIF e WebP, o `<img>` tem `width`, `height`, `fetchpriority` e `sizes`, e funciona sem `sources`.
- `LoginPage.test.tsx` e `RegisterPage.test.tsx`: ajustar a asserção de `src` do banner e verificar `document.title` e a meta description.
- `SocialButton.test.tsx`: `width` e `height` no `<img>`.
- `src/test/a11y.test.tsx`: atualizar a chamada do `AuthLayout` para a nova prop `banner`.
- `e2e/a11y.spec.ts`: o teste 2.4.2 deve passar sem mudanças.

## Commits sugeridos
1. `perf(web): serve banners as avif/webp with responsive sizes`
2. `perf(web): self-host prompt font`
3. `fix(web): set intrinsic size on social login icons` (e `chore(web): replace social icons with svg exports`, se vierem do Figma)
4. `feat(web): set per-page title and meta description`
5. `chore(web): add robots.txt`

## Verificação
- `pnpm build`, `pnpm lint`, `pnpm test` e `pnpm test:a11y` verdes.
- Lighthouse no `preview`: LCP abaixo de 2,5 s no desktop, nenhum item de *image delivery* ou *render-blocking*, SEO 100 e Boas práticas 100.
