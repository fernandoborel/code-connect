# Página de Login — Code Connect (`apps/web`)

## Contexto
O app web ainda é o scaffold do Vite. Precisamos da primeira tela real: o Login, conforme o layout anexado (card escuro, banner à esquerda com o logo já embutido em `public/login.png`, formulário à direita, login social com `public/github.png` e `public/gmail.png` — os dois PNGs já incluem o texto "Github"/"Gmail"). A página de Cadastro virá depois com o **mesmo layout base**, outro banner e outros campos, então o layout e os blocos do formulário precisam ser reutilizáveis. O CLAUDE.md exige Atomic Design, Tailwind (via `@tailwindcss/vite`) e testes co-localizados com Vitest + RTL — nada disso está instalado ainda.

## 1. Configuração das ferramentas
- `pnpm web add -D tailwindcss @tailwindcss/vite vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom`
- [vite.config.ts](apps/web/vite.config.ts): importar `defineConfig` de `vitest/config`, adicionar `tailwindcss()` aos plugins e o bloco `test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'], css: true, coverage: { provider: 'v8', include: ['src/components/**'] } }`.
- `src/test/setup.ts`: `import '@testing-library/jest-dom/vitest'` + `afterEach(cleanup)`.
- Scripts em `apps/web/package.json`: `"test": "vitest"`, `"test:coverage": "vitest run --coverage"`; na raiz: `"test": "pnpm --filter web test run"`.
- [index.css](apps/web/src/index.css): substituir por `@import "tailwindcss";` + `@theme` com os tokens do design:
  - cores: `--color-page: #00090E`, `--color-card: #171D1F`, `--color-input: #888888`, `--color-primary: #81FE88`, `--color-offwhite: #E1E1E1`, `--color-muted: #BCBCBC`
  - fonte: `--font-sans: "Prompt", sans-serif` (Google Fonts via `<link>` no `index.html`)
- `index.html`: `lang="pt-BR"`, título "Code Connect", link da fonte Prompt.
- Remover as sobras do template: `App.css`, `src/assets/{hero.png,react.svg,vite.svg}` e o conteúdo de `App.tsx`.

## 2. Componentes (Atomic Design, cada um em pasta própria com `X.tsx`, `X.test.tsx`, `index.ts`)

**atoms/**
- `Icon` — SVGs inline por nome: `arrow-right`, `clipboard`, `check` (`aria-hidden`).
- `Button` — `variant: 'primary'` (verde, texto escuro, largura total), aceita `icon` à direita e repassa as props nativas (`type`, `disabled`, `onClick`).
- `Input` — fundo cinza `bg-input`, `forwardRef`/props nativas, `aria-invalid` quando houver erro.
- `Label` — `htmlFor` + children.
- `Checkbox` — checkbox nativo com visual customizado (borda clara, check verde via `Icon`) e rótulo.
- `TextLink` — link sublinhado ou variante `primary` (verde), com ícone opcional.
- `Heading` — `level` 1/2 com os estilos do título "Login" e do subtítulo.
- `Divider` — linha–texto–linha ("ou entre com outras contas").
- `SocialButton` — `<button>` com `<img src alt>`; recebe `provider`, `iconSrc`, `label` (usado no `aria-label`/alt) e `onClick`.

**molecules/**
- `FormField` — Label + Input + mensagem de erro (`role="alert"`, ligada via `aria-describedby`). Reutilizável no Cadastro.
- `SocialLogin` — Divider + lista de `SocialButton` (recebe `providers[]` e `onSelect(provider)`). Reutilizável no Cadastro.
- `AuthFooterLink` — texto ("Ainda não tem conta?") + `TextLink` (texto/href/ícone por props) — no Cadastro vira "Já tem conta? Faça seu login!".

**organisms/**
- `LoginForm` — campos "Email ou usuário" e "Senha", "Lembrar-me" + "Esqueci a senha" e botão "Login →". Estado controlado local, validação simples (campos obrigatórios) e `onSubmit({ identifier, password, remember })` via prop. Sem chamada à API (ainda não existe endpoint de autenticação).

**templates/**
- `AuthLayout` — a peça-chave do reuso. Props: `bannerSrc`, `bannerAlt`, `title`, `subtitle`, `children` (slot do formulário) e `footer` (slot opcional para SocialLogin/AuthFooterLink). Renderiza o fundo da página, o card `bg-card rounded-4xl`, o banner à esquerda (`object-cover`, oculto/empilhado em telas pequenas) e a coluna de conteúdo à direita. Sem dados reais.

**pages/**
- `LoginPage` — monta o `AuthLayout` com `/login.png`, título "Login", subtítulo "Boas-vindas! Faça seu login.", `LoginForm`, `SocialLogin` (GitHub `/github.png`, Gmail `/gmail.png`) e `AuthFooterLink` ("Crie seu cadastro!" → `href="/cadastro"`, ícone clipboard). Por enquanto os handlers só fazem `console.info`/TODO — é o ponto único onde a integração com a API vai entrar.

`App.tsx` passa a renderizar `<LoginPage />`. Sem router por enquanto (o link do cadastro é um `<a href>`); o react-router pode entrar junto com a página de Cadastro.

**Como o Cadastro vai reaproveitar**: a nova `RegisterPage` = `AuthLayout` (outro banner) + um novo organism `RegisterForm`, composto pelos mesmos `FormField`, `Checkbox` e `Button`, mais `SocialLogin` e `AuthFooterLink`.

## 3. Testes (um por componente)
- Atoms: renderização, variantes/props (ex.: Button com ícone, Input com erro → `aria-invalid`) e interação (clique, marcar/desmarcar o Checkbox).
- Molecules: FormField associa label/input e exibe o erro; SocialLogin chama `onSelect('github'|'gmail')`; AuthFooterLink renderiza o href correto.
- LoginForm: digitação via `user-event`, erros ao enviar vazio e `onSubmit` chamado com o payload correto, incluindo `remember`.
- AuthLayout: renderiza banner (alt), título, subtítulo, children e footer.
- LoginPage: teste de fumaça com todos os elementos principais presentes.

## Verificação
1. `pnpm web test run` — todos os testes passam; `pnpm web test:coverage` gera o relatório.
2. `pnpm lint` e `pnpm build` (tsc strict + vite build) sem erros.
3. `pnpm dev:web` e abrir `http://localhost:5173` — comparar visualmente com o mockup (card, banner, inputs cinza, botão verde, login social, rodapé) e conferir a responsividade em largura mobile.
4. Commits (Conventional Commits, escopo `web`): `build(web): set up tailwind and vitest`, `feat(web): add auth atoms and molecules`, `feat(web): add login page` — somente se solicitado.
