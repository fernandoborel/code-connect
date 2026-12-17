# Feed de posts, detalhes e publicação (web + api)

## Contexto
Hoje o app só tem login, cadastro e uma `HomePage` provisória em `/inicio`. O Figma (arquivo `iTYdDyMG48iKa36Rh4nhXn`) traz as telas **Feed** (`155:3099`), **Detalhes Página** (`155:3194`) e **Publicar** (`155:3123`), em desktop, tablet (768) e mobile (360). Objetivo:
- Feed **público** com busca full-text no backend, filtro por tags e abas Recentes/Populares.
- Página de detalhes com código e comentários (com uma resposta de 1 nível).
- Logado: publicar post (com upload de imagem), curtir e comentar. Deslogado: só leitura.
- Modelos, migrations e um seed de posts mockados. Quando o post não tem thumbnail (ou a imagem falha), aparece um placeholder.

Decisões tomadas com você:
- **FTS de verdade**: imagem Docker própria com `mssql-server-fts`.
- **Feed em `/`**: o login vai para `/login`, e `/inicio` e a `HomePage` saem.
- **Upload da imagem para a API**, que salva em disco (`wwwroot`).
- Escopo: **Feed + Detalhes + Publicar**. Perfil e Sobre nós aparecem no menu, mas ficam fora do escopo.

---

## Backend (`apps/api`)

### 1. SQL Server com Full-Text Search
- Novo `docker/sqlserver/Dockerfile` (na raiz): `FROM mcr.microsoft.com/mssql/server:2022-latest`. Ele troca para `USER root`, adiciona o repositório apt da Microsoft (`mssql-server-2022`, Ubuntu 22.04, a mesma base da imagem), instala `mssql-server-fts`, limpa o cache do apt e volta para `USER mssql`.
- `docker-compose.yaml`: `image:` vira `build: ./docker/sqlserver` (com `image: code-connect-sqlserver-fts`). O volume `sqlserver-data` não muda, então os dados atuais ficam. Script novo na raiz: `db:rebuild` (`docker compose up -d --build`).

### 2. Modelo de domínio (pasta `Posts/`, mesmo padrão de `Users/User.cs`: classes `sealed`, `required`, nunca expostas)
| Entidade | Campos |
|---|---|
| `Post` | `Id` (Guid), `AuthorId` → `User`, `Title` (≤ 120), `Description` (≤ 2000), `Code` (nvarchar(max), opcional), `ThumbnailUrl` (≤ 300, **nullable**), `CreatedAt`, `LikesCount`, `CommentsCount` (contadores desnormalizados, para ordenar por "Populares" sem `COUNT`) |
| `Tag` | `Id`, `Name` (≤ 40), `NormalizedName` (índice único) |
| `PostTag` | many-to-many `Post`↔`Tag` (skip navigation do EF, tabela `PostTags`) |
| `PostLike` | PK composta `(PostId, UserId)`, `CreatedAt` |
| `Comment` | `Id`, `PostId`, `AuthorId`, `ParentId` (nullable, self-FK, só 1 nível), `Body` (≤ 1000), `CreatedAt` |

- `AppDbContext`: novos `DbSet`s, configurados por Fluent API. Índices em `Posts(CreatedAt)`, `Posts(LikesCount, CreatedAt)` e `Comments(PostId, ParentId, CreatedAt)`. Os FKs de autor usam `Restrict`; os de post usam `Cascade` (likes, comentários e tags).
- Migration `AddPosts` (`dotnet ef migrations add AddPosts -o Data/Migrations`).
- Migration separada `AddPostsFullTextIndex`, com `migrationBuilder.Sql(..., suppressTransaction: true)`, porque DDL de full-text não roda dentro de transação:
  - guarda `IF FULLTEXTSERVICEPROPERTY('IsFullTextInstalled') = 0 THROW 50000, 'Full-Text Search não instalado: rode pnpm db:rebuild', 1;`
  - `CREATE FULLTEXT CATALOG PostsCatalog AS DEFAULT;`
  - `CREATE FULLTEXT INDEX ON Posts (Title LANGUAGE 1046, Description LANGUAGE 1046, Code LANGUAGE 0) KEY INDEX PK_Posts WITH CHANGE_TRACKING AUTO;` (1046 = pt-BR; o código usa language neutral)
  - `Down` remove o índice e o catálogo.

### 3. Repositório/serviço de posts
- `Posts/IPostRepository.cs` + `Posts/SqlPostRepository.cs` (scoped, assíncrono, `AsNoTracking`), no mesmo estilo de `SqlUserRepository`.
- **Busca**: `Posts/FullTextQuery.cs` transforma o `q` do usuário numa search condition segura. Separa os termos, remove tudo que não é letra/dígito/`-`/`_`/`.`/`#`/`+`, limita a 8 termos e monta `"termo*" AND "outro*"` (prefixo). A consulta é `EF.Functions.Contains(p.Title, cond) || EF.Functions.Contains(p.Description, cond) || EF.Functions.Contains(p.Code, cond) || p.Tags.Any(t => t.NormalizedName == termoNormalizado)`. Se não sobrar termo válido, a busca é ignorada.
- Filtro `tags` (AND entre as tags), ordenação `-createdAt` | `-likes` e paginação `page`/`pageSize` (padrão 12, máximo 50).
- Like idempotente: insere `PostLike`, e a violação de PK 2627 conta como "já curtido". Os contadores são atualizados com `ExecuteUpdateAsync` na mesma transação.

### 4. Armazenamento de imagens
- `Media/IImageStorage.cs` + `Media/LocalImageStorage.cs` gravam em `wwwroot/media/uploads/{guid}.{ext}` e retornam `/media/uploads/...`.
  - Aceita só png/jpeg/webp, validando os *magic bytes* (não só o `Content-Type`). Limite de 2 MB.
- `Program.cs`: `app.UseStaticFiles()`. Em `.gitignore`, `wwwroot/media/uploads/`.

### 5. Endpoints (`Endpoints/PostsEndpoints.cs`, `Endpoints/TagsEndpoints.cs`, DTOs em `Contracts/PostContracts.cs` / `CommentContracts.cs` / `PagedResponse<T>`)
Todos seguem o padrão de `UsersEndpoints.cs`: `MapGroup`, `WithName`/`WithTags`, `TypedResults` e Problem Details.

| Método e rota | Auth | Resposta |
|---|---|---|
| `GET /api/v1/posts?q=&tags=react&tags=css&sort=-createdAt\|-likes&page=1&pageSize=12` | anônimo | `200 PagedResponse<PostSummaryResponse>` (`items, page, pageSize, totalCount`) |
| `GET /api/v1/posts/{postId}` | anônimo | `200 PostDetailsResponse` (com `code`) / `404` |
| `POST /api/v1/posts` (multipart: `title`, `description`, `code?`, `tags[]`, `thumbnail?`) | ✔ | `201` + `Location` / `400` |
| `PUT /api/v1/posts/{postId}/likes/me` | ✔ | `204` (idempotente) / `404` |
| `DELETE /api/v1/posts/{postId}/likes/me` | ✔ | `204` (idempotente) / `404` |
| `GET /api/v1/posts/{postId}/comments?page=&pageSize=` | anônimo | `200 PagedResponse<CommentResponse>` (raízes, com `replies[]`) |
| `POST /api/v1/posts/{postId}/comments` (`body`, `parentId?`) | ✔ | `201` + `Location` / `400` / `404`. Se `parentId` apontar para uma resposta, o comentário vira resposta da raiz dela (1 nível, como no Figma) |
| `GET /api/v1/tags?sort=-postCount&pageSize=10` | anônimo | `200 PagedResponse<TagResponse>` (sugestões de filtro do feed) |

- `PostSummaryResponse`: `id, title, description, thumbnailUrl?, tags[], author {id, name, handle}, likesCount, commentsCount, likedByMe, createdAt`.
- `handle` é derivado do nome (minúsculas, sem acento, espaços viram `.`) e serve só para exibição (`@julio`). Assim não muda o cadastro.
- `likedByMe` lê o `sub` quando há token. Os endpoints anônimos já autenticam via `UseAuthentication`, então basta não exigir autorização.
- `POST /posts` usa `.DisableAntiforgery()`, com um comentário explicando o motivo: a autenticação é Bearer, sem cookies, então não há risco de CSRF. A validação usa DataAnnotations no `[FromForm]` record. As tags são normalizadas, sem duplicatas, de 1 a 5, com até 40 caracteres cada.
- Atualizar o `Api.http`: listar, buscar, detalhar, criar (multipart), curtir/descurtir e comentar/responder.

### 6. Seed de desenvolvimento (`Data/DevDataSeeder.cs`)
- Roda em `Program.cs` logo após o `MigrateAsync`, só em Development e quando `Seed:Enabled` = `true` em `appsettings.Development.json`. É idempotente: não faz nada se já existe algum post.
- Cria 6 usuários (`julio`, `marcia`, `gabriel_luz`, `marcela.lins`…, senha `segredo123`, via `PasswordHasher<User>`), cerca de 24 posts em pt-BR, 12 tags (React, Front-end, Acessibilidade, CSS, .NET…), snippets de código, likes e comentários com respostas (os textos do Figma).
- Usa `Random` com semente fixa, para o resultado ser reproduzível.
- **Thumbnails**: as 6 imagens "Code editor" do Figma são baixadas para `apps/api/wwwroot/media/seed/post-1..6.png` (versionadas). Cerca de 1/3 dos posts fica com `ThumbnailUrl = null` e um ou dois com URL quebrada, para exercitar o placeholder.

---

## Frontend (`apps/web`)

### 7. Tokens, proxy e camada de API
- `index.css` `@theme`: `--shadow-editor: 0 16px 24px 0 rgb(0 0 0 / 0.24)` (o `$editor-shadow` do Figma) e `--font-mono` (Roboto Mono do Figma → `@fontsource/roboto-mono/latin-400.css`). A paleta não muda: o fundo dos comentários é `bg-input`, o texto é `text-card` e o item ativo do menu usa `text-offwhite`, o mais próximo do `#FFF`. O `#848484` do card de detalhes vira `bg-input`.
- `vite.config.ts`: proxy de `/media` para a API.
- `src/api/`:
  - `posts.ts` (`listPosts`, `getPost`, `createPost` com `FormData`, `likePost`, `unlikePost`), `comments.ts` (`listComments`, `createComment`) e `tags.ts` (`listTags`).
  - Tipos novos em `types.ts`, todos exportados pelo barrel.
  - Teste em `endpoints.test.ts` com `mockApi`.
- **Sessão**: `src/session/SessionProvider.tsx` + `useSession()` (`{ user, authenticated, logout(), refresh() }`). Ele busca `getCurrentUser` quando há token e é montado em `main.tsx`. Os pages consomem a sessão e passam props para templates e organisms, que continuam sem estado global.

### 8. Componentes novos (Atomic Design; cada um com `*.test.tsx` e `index.ts`)
**atoms**
- `Icon` (estender): `search`, `close`, `code`, `share`, `chat`, `feed`, `account`, `info`, `logout`, `upload`, `delete`, `publish`. São paths do Material Icons, já que o Figma usa essa fonte.
- `Button` (estender): variantes `outline` (borda e texto `primary`: "Publicar" do menu, "Descartar") e `ghost` (borda e texto `input`: "Carregar imagem").
- `Tag`: chip com `bg-muted text-card`. Se receber `onRemove`, vira `bg-input` com botão ×. Também aceita `onClick`, para as sugestões.
- `Avatar`: imagem ou iniciais sobre `bg-input` (os usuários ainda não têm foto).
- `PostThumbnail`: moldura `bg-input p-6 rounded-t-lg` com `shadow-editor`. **Placeholder**: quando `src` é vazio ou dispara `onError`, mostra um bloco `bg-card` com o ícone `code` e o texto "Sem imagem", na mesma área, então o layout não "pula".
- `Textarea`: mesmo visual do `Input`.

**molecules**
- `SearchBox` (ícone + `Input`), `Tabs` (`role="tablist"`: Recentes/Populares), `TextareaField` (padrão do `FormField`).
- `ActionCounter`: ícone + contador, `aria-pressed` no like.
- `AuthorBadge`: `Avatar` + `@handle`.
- `MenuItem`: ícone + rótulo, ativo/inativo, link ou botão.
- `CodeBlock`: "Código:" + `<pre>` com `font-mono`.
- `CommentItem` e `CommentForm`.

**organisms**
- `PostCard`, usado no feed e nos detalhes: `variant="feed"` (título `text-lg`, card inteiro linkando para `/posts/:id`) e `variant="details"` (título `text-xl`, thumbnail `h-80`). Composição: `PostThumbnail` + título, descrição, tags + `ActionCounter`s (curtir, compartilhar, comentar) + `AuthorBadge`.
  - **Deslogado**: curtir e comentar levam para `/login` com `state.from` (rótulo "Entre para curtir"). Compartilhar sempre funciona: usa `navigator.share` e, se não houver, copia o link.
- `FeedFilters`: `SearchBox` + tags ativas (removíveis) + sugestões + "Limpar tudo" + `Tabs`.
- `CommentSection`: título "Comentários", threads com "Ver/Ocultar respostas" e "Responder", formulário inline. Deslogado: "Entre para comentar".
- `PostForm` (Publicar): preview com `PostThumbnail` (object URL), "Carregar imagem" (input file oculto, png/jpg/webp, até 2 MB), nome do arquivo + ×, campos Nome do projeto, Descrição e Código, Tags (Enter adiciona um chip), botões Descartar e Publicar.
- `AppMenu`, responsivo:
  - `lg+`: sidebar `bg-card` de 177px com logo, botão Publicar e itens.
  - abaixo de `lg`: barra superior (logo + Publicar) e barra inferior fixa (itens), como no tablet/mobile do Figma.
  - Itens: Feed, Perfil e Sobre nós (os dois últimos com `aria-disabled` e "Em breve"), mais **Login/Sair** conforme a prop `authenticated`. Sair chama `onLogout`; Login é um link para `/login`.

**templates**
- `AppLayout` (`menu` + `children`): grid `max-w-[1200px]` com sidebar e conteúdo `max-w-[996px]`, `py-14`. Feed, Detalhes e Publicar usam o mesmo layout. Ele recebe `authenticated`, `onLogout` e `activeItem`.

**pages**
- `FeedPage` (`/`): estado na URL (`?q=&tags=&sort=`). Busca com debounce de 300 ms, sugestões via `listTags`, grid `md:grid-cols-2` de `PostCard`s, botão "Carregar mais" (paginação), estados de carregando, vazio ("Nenhum post encontrado") e erro. O like é otimista, com rollback se falhar.
- `PostDetailsPage` (`/posts/:postId`): `PostCard variant="details"` + `CodeBlock` + `CommentSection`. `404` mostra "Post não encontrado".
- `NewPostPage` (`/publicar`): protegida (sem sessão, vai para `/login`). Envia o `createPost` e navega para `/posts/:id`. Os erros de campo vêm de `toApiError().fieldErrors`.

### 9. Rotas e ajustes no que já existe
- `App.tsx`: `/` Feed, `/posts/:postId`, `/publicar`, `/login`, `/cadastro`, `*` → `/`. Com sessão, `/login` e `/cadastro` vão para `/`.
- `LoginPage`/`RegisterPage`: navegam para `location.state.from ?? '/'` e chamam `session.refresh()`.
- Remover `components/pages/HomePage/*`. Atualizar `App.test.tsx`, `src/test/a11y.test.tsx` e `e2e/a11y.spec.ts` (rotas novas).
- Atualizar `CLAUDE.md`: endpoints, rotas, `db:rebuild`/FTS, seed, `wwwroot/media`, tokens `shadow-editor` e `font-mono`, e a camada `session/`.

---

## Verificação
1. `pnpm db:rebuild` e depois `pnpm dev:api`. As migrations rodam e o seed cria os posts. No container, `SELECT FULLTEXTSERVICEPROPERTY('IsFullTextInstalled')` deve retornar 1.
2. Rodar o `Api.http` (ou o Swagger em `/swagger`):
   - listagem paginada e `sort=-likes`
   - `q=reac` encontra "React" (prefixo full-text)
   - filtro `tags`
   - `401` ao curtir ou comentar sem token
   - `PUT`/`DELETE likes/me` repetidos → `204`
   - upload inválido (`.txt` ou > 2 MB) → `400`
   - `parentId` de outro post → `400`/`404`
3. `pnpm test`, `pnpm lint` e `pnpm build` passam. Cada componente novo tem teste: render, variantes, interações, placeholder no `onError` e os comportamentos logado e deslogado.
4. `pnpm dev`, testando no navegador em 1920, 768 e 360 contra os prints do Figma:
   - feed anônimo com placeholder nos posts sem imagem
   - busca e tags atualizam a URL
   - curtir deslogado leva ao login e, depois do login, volta
   - o menu alterna entre Login e Sair
   - publicar com imagem
   - comentar e responder
5. `pnpm test:a11y` (axe) nas rotas novas.

## Commits (Conventional Commits, separados por app)
`build(repo): add sql server image with full-text search` → `feat(api): add posts, tags, likes and comments models` → `feat(api): add posts endpoints with full-text search` → `feat(api): seed mock posts in development` → `feat(web): add feed, post details and new post pages` → `docs(repo): document feed and posts`.
