using System.Text.Json;
using Api.Auth;
using Api.Data;
using Api.Endpoints;
using Api.Media;
using Api.OpenApi;
using Api.Posts;
using Api.Users;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails(options =>
{
    // Mantém as chaves de "errors" em camelCase, igual às propriedades do JSON.
    options.CustomizeProblemDetails = context =>
    {
        if (context.ProblemDetails is HttpValidationProblemDetails validation)
        {
            validation.Errors = validation.Errors.ToDictionary(
                error => JsonNamingPolicy.CamelCase.ConvertName(error.Key),
                error => error.Value);
        }
    };
});
builder.Services.AddValidation();
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer<BearerSecuritySchemeTransformer>();
});

// Banco de dados (SQL Server via EF Core): a API não sobe sem ConnectionStrings:Default.
var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException(
        "Connection string 'Default' não configurada. Defina ConnectionStrings:Default " +
        "(ou a variável de ambiente ConnectionStrings__Default).");
builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlServer(connectionString));

// Usuários (persistidos no banco) e hash de senha.
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<IUserRepository, SqlUserRepository>();
builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();

// Posts, curtidas, comentários e tags; imagens enviadas ficam em wwwroot/media/uploads.
builder.Services.AddScoped<IPostRepository, SqlPostRepository>();
builder.Services.AddSingleton<IImageStorage, LocalImageStorage>();
builder.Services.AddScoped<DevDataSeeder>();

// JWT: configuração validada na inicialização (a API não sobe sem Jwt:SigningKey).
builder.Services.AddOptions<JwtOptions>()
    .BindConfiguration(JwtOptions.SectionName)
    .ValidateDataAnnotations()
    .ValidateOnStart();
builder.Services.AddSingleton<TokenService>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer();
builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<IOptions<JwtOptions>>((bearer, jwtOptions) =>
    {
        var jwt = jwtOptions.Value;
        bearer.MapInboundClaims = false;
        bearer.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = TokenService.CreateSigningKey(jwt.SigningKey),
            NameClaimType = "name",
            ClockSkew = TimeSpan.FromSeconds(30),
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    // Aplica as migrations pendentes na subida (só em Development).
    await using (var scope = app.Services.CreateAsyncScope())
    {
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.MigrateAsync();

        // Dados de exemplo (usuários, posts, comentários) quando Seed:Enabled = true.
        if (app.Configuration.GetValue<bool>("Seed:Enabled"))
        {
            await scope.ServiceProvider.GetRequiredService<DevDataSeeder>().SeedAsync();
        }
    }

    app.MapOpenApi();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "Api v1");
    });
}

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseHttpsRedirection();

// Imagens dos posts (wwwroot/media: seed versionado + uploads).
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapUsersEndpoints();
app.MapProfilesEndpoints();
app.MapAuthEndpoints();
app.MapPostsEndpoints();
app.MapTagsEndpoints();

await app.RunAsync();
