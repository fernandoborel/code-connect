using System.Security.Claims;
using Api.Contracts;
using Api.Users;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.JsonWebTokens;

namespace Api.Endpoints;

public static class UsersEndpoints
{
    public static IEndpointRouteBuilder MapUsersEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/users").WithTags("Users");

        group.MapPost("/", RegisterUser)
            .WithName("RegisterUser")
            .WithSummary("Cadastra um novo usuário")
            .WithDescription("Cria um usuário com nome, email e senha. O email precisa ser único.")
            .ProducesValidationProblem();

        group.MapGet("/me", GetCurrentUser)
            .WithName("GetCurrentUser")
            .WithSummary("Retorna o usuário autenticado")
            .WithDescription("Requer o header Authorization: Bearer <token> obtido em POST /api/v1/auth/tokens.")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        return app;
    }

    private static async Task<Results<Created<UserResponse>, Conflict<ProblemDetails>>> RegisterUser(
        RegisterUserRequest request,
        IUserRepository users,
        IPasswordHasher<User> passwordHasher,
        TimeProvider timeProvider,
        CancellationToken cancellationToken)
    {
        var email = request.Email.Trim();
        var user = new User
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim(),
            Email = email,
            NormalizedEmail = User.NormalizeEmail(email),
            CreatedAt = timeProvider.GetUtcNow(),
        };
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password);

        if (!await users.TryAddAsync(user, cancellationToken))
        {
            return TypedResults.Conflict(new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Email já cadastrado",
                Detail = "Já existe um usuário com este email.",
            });
        }

        return TypedResults.Created("/api/v1/users/me", UserResponse.From(user));
    }

    private static async Task<Results<Ok<UserResponse>, NotFound<ProblemDetails>, UnauthorizedHttpResult>> GetCurrentUser(
        ClaimsPrincipal principal,
        IUserRepository users,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(principal.FindFirstValue(JwtRegisteredClaimNames.Sub), out var userId))
        {
            return TypedResults.Unauthorized();
        }

        var user = await users.FindByIdAsync(userId, cancellationToken);
        if (user is null)
        {
            return TypedResults.NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Usuário não encontrado",
                Detail = "O usuário do token não existe mais.",
            });
        }

        return TypedResults.Ok(UserResponse.From(user));
    }
}
