# Página de perfil (web + api)

## Contexto
O menu já mostra "Perfil", mas o item está desabilitado e não existe perfil no back-end: `User` só tem `Name`/`Email`, e o `@handle` é derivado do nome em tempo de exibição (`Users/UserHandle.cs`, não único). O link enviado aponta para "Detalhes Página" (155:3194). Combinamos usar o frame **Perfil** do mesmo arquivo `iTYdDyMG48iKa36Rh4nhXn`: `155:3150` (desktop), `173:2644` (tablet 768) e `182:3226` (mobile 360). O layout tem:
- avatar grande, `@handle` + botão **Seguir**, nome (verde), bio e "N Projetos · N Conexões";
- divisor;
- abas **Meus projetos / Aprovados / Compartilhados** com grid de `PostCard`s (2 colunas no desktop, 1 no tablet/mobile; no mobile o avatar fica centralizado acima).

Decisões tomadas com você:
- **Seguir/Conexões: só exibir.** O botão Seguir fica desabilitado ("Em breve") e não há tabela de follows. **Conexões** = nº de pessoas distintas que curtiram ou comentaram posts do usuário, calculado sem modelo novo (*proposta minha: se preferir outro critério, ajuste na aprovação*).
- **3 abas com dados reais.** Aprovados = posts que o usuário curtiu. Compartilhados = nova tabela `PostShares`, e o compartilhar passa a registrar o evento.
- **Edição de nome, @handle, bio e foto.** `Handle` vira coluna única persistida e o avatar é enviado por upload para a API.

---

## Backend (`apps/api`)

### 1. Modelo e migration `AddUserProfiles`
- `Users/User.cs`:
  - `Name` passa de `init` para `set`.
  - Campos novos: `Handle` (≤ 30, `^[a-z0-9._]{3,30}$`, índice único), `Bio` (≤ 300, nullable) e `AvatarUrl` (≤ 300, nullable).
  - Constantes de tamanho no mesmo estilo de `Post`.
- `Users/UserHandle.cs`:
  - `From(name)` continua gerando o candidato a partir do nome.
  - Novo `Normalize`/`IsValid` com uma lista de reservados (`editar`, `me`, …), porque `/perfil/editar` é rota.
  - No cadastro, `SqlUserRepository.TryAddAsync` gera um handle único: tenta o candidato e, se colidir, `julio2`, `julio3`…
- `Posts/PostShare.cs`: PK `(PostId, UserId)` + `CreatedAt`, igual a `PostLike`. `Post` ganha o contador desnormalizado `SharesCount`.
- `Data/AppDbContext.cs`: configuração dos campos novos e de `PostShares` (cascade por post, restrict por usuário). Índices novos:
  - `Posts(AuthorId, CreatedAt)`;
  - `PostLikes(UserId, CreatedAt)`;
  - `PostShares(UserId, CreatedAt)`.
- Migration `AddUserProfiles` (`dotnet ef migrations add AddUserProfiles -o Data/Migrations`). O backfill do `Handle` dos usuários existentes vai antes do índice único, via `migrationBuilder.Sql`:
  - remove acentos com `CAST(Name AS varchar(100)) COLLATE SQL_Latin1_General_CP1253_CI_AI`, depois aplica `LOWER` e troca espaço por `.`;
  - desempata com `ROW_NUMBER()` (sufixo numérico).
  - A coluna é criada como nullable, preenchida e depois alterada para `NOT NULL`.

### 2. Contratos (`Contracts/UserContracts.cs`, `Contracts/PostContracts.cs`)
- `UserResponse` (`/users/me`) ganha `handle`, `bio` e `avatarUrl`.
- `ProfileResponse`: `id, name, handle, bio, avatarUrl, postsCount, connectionsCount, createdAt`. Não expõe email.
- `UpdateProfileRequest`: `name` (obrigatório, ≤ 100), `handle` (regex) e `bio?` (≤ 300). Validação por DataAnnotations, como os demais requests.
- `AuthorResponse`:
  - ganha `avatarUrl`;
  - `handle` passa a vir da coluna; `AuthorResponse.From` muda de assinatura, e as projeções em `SqlPostRepository` (≈ linhas 52, 73, 251, 260) e nos comentários são ajustadas.
- `PostSummaryResponse` ganha `sharesCount` e `sharedByMe`.
- `PostListQuery` ganha os filtros `authorId`, `likedBy` e `sharedBy` (Guid?). `PostSearch` recebe os três, e `SqlPostRepository.SearchAsync` aplica cada um como `Where`. A ordenação e a paginação continuam as mesmas.

### 3. Endpoints
Seguem o padrão de `Endpoints/UsersEndpoints.cs`/`PostsEndpoints.cs`: `WithName`/`WithTags`, `TypedResults` e Problem Details.

| Método e rota | Auth | Resposta |
|---|---|---|
| `GET /api/v1/profiles/{handle}` (novo `Endpoints/ProfilesEndpoints.cs`) | anônimo | `200 ProfileResponse` / `404` |
| `PUT /api/v1/users/me/profile` (JSON) | ✔ | `200 ProfileResponse` / `400` / `409` (handle em uso: violação 2601/2627, como no email) |
| `PUT /api/v1/users/me/avatar` (multipart `avatar`) | ✔ | `200 { avatarUrl }` / `400`. Reaproveita `IImageStorage.SaveAsync` e apaga o avatar anterior com `Delete`. Usa `.DisableAntiforgery()`, como `CreatePost` |
| `DELETE /api/v1/users/me/avatar` | ✔ | `204` |
| `GET /api/v1/posts?authorId=\|likedBy=\|sharedBy=` | anônimo | o mesmo `PagedResponse<PostSummaryResponse>` |
| `PUT` / `DELETE /api/v1/posts/{postId}/shares/me` | ✔ | `204` idempotente / `404`, mesma lógica dos likes (PK 2627 = já compartilhado; contador atualizado com `ExecuteUpdateAsync` na mesma transação) |

- `IUserRepository` ganha `FindByHandleAsync`, `UpdateProfileAsync` e `UpdateAvatarAsync`, no padrão `ExecuteUpdateAsync` de `UpdatePasswordHashAsync`.
- Os contadores do perfil saem de uma única consulta: `postsCount` é um `COUNT` de `Posts` por autor, e `connectionsCount` é a união distinta de `PostLikes.UserId` e `Comments.AuthorId` nos posts do autor, excluindo o próprio autor.
- Atualizar o `Api.http` com: perfil por handle, editar perfil (incluindo o 409), upload e remoção de avatar, os filtros `authorId`/`likedBy`/`sharedBy` e o compartilhar.

### 4. Seed (`Data/DevDataSeeder.cs`)
- Os usuários do seed ganham bio (em pt-BR). O Julio recebe a foto do Figma (`imgEllipse4`), baixada para `wwwroot/media/seed/avatar-julio.png`; os outros ficam com as iniciais.
- Novo passo idempotente `EnsureProfilesAsync`: preenche bio e avatar dos usuários do seed que estão com `Bio` nulo. Ele roda mesmo com posts já existentes, então bancos antigos também são atualizados.
- Shares mockados, criados só quando a tabela `PostShares` está vazia.

---

## Frontend (`apps/web`)

### 5. Camada de API (`src/api/`)
- `types.ts`:
  - novo `ProfileResponse` e novo `UpdateProfileRequest`;
  - `UserResponse` e `AuthorResponse` ganham `handle`/`bio`/`avatarUrl`;
  - `PostSummaryResponse` ganha `sharesCount` e `sharedByMe`;
  - `PostListParams` ganha `authorId`, `likedBy` e `sharedBy`.
- Novo `profiles.ts`: `getProfile(handle)`.
- `users.ts`: `updateProfile`, `uploadAvatar(file)` (com `FormData`) e `removeAvatar`.
- `posts.ts`: `sharePost`.
- Tudo exportado pelo barrel, com casos em `endpoints.test.ts` via `mockApi`.

### 6. Componentes (reaproveitando o que existe; cada um com `*.test.tsx` e `index.ts`)
**Reuso direto:**
- `PostCard`, `Tabs`, `Button`, `FormField`, `TextareaField`, `TextLink`, `Divider`, `Toast` e `AppLayout`;
- o hook `usePostInteractions`, para curtir e compartilhar;
- `useKeyedState`, para os carregamentos.

**Ajustes em componentes existentes:**
- `atoms/Avatar`: as iniciais escalam com o `size` (hoje são sempre `text-xs`). Com isso, o avatar grande do perfil mostra iniciais legíveis.
- `molecules/AuthorBadge` e `CommentItem`: recebem `avatarUrl`. O `PostCard` repassa `author.avatarUrl`, então `PostCardPost.author` ganha `avatarUrl?`.
- `organisms/PostCard`: o `ActionCounter` de compartilhar passa a mostrar `sharesCount`, como o "12" do Figma.
- `organisms/AppMenu`:
  - `AppMenuItem` ganha `'perfil'`;
  - o item Perfil deixa de ser `disabled`, ganha `to="/perfil"` e fica ativo em `active === 'perfil'`.
- `pages/usePostInteractions.share`: depois de compartilhar com sucesso (`navigator.share` ou cópia do link) e com sessão ativa, chama `sharePost`. Se `!sharedByMe`, faz um patch otimista de `sharesCount`/`sharedByMe` e desfaz se a chamada falhar. Deslogado, o comportamento não muda.
- Extrair de `organisms/PostForm` (linhas ≈ 68-85 e 135-176) a molécula **`molecules/ImagePicker`**:
  - input file oculto + validação png/jpeg/webp ≤ 2 MB (`MAX_IMAGE_BYTES`);
  - preview com object URL;
  - botão "Carregar imagem" (`Button variant="ghost"`, ícone `upload`) + remover.
  - O `PostForm` passa a usar a molécula, sem mudança visual (os testes dele continuam valendo), e o `ProfileForm` também.

**Novos:**
- `molecules/ProfileStats`: "**3** Projetos   **25** Conexões" (`text-lg text-input`, número `font-semibold`, com pluralização).
- `organisms/ProfileHeader`, seguindo o frame `114:959`:
  - avatar `size-32 md:size-48 lg:size-64` (254px no Figma → `size-64`);
  - `@handle` (`text-xl font-semibold text-input`) + ação:
    - visitante vê **Seguir** com `Button variant="ghost" size="sm"` desabilitado e o título "Em breve";
    - dono vê **Editar perfil** com `TextLink variant="button" to="/perfil/editar"`;
  - nome em `text-2xl font-semibold text-primary`, bio em `text-lg/normal text-input`, `ProfileStats` e `Divider` embaixo;
  - responsivo: linha a partir de `md`; abaixo disso, coluna com o avatar centralizado (mobile do Figma).
- `organisms/ProfileForm`: `ImagePicker` circular (preview com `Avatar`), "Nome", "@handle" e "Bio" (`TextareaField` com contador de 300 caracteres), mais os botões **Descartar** e **Salvar**. Erros de campo vêm de `toApiError().fieldErrors`, e o 409 aparece em `handle`.

### 7. Pages e rotas (`App.tsx`)
- `/perfil/:handle` → **`ProfilePage`** (público):
  - busca `getProfile` com `useKeyedState` (chave: handle + sessão);
  - mostra `ProfileHeader` + `Tabs` (`Meus projetos`, que vira "Projetos" quando não é o dono, `Aprovados` e `Compartilhados`);
  - o filtro de cada aba vai para `listPosts`: `authorId`, `likedBy` ou `sharedBy`;
  - a aba fica na URL (`?aba=aprovados`);
  - grid `md:grid-cols-2` de `PostCard`, "Carregar mais" e os estados carregando / vazio (por aba) / erro. `404` mostra "Perfil não encontrado".
  - O padrão de carregamento e paginação é o mesmo do `FeedPage`. Se a duplicação ficar grande, extrair um hook `usePostList(params)` em `pages/` e usá-lo nos dois.
- `/perfil` → **`MyProfilePage`**: com sessão, redireciona para `/perfil/{user.handle}`; sem sessão, vai para `/login` com `state.from`.
- `/perfil/editar` → **`EditProfilePage`** (protegida, mesmo padrão do `NewPostPage`):
  - chama `updateProfile` e, se o avatar mudou, `uploadAvatar`/`removeAvatar`;
  - depois faz `session.refresh()` e navega para `/perfil/{novoHandle}`.
- `AppLayout` recebe `activeItem="perfil"` nas três páginas.
- Atualizar `App.test.tsx`, `src/test/a11y.test.tsx` e `e2e/a11y.spec.ts` com as rotas novas.

### 8. Documentação
`CLAUDE.md`: endpoints novos, campos do usuário (`Handle` único), rotas `/perfil*`, a molécula `ImagePicker` e a tabela `PostShares`. Nenhuma cor nova: o `#FFF` do item ativo continua `text-offwhite`, e o `#BFFFC3` do "Publicar" hover/ativo não entra.

---

## Verificação
1. Com `pnpm db:up` + `pnpm dev:api`, a migration roda no banco existente:
   - os usuários antigos recebem handles únicos (`SELECT Handle FROM Users`);
   - o `EnsureProfilesAsync` preenche as bios.
2. `Api.http` / Swagger:
   - `GET /profiles/julio` → 200 com contadores, e um handle inexistente → 404;
   - `PUT /users/me/profile` com handle de outro usuário → 409, handle `editar` → 400, e sem token → 401;
   - avatar `.txt` ou > 2 MB → 400;
   - os filtros `authorId`/`likedBy`/`sharedBy` retornam os posts certos;
   - `PUT`/`DELETE shares/me` repetidos → 204, com o contador consistente.
3. `pnpm test`, `pnpm lint` e `pnpm build` passam. Os testes novos cobrem:
   - `ProfileHeader` (dono vs visitante, Seguir desabilitado);
   - `ProfileStats`;
   - `ImagePicker` (validação de tipo e tamanho, preview, remover);
   - `ProfileForm` (erros de campo, 409);
   - `ProfilePage` (abas mudam o filtro e a URL, 404, vazio);
   - `EditProfilePage` (redireciona sem sessão);
   - `AppMenu` (Perfil ativo, com link);
   - o share registrando quando logado.
4. Com `pnpm dev`, comparar com os prints do Figma em 1920, 768 e 360:
   - perfil do Julio com foto e de outro usuário com iniciais;
   - trocar de aba;
   - curtir um post e vê-lo em "Aprovados";
   - compartilhar e vê-lo em "Compartilhados";
   - editar nome, handle, bio e foto, com a URL e o menu atualizados.
5. `pnpm test:a11y` nas rotas `/perfil/julio` e `/perfil/editar`.

## Commits (Conventional Commits, separados por app)
1. `feat(api): add user profile fields and post shares`
2. `feat(api): add profile endpoints and post list filters`
3. `feat(api): seed user profiles and shares`
4. `refactor(web): extract ImagePicker from PostForm`
5. `feat(web): add profile page and profile editing`
6. `docs(repo): document user profiles`
