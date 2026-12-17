# Integração Web ↔ API com axios

## Contexto

O frontend (`apps/web`) tem telas de Login e Cadastro que hoje só fazem `console.info` (TODOs em `LoginPage.tsx` e `RegisterPage.tsx`). A API (`apps/api`) já expõe:

- `POST /api/v1/users` (`name`, `email`, `password` ≥ 8) → `201` / `409` (email já existe) / `400` ValidationProblem (chaves camelCase)
- `POST /api/v1/auth/tokens` (`email`, `password`) → `200 { accessToken, tokenType, expiresIn }` / `401` Problem Details
- `GET /api/v1/users/me` (Bearer) → `200 { id, name, email, createdAt }` / `401`

Objetivo: ligar as telas à API usando **axios**, com login real, cadastro com login automático e uma página autenticada `/inicio`.

Decisões tomadas: proxy do Vite (sem CORS), página `/inicio` que chama `/users/me`, cadastro → login automático, campo de login passa a ser "Email".

## 1. Dependência e proxy

- `pnpm web add axios`
- [vite.config.ts](apps/web/vite.config.ts): `server.proxy = { '/api': { target: 'http://localhost:5251', changeOrigin: true } }` (porta do perfil `http` em `launchSettings.json`).
- Nenhuma mudança na API. Atualizar CLAUDE.md: remover a nota "A ligação Web ↔ API ainda não existe" e descrever o proxy + camada `src/api/`.

## 2. Camada de API — `apps/web/src/api/` (fora de `components/`, não é Atomic Design)

- `client.ts` — `axios.create({ baseURL: import.meta.env.VITE_API_URL ?? '/api/v1', headers: JSON })`.
  - Interceptor de request: anexa `Authorization: Bearer <token>` se houver token salvo.
  - Interceptor de response: em `401` numa requisição autenticada, limpa o token (sessão expirada).
- `tokenStorage.ts` — `getToken / setToken(token, remember) / clearToken`. `remember = true` → `localStorage`; senão `sessionStorage` (usa o checkbox "Lembrar-me" que já existe nos dois forms).
- `errors.ts` — `ApiError` normalizado a partir de `AxiosError` + Problem Details (RFC 9457): `{ status, title, detail, fieldErrors?: Record<string, string> }` (pega a 1ª mensagem de cada chave de `errors`). Função `toApiError(err)`; falha de rede → mensagem genérica "Não foi possível conectar ao servidor."
- `auth.ts` — `login({ email, password }): Promise<TokenResponse>`.
- `users.ts` — `registerUser({ name, email, password }): Promise<void>`, `getCurrentUser(): Promise<UserResponse>`.
- `index.ts` — barrel; pages importam de `src/api`.
- `testAdapter.ts` — `mockApi` (adapter falso do axios) e `httpError` para os testes.
- `types.ts` — `TokenResponse`, `UserResponse`, `LoginRequest`, `RegisterUserRequest` espelhando `Contracts/*.cs`.
- Testes co-localizados (`*.test.ts`) mockando com `vi.mock('axios')` ou adaptador; cobrir: header Bearer, limpeza em 401, normalização de erros (400 com `errors`, 401, 409, erro de rede), storage local vs sessão.

## 3. Organisms — receber estado do servidor

[LoginForm.tsx](apps/web/src/components/organisms/LoginForm/LoginForm.tsx) e [RegisterForm.tsx](apps/web/src/components/organisms/RegisterForm/RegisterForm.tsx) ganham props opcionais:

- `submitting?: boolean` → `Button disabled` + `aria-busy` (o `Button` já tem estilos `disabled:`).
- `serverError?: string` → mensagem geral `<p role="alert" className="text-sm text-danger">` acima do botão.
- `fieldErrors?: Partial<Record<campo, string>>` → mesclado aos erros locais no `FormField.error` (erro local tem prioridade; erro do servidor some ao editar o campo — simples: usar erros do servidor só quando não há erro local).
- `onSubmit` passa a aceitar `void | Promise<void>`.

LoginForm: `identifier` → `email` (label "Email", `type="email"`, `autoComplete="email"`, placeholder "Digite seu email", validação com o mesmo `EMAIL_PATTERN` do RegisterForm).
RegisterForm: validar senha com mínimo de 8 caracteres ("A senha deve ter no mínimo 8 caracteres.").

Atualizar os testes dos dois organisms (novas props, renomeação, validações).

## 4. Pages (único nível que conversa com a API)

- [LoginPage.tsx](apps/web/src/components/pages/LoginPage/LoginPage.tsx): `handleLogin` → `login()` → `setToken(accessToken, remember)` → `navigate('/inicio')`. Em erro: `401` → `serverError = detail` ("Email ou senha incorretos."), `400` → `fieldErrors`, outros → mensagem genérica. Estado `submitting`.
- [RegisterPage.tsx](apps/web/src/components/pages/RegisterPage/RegisterPage.tsx): `registerUser()` → `login()` com as mesmas credenciais → `setToken` → `navigate('/inicio')`. `409` → `fieldErrors.email = "Este email já está cadastrado."`; `400` → `fieldErrors`.
- Nova `pages/HomePage/` (`HomePage.tsx`, `.test.tsx`, `index.ts`): no mount chama `getCurrentUser()`; mostra "Olá, {name}!" + email e botão "Sair" (`clearToken` → `navigate('/')`). Sem token ou `401` → `<Navigate to="/" replace />`. Estado de carregamento simples ("Carregando…"). Estilo só com tokens do tema (`bg-page`, `bg-card`, `text-offwhite`), reutilizando `Heading`, `Button`, `Logo`.
- [App.tsx](apps/web/src/App.tsx): rota `/inicio` → `HomePage`. Com token, `/` e `/cadastro` redirecionam para `/inicio`. `useLocation()` no `App` para reavaliar o token a cada navegação (evita loop após logout).
- Meta description do login sem "usuário".
- Testes das pages: `vi.mock('../../../api/auth')` / `users` e checar chamadas, navegação (via `MemoryRouter` + rota de destino), mensagens de erro. Substituem os testes atuais que esperam `console.info` para login/cadastro (o social login continua com `console.info`).
- Ajustar `App.test.tsx` e `src/test/a11y.test.tsx` se precisarem da nova rota/mocks.

## Arquivos críticos

- `apps/web/package.json`, `apps/web/vite.config.ts`
- novos: `apps/web/src/api/{client,tokenStorage,errors,auth,users,types}.ts` (+ testes)
- `components/organisms/{LoginForm,RegisterForm}/*`
- `components/pages/{LoginPage,RegisterPage}/*`, novo `components/pages/HomePage/*`
- `apps/web/src/App.tsx`, `CLAUDE.md`

## Verificação

1. `pnpm lint`, `pnpm test`, `pnpm build` (tsc rígido) passando.
2. Ponta a ponta: `pnpm db:up` → `pnpm dev`; em `http://localhost:5173/cadastro` criar conta → cai em `/inicio` com "Olá, {nome}". Sair → `/`. Login com a mesma conta → `/inicio`. Senha errada → "Email ou senha incorretos.". Cadastrar de novo o mesmo email → erro no campo Email. Senha < 8 → erro local. Recarregar `/inicio` com "Lembrar-me" marcado mantém a sessão; sem ele, some ao fechar a aba.
3. Commits separados por Conventional Commits, ex.: `build(web): add axios and dev proxy to api`, `feat(web): add api client layer`, `feat(web): integrate login and register with api`, `feat(web): add authenticated home page`, `docs(repo): document web-api integration`.

## Status (16/12/2026)

Implementado. 145 testes, lint e build passando. Fluxo validado via curl pelo proxy do Vite contra a API real (201 / 409 / 400 / 401 / 200 / `/users/me` 200). Observação: em `pnpm dev`, rode `pnpm db:up` e espere o SQL Server ficar saudável antes — se a API subir antes do banco, o `MigrateAsync` falha.
