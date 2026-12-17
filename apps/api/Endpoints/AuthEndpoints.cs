using Api.Auth;
using Api.Contracts;
using Api.Users;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace Api.Endpoints;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/auth").WithTags("Auth");

        group.MapPost("/tokens", CreateToken)
            .WithName("CreateToken")
            .WithSummary("Efetua login e emite um token JWT")
            .WithDescription("Valida email e senha e retorna um access token JWT para usar como Bearer.")
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        return app;
    }

    private static async Task<Results<Ok<TokenResponse>, ProblemHttpResult>> CreateToken(
        LoginRequest request,
        IUserRepository users,
        IPasswordHasher<User> passwordHasher,
        TokenService tokenService,
        CancellationToken cancellationToken)
    {
        var user = await users.FindByEmailAsync(request.Email, cancellationToken);
        var verification = user is null
            ? PasswordVerificationResult.Failed
            : passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);

        if (user is null || verification == PasswordVerificationResult.Failed)
        {
            // Mesma resposta para email inexistente e senha errada, para não revelar quais emails existem.
            return TypedResults.Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "Credenciais inválidas",
                detail: "Email ou senha incorretos.");
        }

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
            await users.UpdatePasswordHashAsync(user, cancellationToken);
        }

        var token = tokenService.CreateToken(user);
        return TypedResults.Ok(new TokenResponse(token.AccessToken, "Bearer", token.ExpiresInSeconds));
    }
}
