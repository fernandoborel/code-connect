# CLAUDE.md

Este arquivo orienta o Claude Code (claude.ai/code) ao trabalhar com o código deste repositório.

## Visão geral

Monorepo pnpm (`pnpm-workspace.yaml` → `apps/*`) com dois apps:

- `apps/web` — frontend React 19 + TypeScript + Vite, com lint pelo Oxlint (não ESLint).
- `apps/api` — API mínima em ASP.NET Core para **.NET 10** (`Api.csproj`). Também tem um `package.json` cujos scripts apenas encapsulam comandos da CLI `dotnet`, para que o pnpm controle a API junto com o app web.

## Comandos

Execute a partir da raiz do repositório (requer pnpm, o SDK do .NET 10 e Docker):

| Tarefa | Comando |
|---|---|
| Subir / parar o SQL Server (Docker) | `pnpm db:up` / `pnpm db:down` |
| Reconstruir a imagem do SQL Server (com Full-Text Search) | `pnpm db:rebuild` |
| Rodar os dois apps (em paralelo) | `pnpm dev` (rode `pnpm db:up` antes) |
| Só o web (servidor de dev do Vite) | `pnpm dev:web` |
| Só a API (`dotnet watch run`) | `pnpm dev:api` |
| Build de tudo | `pnpm build` (web: `tsc -b && vite build`; api: `dotnet build`) |
| Lint (só web) | `pnpm lint` |
| Testes (só web) | `pnpm test` (Vitest em modo `run`) |
| Qualquer script de um app | `pnpm web <script>` / `pnpm api <script>` (ex.: `pnpm web preview`, `pnpm api restore`) |

Para rodar um único arquivo/pasta de testes: `pnpm web test src/components/atoms/Button`. Cobertura: `pnpm web test:coverage`. A API ainda não tem testes.

Nova migration do EF Core (a partir de `apps/api`): `dotnet tool restore` (uma vez) e depois `dotnet ef migrations add <Nome> -o Data/Migrations`.

## Notas de arquitetura

- **Endpoints da API** usam minimal APIs (sem controllers), organizados por recurso em `apps/api/Endpoints/*Endpoints.cs` (`MapUsersEndpoints`, `MapAuthEndpoints`, `MapPostsEndpoints`, `MapTagsEndpoints`, `MapProfilesEndpoints`) e registrados em `Program.cs`. DTOs ficam em `Contracts/`. Endpoints atuais:
  - `POST /api/v1/users` — cadastro (`name`, `email`, `password`) → `201` + `Location`; `409` se o email já existe.
  - `POST /api/v1/auth/tokens` — login → `200` com `{ accessToken, tokenType, expiresIn }`; `401` se as credenciais forem inválidas.
  - `GET /api/v1/users/me` — usuário autenticado (`.RequireAuthorization()`), com `handle`, `bio` e `avatarUrl`.
  - `PUT /api/v1/users/me/profile` (auth, JSON `name`, `handle`, `bio?` ≤ 300) → `200` com `ProfileResponse`; `400` se o handle for inválido ou reservado (`UserHandle.Reserved`: `editar`, `me`…); `409` se já estiver em uso (Problem Details com `errors.handle`).
  - `PUT /api/v1/users/me/avatar` (auth, multipart `avatar`, mesmas regras da thumbnail) → `200 { avatarUrl }`, apagando o arquivo anterior (só em `/media/uploads`); `DELETE /api/v1/users/me/avatar` → `204`.
  - `GET /api/v1/profiles/{handle}` — perfil público (`ProfileResponse`: dados + `postsCount` e `connectionsCount`, sem email) → `404` se não existe. **Conexões** = pessoas distintas que curtiram ou comentaram posts do usuário (não há follows; o botão Seguir é só visual).
  - `GET /api/v1/posts?q=&tags=a&tags=b&sort=-createdAt|-likes&page=&pageSize=` — feed público paginado (`PagedResponse<PostSummaryResponse>`, `pageSize` ≤ 50). `q` é busca full-text (prefixo, até 8 termos, sanitizada por `Posts/FullTextQuery.cs`) em título/descrição/código **ou** prefixo de tag; `tags` filtra com AND. `authorId`, `likedBy` e `sharedBy` (Guid) filtram pelas abas do perfil (posts do autor, curtidos ou compartilhados pelo usuário). `likedByMe`/`sharedByMe` vêm do token, se houver.
  - `GET /api/v1/posts/{postId}` — detalhes (com `code`) → `404` se não existe.
  - `POST /api/v1/posts` (auth, `multipart/form-data`: `title`, `description`, `code?`, `tags` 1–5, `thumbnail?` png/jpeg/webp ≤ 2 MB validado por *magic bytes*) → `201` + `Location`. Usa `.DisableAntiforgery()` (auth Bearer, sem cookies).
  - `PUT` / `DELETE /api/v1/posts/{postId}/likes/me` (auth) — curtir/descurtir, idempotentes → `204`.
  - `PUT` / `DELETE /api/v1/posts/{postId}/shares/me` (auth) — registra/remove o compartilhamento, idempotentes → `204` (o front registra após compartilhar com sessão).
  - `GET /api/v1/posts/{postId}/comments` (público, raízes paginadas com `replies[]`) e `POST` (auth, `body`, `parentId?`) → `201`. Respostas têm 1 nível: responder a uma resposta anexa à raiz dela.
  - `GET /api/v1/tags?pageSize=` — tags mais usadas (sugestões de filtro do feed).
- **Autenticação**: JWT Bearer no padrão do ASP.NET Core (`AddAuthentication().AddJwtBearer()` + `AddAuthorization()`). Tokens emitidos por `Auth/TokenService.cs` (HMAC-SHA256, claims `sub`/`email`/`name`, `MapInboundClaims = false`). Config na seção `Jwt` (`Issuer`, `Audience`, `ExpirationMinutes` em `appsettings.json`; `SigningKey` ≥ 32 caracteres só em `appsettings.Development.json` — em outros ambientes deve vir de variável de ambiente `Jwt__SigningKey`; a API não sobe sem ela). Senhas com `PasswordHasher<User>`.
- **Persistência**: SQL Server 2022 em Docker (`docker-compose.yaml` na raiz → `localhost:1434`, usuário `sa`, volume `sqlserver-data`) acessado por EF Core. A imagem é construída a partir de `docker/sqlserver/Dockerfile`, que instala o `mssql-server-fts` (Full-Text Search); após mudar o Dockerfile, rode `pnpm db:rebuild`. `Data/AppDbContext.cs` mapeia `Users` (índice único em `NormalizedEmail`, gerado com `User.NormalizeEmail`; `Handle` único `^[a-z0-9._]{3,30}$`, `Bio` e `AvatarUrl` opcionais), `Posts` (contadores desnormalizados `LikesCount`/`CommentsCount`/`SharesCount`), `Tags` (único em `NormalizedName`), `PostTags`, `PostLikes` e `PostShares` (PK `(PostId, UserId)`) e `Comments` (`ParentId` para respostas); o índice full-text de `Posts` é criado por SQL na migration `AddPostsFullTextIndex` (`suppressTransaction: true`; falha com mensagem clara se o FTS não estiver instalado); migrations em `Data/Migrations/`. `Users/SqlUserRepository.cs` (scoped) implementa `IUserRepository` (assíncrono) e converte a violação do índice único (erros 2601/2627) em `false` → `409`. No cadastro, o handle é gerado do nome por `Users/UserHandle.cs` (`julio`, `julio2`…); a migration `AddUserProfiles` faz o backfill dos usuários antigos. A connection string é `ConnectionStrings:Default`: fica em `appsettings.Development.json` e, nos outros ambientes, vem de `ConnectionStrings__Default` (a API não sobe sem ela). Em Development, as migrations pendentes são aplicadas na inicialização (`MigrateAsync` em `Program.cs`); nos outros ambientes, aplique-as no deploy.
- **Seed de desenvolvimento**: `Data/DevDataSeeder.cs` roda após as migrations quando `Seed:Enabled` (`true` em `appsettings.Development.json`) e só se ainda não houver posts. Cria 6 usuários (ex.: `julio@codeconnect.dev`, senha `segredo123`), 24 posts, tags, curtidas e comentários. Cerca de 1/3 dos posts fica sem thumbnail e dois apontam para uma imagem inexistente, para exercitar o placeholder do front. Os usuários têm handle e bio, e o Julio tem foto (`media/seed/avatar-julio.png`). Mesmo com posts já existentes, `EnsureProfilesAsync` preenche bio/foto de quem está sem bio e `EnsureSharesAsync` cria compartilhamentos se `PostShares` estiver vazia.
- **Imagens**: `app.UseStaticFiles()` serve `wwwroot/`. As imagens do seed ficam em `wwwroot/media/seed/` (versionadas); os uploads vão para `wwwroot/media/uploads/` (`Media/LocalImageStorage.cs`, ignorado no git).
- **Validação**: `builder.Services.AddValidation()` (nativo do .NET 10) com DataAnnotations nos records de request → `400` ValidationProblem automático; as chaves de `errors` são convertidas para camelCase em `AddProblemDetails`.
- **Portas da API** (de `Properties/launchSettings.json`): `http://localhost:5251` por padrão; o perfil `https` adiciona `https://localhost:7061`. `app.UseHttpsRedirection()` está habilitado.
- **OpenAPI/Swagger** só é mapeado no ambiente Development: especificação em `/openapi/v1.json`, Swagger UI em `/swagger`. `OpenApi/BearerSecuritySchemeTransformer.cs` registra o esquema Bearer (botão **Authorize**) e o aplica só aos endpoints com autorização — usa Microsoft.OpenApi v2 (namespace `Microsoft.OpenApi`). `apps/api/Api.http` contém o fluxo cadastro → login → `/users/me` e exemplos de posts, curtidas, comentários e tags.
- **Ligação Web ↔ API**: em dev, o Vite encaminha `/api` e `/media` para `http://localhost:5251` (`server.proxy` em `vite.config.ts`), por isso a API não tem CORS. O web fala com a API só via **axios**, na camada `apps/web/src/api/` (fora de `components/`):
  - `client.ts` — instância `api` (`baseURL` = `VITE_API_URL` ou `/api/v1`); interceptor anexa `Authorization: Bearer` e limpa o token em `401` de requisição autenticada.
  - `auth.ts` (`login`), `users.ts` (`registerUser`, `getCurrentUser`, `updateProfile`, `uploadAvatar`, `removeAvatar`), `profiles.ts` (`getProfile`), `posts.ts` (`listPosts`, `getPost`, `createPost` com `FormData`, `likePost`, `unlikePost`, `sharePost`), `comments.ts`, `tags.ts`, `types.ts` (espelha `Contracts/*.cs`).
  - `errors.ts` — `toApiError` normaliza `AxiosError` + Problem Details em `{ status, title, detail, fieldErrors }`.
  - `tokenStorage.ts` — JWT em `localStorage` ("Lembrar-me") ou `sessionStorage`.
  - Importe sempre do barrel `src/api` (`import { login } from '../../../api'`); só `pages/` (e `App.tsx`) usam a API. Nos testes, faça `vi.mock` parcial do barrel (ver `LoginPage.test.tsx`) ou use `mockApi`/`httpError` de `src/api/testAdapter.ts`.
- **Sessão do web**: `src/session/` — `SessionProvider` (montado em `main.tsx`) guarda o token, busca `/users/me` e expõe `useSession()` → `{ user, authenticated, refresh(), logout() }`. `refresh()` recarrega o usuário (use após editar o perfil). Só `pages/` (e `App.tsx`) usam `useSession`; templates e organisms recebem `authenticated`/`onLogout` por props.
- **Roteamento do web**: `react-router`. `BrowserRouter` em `main.tsx`, rotas em `App.tsx`: `/` → Feed (público), `/posts/:postId` → detalhes (público), `/publicar` → novo post (exige sessão; sem ela vai para `/login` com `state.from`), `/perfil` → redireciona para `/perfil/{handle}` do usuário logado, `/perfil/editar` → edição do perfil (exige sessão), `/perfil/:handle` → perfil público (aba em `?aba=projetos|aprovados|compartilhados`), `/sobre` → página institucional estática (pública), `/login`, `/cadastro`, demais → `/`. Com sessão, `/login` e `/cadastro` redirecionam para `state.from` (validado por `pages/redirectTarget.ts`) ou `/`. Ações que exigem login (curtir, comentar) mandam para `/login` com `state.from`, para voltar depois. Feed, detalhes, publicar, perfil e sobre usam o template `AppLayout` (menu `AppMenu` com Login/Sair conforme a sessão). Filtros do feed ficam na URL (`?q=&tags=&sort=-likes`). Links internos usam `TextLink` com a prop `to`.
- **Config TypeScript do web** (`tsconfig.app.json`) é rígida com variáveis/parâmetros não usados e usa `verbatimModuleSyntax` + `erasableSyntaxOnly` — use `import type` para imports só de tipo e evite enums/namespaces/parameter properties. `pnpm build` roda `tsc -b`, então erros de tipo quebram o build.

## Convenções do frontend (`apps/web`)

**Atomic Design** — organize os componentes em `src/components/` por nível:

- `atoms/` — blocos mínimos, sem dependência de outros componentes (Button, Input, Label, Icon).
- `molecules/` — pequenos grupos de atoms que trabalham juntos (FormField = Label + Input + texto de erro).
- `organisms/` — seções maiores feitas de molecules/atoms (Header, LoginForm, ProductList).
- `templates/` — layouts de página que posicionam organisms; sem dados reais, só estrutura/slots.
- `pages/` — templates preenchidos com dados reais; o único nível que busca dados ou conversa com a API.

Um componente só pode importar do próprio nível ou de níveis inferiores (nunca para cima). Mantenha cada componente em sua própria pasta (ex.: `atoms/Button/Button.tsx`, `Button.test.tsx`, `index.ts`).

**Tailwind CSS** — estilize com classes utilitárias do Tailwind (v4, via plugin `@tailwindcss/vite`). Não crie arquivos `.css` por componente. Os tokens de design (cores, as fontes Prompt e `font-mono` — Roboto Mono, para código — e a sombra `shadow-editor` das thumbnails) ficam no bloco `@theme` de `src/index.css`.

### Cores

Use **somente** os tokens da paleta do projeto (`bg-card`, `text-offwhite`, `border-input`, `ring-danger`…):

| Token | Hex | Nome no Figma | Uso |
|---|---|---|---|
| `page` | `#00090E` | Grafite | Fundo da página, borda do card |
| `card` | `#171D1F` | Cinza Escuro | Fundo do card; texto dentro dos inputs |
| `input` | `#888888` | Cinza médio | Fundo dos inputs; borda e texto do checkbox |
| `primary` | `#81FE88` | Verde destaque | Botão principal, links de destaque, foco, check |
| `offwhite` | `#E1E1E1` | Offwhite | Títulos, labels e textos gerais |
| `ink` | `#132E35` | Verde petróleo | Texto sobre `primary` (botões) |
| `muted` | `#BCBCBC` | — | Linhas do divisor; fundo das tags e do avatar |
| `danger` | `#F87171` | — | Mensagens e destaque de erro de validação |

- Nunca use hexadecimais em classes (`bg-[#171d1f]`), em `style` inline, nem a paleta padrão do Tailwind (`red-400`, `gray-500`…).
- Opacidade usa o modificador sobre o token (`bg-card/70`), não uma cor nova.
- Se o Figma trouxer uma cor que não está na tabela, adicione um token `--color-<nome>` ao `@theme` (com nome semântico) e atualize esta tabela antes de usá-la.

### Tamanhos de fonte

Use os tokens padrão do Tailwind, escolhendo o **mais próximo** do valor do Figma — nunca tamanhos arbitrários (`text-[15px]`). Mapeamento dos estilos de texto do Figma:

| Estilo no Figma | Figma | Classe |
|---|---|---|
| Subtitle Large Semibold | 31px | `text-3xl font-semibold` (30px) |
| Subtitle Semibold | 26px | `text-2xl font-semibold` (24px) |
| Paragraph Large | 22px | `text-xl` (20px) |
| Paragraph / Paragraph Semibold | 18px | `text-lg` (18px) / `text-lg font-semibold` |
| Paragraph Small | 15px | `text-base` (16px) |
| Label | 12.5px | `text-xs` (12px) |

- Em caso de empate entre dois tokens, escolha o que preserva a hierarquia visual (ex.: 22px → `text-xl`, para o subtítulo não ficar igual ao título de 24px no mobile).
- Tamanho responsivo usa breakpoints com tokens (`text-2xl lg:text-3xl`), nunca valores arbitrários.
- A altura de linha do Figma é 1.5: quando o token padrão diferir, use o modificador `/normal` (`text-xl/normal`).

**Componentes reutilizáveis** — antes de criar um componente, procure um existente. `Button` tem `variant` (`primary`, `outline`, `outline-card`, `ghost`) e `size` (`md`, `sm`): use as props em vez de sobrescrever padding/tamanho por `className`. `PostThumbnail` já resolve o placeholder (sem `src` ou imagem quebrada); `Avatar` cai nas iniciais e tem a variante `profile` (avatar grande). `TextLink` tem a variante `button-ghost` (link com cara de botão contornado). Para escolher imagem (tipo/tamanho, preview, remover) use a molécula `ImagePicker` (usada por `PostForm` e `ProfileForm`). Para estado carregado por uma chave (busca, id), use `src/hooks/useKeyedState` em vez de `setState` dentro de efeitos.

**Assets do Figma** — imagens e SVGs exportados do Figma ficam em `apps/web/public/` (ex.: `banner-*.png`, `logo/`, `symbol/`); imagens de conteúdo (thumbnails do seed) ficam na API, em `apps/api/wwwroot/media/seed/`. Nunca referencie URLs temporárias `figma.com/api/mcp/asset` no código.

**Testes são obrigatórios** — todo componente deve ter um `*.test.tsx` co-localizado cobrindo renderização, variantes/props e interações do usuário; componente sem teste não está pronto. Use Vitest + React Testing Library (`@testing-library/react`, `@testing-library/user-event`, `jsdom`) com cobertura via `@vitest/coverage-v8`. Componentes que usam `TextLink` com `to` (ou outro recurso do router) precisam ser renderizados dentro de um `MemoryRouter` nos testes.

## Convenções do backend (`apps/api`) — REST

Todos os endpoints devem seguir os princípios REST:

- **Recursos, não ações**: URIs são substantivos no plural, em kebab-case minúsculo, hierárquicas para relacionamentos (`/api/v1/users/{userId}/orders`). Nada de verbos no caminho (`/getUsers`, `/createOrder` estão errados).
- **Métodos HTTP pela semântica**: `GET` leitura (seguro, idempotente), `POST` criação, `PUT` substituição completa (idempotente), `PATCH` atualização parcial, `DELETE` remoção (idempotente).
- **Status codes**: `200 OK`, `201 Created` com header `Location` (use `Results.Created`/`TypedResults.Created`), `204 No Content` para exclusões/atualizações bem-sucedidas sem corpo, `400` erros de validação, `401`/`403` autenticação/autorização, `404` não encontrado, `409` conflito, `422` quando aplicável, `500` só para erros não tratados.
- **Erros** usam o formato Problem Details da RFC 9457 (`builder.Services.AddProblemDetails()`, `Results.Problem` / `Results.ValidationProblem`) — nunca corpos de erro improvisados.
- **Sem estado (stateless)**: cada requisição carrega tudo o que precisa (ex.: token de autenticação); nada de estado de sessão no servidor.
- **Versionamento** por prefixo na URL (`/api/v1/...`); agrupe endpoints com `app.MapGroup("/api/v1/<recurso>")`.
- **Coleções** suportam paginação, filtro e ordenação via query string (`?page=1&pageSize=20&sort=-createdAt`); nunca retorne listas sem limite.
- **Representações**: JSON com propriedades em camelCase; exponha DTOs (records de request/response), nunca entidades de domínio/persistência diretamente.
- Todo endpoint recebe `.WithName(...)`, `.WithTags(...)` e declara suas respostas (`.Produces<T>(...)`, `.ProducesProblem(...)`) ou usa `TypedResults`, para que o documento OpenAPI fique correto. Mantenha o `Api.http` atualizado com requisições de exemplo.
- À medida que os endpoints crescerem, tire-os do `Program.cs` e mova para métodos de extensão por recurso (ex.: `Endpoints/UsersEndpoints.cs` com `MapUsersEndpoints(this IEndpointRouteBuilder)`).

Use `Endpoints/UsersEndpoints.cs`, `Endpoints/AuthEndpoints.cs` e `Endpoints/PostsEndpoints.cs` (paginação com `[AsParameters]`, multipart com `[FromForm]`, sub-recursos `likes/me` e `comments`) como referência para novos recursos.

## Git — Conventional Commits (os dois apps)

Todos os commits seguem o [Conventional Commits](https://www.conventionalcommits.org/):

```
<tipo>(<escopo>): <descrição>

[corpo opcional]

[rodapé(s) opcional(is)]
```

- **tipos**: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- **escopo**: o app afetado — `web` ou `api` (use `repo` ou omita para mudanças na raiz). Exemplo: `feat(web): add Button atom`, `fix(api): return 404 for unknown user`.
- Descrição no imperativo, minúscula, sem ponto final, ≤ 72 caracteres.
- Breaking changes: `!` depois do tipo/escopo (`feat(api)!: ...`) e/ou um rodapé `BREAKING CHANGE:`.
- Mantenha os commits restritos a um app quando possível; não misture mudanças de `web` e `api` no mesmo commit, a menos que sejam uma única mudança lógica.
