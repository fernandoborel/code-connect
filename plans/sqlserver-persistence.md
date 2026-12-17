# Persistência de usuários em SQL Server (Docker)

## Contexto
Hoje os usuários ficam em `apps/api/Users/InMemoryUserRepository.cs` (`ConcurrentDictionary`, singleton). Os dados somem quando a API reinicia, e os tokens antigos passam a dar `404` em `/users/me`. O objetivo é trocar esse armazenamento por um banco persistente rodando em **Docker**, conforme sua preferência: `localhost:1434`, usuário `sa`, senha `Coti@2026`.

**Escolha: SQL Server 2022 em Docker + EF Core (provider SqlServer).** O usuário `sa` e a porta 1434 (vizinha da 1433) indicam SQL Server. O EF Core é o caminho padrão no .NET 10 e traz migrations versionadas. Como a opção é Docker, nenhuma justificativa extra é necessária.

## Mudanças

### 1. `docker-compose.yaml` (raiz do repositório)
- Serviço `sqlserver`, imagem `mcr.microsoft.com/mssql/server:2022-latest`, `container_name: code-connect-sqlserver`.
- `environment`: `ACCEPT_EULA=Y`, `MSSQL_SA_PASSWORD=Coti@2026`, `MSSQL_PID=Developer`.
- `ports: "1434:1433"`.
- Volume nomeado `sqlserver-data:/var/opt/mssql`, para os dados sobreviverem a `docker compose down`.
- `healthcheck` com `/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$$MSSQL_SA_PASSWORD" -Q "SELECT 1"`.
- Scripts no `package.json` da raiz: `db:up` (`docker compose up -d`) e `db:down` (`docker compose down`).

### 2. Pacotes (`apps/api/Api.csproj`)
- `Microsoft.EntityFrameworkCore.SqlServer` 10.0.x
- `Microsoft.EntityFrameworkCore.Design` 10.0.x (`PrivateAssets=all`)
- Tool manifest local (`apps/api/dotnet-tools.json`) com `dotnet-ef` 10.0.x. Ele serve para gerar as migrations.

### 3. Configuração
- `appsettings.Development.json`: `ConnectionStrings:Default` = `Server=localhost,1434;Database=CodeConnect;User Id=sa;Password=Coti@2026;Encrypt=True;TrustServerCertificate=True`. Fica só no arquivo de Development, como a `Jwt:SigningKey`. Nos outros ambientes a string vem de `ConnectionStrings__Default`.

### 4. Dados (`apps/api/Data/`)
- `AppDbContext.cs` com `DbSet<User> Users`, configurado por Fluent API:
  - Tabela `Users`, PK `Id`.
  - `Name` nvarchar(100), `Email` nvarchar(256), `PasswordHash` nvarchar(max), `CreatedAt` datetimeoffset.
  - Nova propriedade `NormalizedEmail` nvarchar(256) com **índice único**. Ela substitui o `Normalize()` atual e garante a unicidade do email no banco, inclusive sob concorrência.
- `User.cs`: adicionar `public required string NormalizedEmail { get; init; }` e um helper estático `User.NormalizeEmail(string)` (`Trim().ToLowerInvariant()`, a mesma regra de hoje).
- Migration inicial `InitialCreate`, gerada com `dotnet ef migrations add InitialCreate -o Data/Migrations`.

### 5. Repositório
- `IUserRepository` passa a ser **assíncrono**, com `CancellationToken`:
  - `Task<bool> TryAddAsync(User user, CancellationToken ct)`
  - `Task<User?> FindByEmailAsync(string email, CancellationToken ct)` (busca por `NormalizedEmail`)
  - `Task<User?> FindByIdAsync(Guid id, CancellationToken ct)`
  - `Task UpdatePasswordHashAsync(User user, CancellationToken ct)`: hoje o rehash do login (`AuthEndpoints.cs`) só altera o objeto em memória. Com o banco, a alteração precisa ser salva.
- Novo `Users/SqlUserRepository.cs` (EF Core). `TryAddAsync` faz `Add` + `SaveChangesAsync` e captura `DbUpdateException` cujo `SqlException.Number` seja 2601 ou 2627 (violação de índice único). Nesse caso retorna `false`, o que mantém o `409` atual sem race condition. As leituras usam `AsNoTracking`.
- **Remover** `InMemoryUserRepository.cs`.

### 6. `Program.cs`
- `builder.Services.AddDbContext<AppDbContext>(o => o.UseSqlServer(builder.Configuration.GetConnectionString("Default")))`. Se a string não existir, a API falha na inicialização com uma mensagem clara, como já acontece com o JWT.
- `AddScoped<IUserRepository, SqlUserRepository>()`, no lugar do singleton em memória.
- Em Development, aplicar as migrations na subida: um `scope` com `db.Database.MigrateAsync()`. Assim, basta `pnpm db:up` + `pnpm dev:api`.

### 7. Endpoints
- `UsersEndpoints.cs` e `AuthEndpoints.cs`: handlers viram `async Task<Results<...>>`, recebem `CancellationToken` e usam os novos métodos `*Async`. Os contratos HTTP e os status codes não mudam.

### 8. Documentação
- `CLAUDE.md`: trocar a nota "Persistência em memória" por SQL Server/EF Core. Incluir `pnpm db:up`, o comando de migration (`dotnet ef migrations add <Nome> -o Data/Migrations` em `apps/api`) e o pré-requisito do Docker. Remover a frase sobre os tokens antigos darem 404 após o restart.

## Verificação
1. `pnpm db:up` e depois `docker ps`: o container fica `healthy`.
2. `pnpm build:api` compila sem erros.
3. `pnpm dev:api`: a migration é aplicada (log do EF) e o banco `CodeConnect` e a tabela `Users` são criados.
4. Rodar o fluxo do `apps/api/Api.http`: cadastro → `201`, mesmo email com outra caixa → `409`, login → `200`, `/users/me` → `200`.
5. **Reiniciar a API** e repetir o login e o `/users/me` com o token anterior: devem continuar funcionando, o que prova a persistência.
6. `docker compose down` + `up` e o usuário continua existindo (volume).
