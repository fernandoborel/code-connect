# Code Connect

Code Connect é uma rede social para desenvolvedores compartilharem trechos de código. Cada publicação reúne um título, uma descrição, um bloco de código, tags e, se quiser, uma imagem de capa. A comunidade pode buscar, filtrar, curtir, comentar e compartilhar os projetos publicados, e cada pessoa tem um perfil público com os seus projetos.

## Propósito

O Code Connect existe para que quem programa mostre o que está construindo e descubra o trabalho de outras pessoas, num feed parecido com o de uma rede social, mas pensado para código:

- **Mostrar projetos**: cada post exibe o código com fonte monoespaçada, junto do contexto escrito pelo autor.
- **Encontrar conteúdo**: a busca por texto procura no título, na descrição, no código e nas tags. Também dá para filtrar por várias tags ao mesmo tempo e ordenar por mais recentes ou mais populares.
- **Conversar**: curtidas e comentários, com respostas em um nível, para dar retorno aos autores.
- **Se apresentar**: um perfil público com foto, `@handle`, bio e os projetos publicados, aprovados (curtidos) e compartilhados pela pessoa.

## Funcionalidades

| Área | O que é possível fazer | Precisa de login? |
|---|---|---|
| Feed | Ver os posts paginados, buscar por texto, filtrar por tags e alternar entre as abas Recentes e Populares | Não |
| Detalhes do post | Ver o código completo, as tags, os contadores e os comentários com as respostas | Não |
| Curtir | Curtir e descurtir posts | Sim |
| Compartilhar | Compartilhar o link de um post pelo menu do sistema ou copiando o endereço. Com login, o compartilhamento é contado e aparece no perfil | Não (só é registrado com login) |
| Comentar | Comentar um post e responder a um comentário | Sim |
| Publicar | Criar um post com título, descrição, código opcional, de 1 a 5 tags e uma imagem de capa opcional (PNG, JPEG ou WebP, até 2 MB) | Sim |
| Perfil público | Ver a foto, o `@handle`, o nome, a bio, o número de projetos e de conexões de uma pessoa, e os posts dela nas abas Meus projetos, Aprovados e Compartilhados | Não |
| Editar perfil | Alterar nome, `@handle` e bio (até 300 caracteres) e enviar ou remover a foto (PNG, JPEG ou WebP, até 2 MB) | Sim |
| Sobre nós | Página institucional com a proposta do Code Connect | Não |
| Conta | Cadastro com nome, e-mail e senha; login com a opção "Lembrar-me" | — |

Quem tenta curtir, comentar ou publicar sem estar logado é levado à tela de login e, depois de entrar, volta para onde estava. Os filtros do feed ficam no endereço da página, então uma busca pode ser compartilhada por link. Posts sem imagem de capa, ou com uma imagem que não carrega, mostram um placeholder, e pessoas sem foto aparecem com as iniciais do nome.

No perfil, **conexões** são as pessoas distintas que curtiram ou comentaram os posts daquele usuário. Ainda não existe a função de seguir: o botão **Seguir** aparece no perfil, mas fica desabilitado. O `@handle` é gerado a partir do nome no cadastro (`julio`, `julio2`…), pode ser trocado na edição do perfil e precisa ser único, com 3 a 30 caracteres entre letras minúsculas, números, ponto e sublinhado.

### Telas

| Endereço | Tela |
|---|---|
| `/` | Feed (público) |
| `/posts/{id}` | Detalhes de um post (público) |
| `/publicar` | Novo post (exige login) |
| `/perfil` | Leva ao perfil de quem está logado (exige login) |
| `/perfil/editar` | Edição do próprio perfil (exige login) |
| `/perfil/{handle}` | Perfil público de uma pessoa; a aba fica no endereço (`?aba=projetos`, `aprovados` ou `compartilhados`) |
| `/sobre` | Sobre nós (pública) |
| `/login` | Login |
| `/cadastro` | Cadastro |

## Como o sistema é organizado

O repositório é um monorepo gerenciado pelo pnpm, com dois aplicativos e um banco de dados em Docker:

| Parte | Pasta | Tecnologias | Papel |
|---|---|---|---|
| Frontend | `apps/web` | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, axios | A interface que o usuário vê no navegador |
| Backend | `apps/api` | ASP.NET Core em .NET 10 (minimal APIs), Entity Framework Core, autenticação JWT | API REST versionada em `/api/v1` |
| Banco de dados | `docker/sqlserver` | SQL Server 2022 com Full-Text Search | Guarda usuários e perfis, posts, tags, curtidas, compartilhamentos e comentários |

Como as partes se conectam:

- Em desenvolvimento, o servidor do Vite repassa as chamadas de `/api` e `/media` para a API em `http://localhost:5251`. Por isso o frontend e a API funcionam como se estivessem no mesmo endereço.
- A API se autentica com tokens JWT do tipo Bearer, sem sessão no servidor. O token fica no navegador, no armazenamento local se "Lembrar-me" estiver marcado ou só na sessão da aba caso contrário.
- A busca do feed usa o Full-Text Search do SQL Server. A imagem oficial do SQL Server para Linux não traz esse recurso, por isso o projeto tem uma imagem Docker própria que o instala.
- As imagens enviadas pelos usuários (capas de posts e fotos de perfil) ficam em disco, na pasta `wwwroot/media/uploads` da API, e são servidas como arquivos estáticos.
- Os erros da API seguem o formato Problem Details (RFC 9457), e o frontend os traduz em mensagens nos formulários.

O frontend segue o Atomic Design: os componentes ficam separados em átomos, moléculas, organismos, templates e páginas, e só as páginas conversam com a API.

## Pré-requisitos

- **Node.js** e **pnpm** (o projeto declara o pnpm 12 em `package.json`)
- **SDK do .NET 10**
- **Docker** com Docker Compose

## Como rodar

1. **Instale as dependências** na raiz do repositório com `pnpm install`.
2. **Suba o banco de dados** com `pnpm db:up`. Na primeira vez, o Docker constrói a imagem do SQL Server com Full-Text Search, o que pode levar alguns minutos. O banco fica acessível em `localhost:1434`.
3. **Inicie o frontend e a API juntos** com `pnpm dev`.
4. **Abra o navegador** no endereço que o Vite mostrar no terminal (normalmente `http://localhost:5173`).

Ao iniciar em modo de desenvolvimento, a API aplica sozinha as migrations pendentes. Se o banco ainda não tiver posts, ela também cria dados de exemplo: 6 usuários com `@handle` e bio, 24 posts, tags, curtidas, compartilhamentos e comentários. O usuário Julio já vem com foto de perfil. Para entrar com um desses usuários, use o e-mail `julio@codeconnect.dev` e a senha `segredo123`. Todos os usuários de exemplo usam essa senha.

Para encerrar, pare o `pnpm dev` no terminal e desligue o banco com `pnpm db:down`. Os dados continuam salvos no volume do Docker para a próxima vez.

### Configuração fora do ambiente de desenvolvimento

Em desenvolvimento, a string de conexão e a chave de assinatura dos tokens já estão em `apps/api/appsettings.Development.json`. Em qualquer outro ambiente, elas precisam vir de variáveis de ambiente, ou a API não sobe:

| Variável | Conteúdo |
|---|---|
| `ConnectionStrings__Default` | String de conexão com o SQL Server |
| `Jwt__SigningKey` | Chave de assinatura dos tokens, com pelo menos 32 caracteres |

Fora do ambiente de desenvolvimento, as migrations também não rodam sozinhas: aplique-as durante o deploy. O frontend aceita a variável `VITE_API_URL` para apontar para uma API em outro endereço; sem ela, usa `/api/v1`.

## Comandos

Todos os comandos rodam a partir da raiz do repositório.

### Banco de dados (Docker)

| Comando | O que faz |
|---|---|
| `pnpm db:up` | Sobe o container do SQL Server em segundo plano, construindo a imagem se ela ainda não existir |
| `pnpm db:down` | Para e remove o container; os dados continuam no volume `sqlserver-data` |
| `pnpm db:rebuild` | Reconstrói a imagem do SQL Server e sobe o container de novo. Use depois de mudar o Dockerfile em `docker/sqlserver` |

### Desenvolvimento

| Comando | O que faz |
|---|---|
| `pnpm install` | Instala as dependências dos dois apps |
| `pnpm dev` | Roda o frontend e a API em paralelo (suba o banco antes) |
| `pnpm dev:web` | Roda só o frontend, no servidor de desenvolvimento do Vite |
| `pnpm dev:api` | Roda só a API, reiniciando a cada alteração |

### Build

| Comando | O que faz |
|---|---|
| `pnpm build` | Gera o build dos dois apps; erros de tipo no frontend fazem o build falhar |
| `pnpm build:web` | Gera o build só do frontend |
| `pnpm build:api` | Compila só a API |

### Qualidade e testes

| Comando | O que faz |
|---|---|
| `pnpm lint` | Roda o Oxlint no frontend |
| `pnpm test` | Roda os testes de componentes do frontend (Vitest) uma vez |
| `pnpm test:a11y` | Roda os testes de acessibilidade (WCAG 2.2 AA) em navegador real, com Playwright e axe, nas versões desktop e mobile |
| `pnpm web test:coverage` | Roda os testes do frontend com relatório de cobertura |
| `pnpm web test <caminho>` | Roda só os testes de um arquivo ou pasta |

A API ainda não tem testes automatizados.

### Outros scripts dos apps

Os atalhos `pnpm web <script>` e `pnpm api <script>` executam qualquer script de um dos apps:

| Comando | O que faz |
|---|---|
| `pnpm web preview` | Serve localmente o build de produção do frontend |
| `pnpm web images` | Gera versões AVIF e WebP otimizadas dos banners das telas de login e cadastro e das imagens da página "Sobre nós" |
| `pnpm api start` | Roda a API sem recarregar a cada alteração |
| `pnpm api restore` | Restaura os pacotes NuGet da API |
| `pnpm api clean` | Limpa os artefatos de build da API |

## Explorando a API

Com a API rodando em modo de desenvolvimento:

- **Swagger UI** em `http://localhost:5251/swagger`, com o botão **Authorize** para testar os endpoints que exigem login.
- **Especificação OpenAPI** em `http://localhost:5251/openapi/v1.json`.
- O arquivo `apps/api/Api.http` traz requisições de exemplo (cadastro, login, usuário atual, posts, curtidas, comentários, tags, compartilhamentos e perfil), que podem ser executadas pelo Visual Studio ou pelo VS Code com a extensão REST Client.

### Recursos disponíveis

| Recurso | Operações |
|---|---|
| Usuários | Cadastrar, consultar o usuário autenticado, editar o próprio perfil e enviar ou remover a foto |
| Perfis | Ver o perfil público de uma pessoa pelo `@handle`, com o número de projetos e de conexões |
| Tokens de autenticação | Fazer login e receber um token |
| Posts | Listar com busca, filtro por tags, ordenação e paginação, ou só os posts de um autor, curtidos ou compartilhados por uma pessoa; ver detalhes; publicar com imagem |
| Curtidas | Curtir e descurtir um post |
| Compartilhamentos | Registrar e remover o compartilhamento de um post |
| Comentários | Listar os comentários de um post e comentar ou responder |
| Tags | Listar as tags mais usadas, sugeridas como filtros do feed |

## Estrutura de pastas

| Pasta | Conteúdo |
|---|---|
| `apps/web` | Frontend React |
| `apps/web/src/components` | Componentes organizados por nível do Atomic Design |
| `apps/web/src/api` | Camada de comunicação com a API |
| `apps/web/src/session` | Controle da sessão do usuário logado |
| `apps/web/e2e` | Testes de acessibilidade com Playwright |
| `apps/web/public` | Imagens, logos, banners e ilustrações da página "Sobre nós" exportados do Figma |
| `apps/api` | API ASP.NET Core |
| `apps/api/Endpoints` | Endpoints, agrupados por recurso |
| `apps/api/Contracts` | Modelos de entrada e saída da API |
| `apps/api/Data` | Contexto do banco, migrations e dados de exemplo |
| `apps/api/wwwroot/media` | Imagens dos dados de exemplo e uploads dos usuários (capas e fotos de perfil) |
| `docker/sqlserver` | Imagem do SQL Server com Full-Text Search |
| `plans` | Planos e decisões de cada etapa do desenvolvimento |

## Convenções do projeto

As convenções completas estão em `CLAUDE.md`. Em resumo:

- **Commits** seguem o Conventional Commits, com o escopo `web`, `api` ou `repo`.
- **API** segue os princípios REST: recursos no plural, métodos HTTP pela semântica, status codes corretos e coleções sempre paginadas.
- **Frontend** usa só os tokens de cor e de fonte do projeto, definidos no tema do Tailwind, e todo componente precisa ter testes.
