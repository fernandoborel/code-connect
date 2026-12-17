using System.Security.Claims;
using Api.Auth;
using Api.Contracts;
using Api.Media;
using Api.Users;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace Api.Endpoints;

public static class UsersEndpoints
{
    public static IEndpointRouteBuilder MapUsersEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/users").WithTags("Users");

        group.MapPost("/", RegisterUser)
            .WithName("RegisterUser")
            .WithSummary("Cadastra um novo usuário")
            .WithDescription(
                "Cria um usuário com nome, email e senha. O email precisa ser único; " +
                "o @handle é gerado a partir do nome e pode ser trocado depois em PUT /users/me/profile.")
            .ProducesValidationProblem();

        group.MapGet("/me", GetCurrentUser)
            .WithName("GetCurrentUser")
            .WithSummary("Retorna o usuário autenticado")
            .WithDescription("Requer o header Authorization: Bearer <token> obtido em POST /api/v1/auth/tokens.")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapPut("/me/profile", UpdateProfile)
            .WithName("UpdateProfile")
            .WithSummary("Atualiza nome, @handle e bio do usuário autenticado")
            .WithDescription("Substituição completa dos dados editáveis do perfil. 409 se o handle já estiver em uso.")
            .RequireAuthorization()
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapPut("/me/avatar", UploadAvatar)
            .WithName("UploadAvatar")
            .WithSummary("Troca a foto de perfil do usuário autenticado")
            .WithDescription("multipart/form-data com o campo avatar (png, jpeg ou webp, até 2 MB).")
            .RequireAuthorization()
            // Autenticação é só por Bearer (sem cookies), então não há risco de CSRF no formulário.
            .DisableAntiforgery()
            .Accepts<UploadAvatarForm>("multipart/form-data")
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapDelete("/me/avatar", RemoveAvatar)
            .WithName("RemoveAvatar")
            .WithSummary("Remove a foto de perfil do usuário autenticado (idempotente)")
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
            // Definido pelo repositório: o primeiro handle livre derivado do nome.
            Handle = string.Empty,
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
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        var user = await users.FindByIdAsync(userId, cancellationToken);
        return user is null ? TypedResults.NotFound(UserNotFound()) : TypedResults.Ok(UserResponse.From(user));
    }

    private static async Task<Results<Ok<ProfileResponse>, ValidationProblem, Conflict<ProblemDetails>, NotFound<ProblemDetails>, UnauthorizedHttpResult>> UpdateProfile(
        UpdateProfileRequest request,
        ClaimsPrincipal principal,
        IUserRepository users,
        CancellationToken cancellationToken)
    {
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        var name = request.Name.Trim();
        var handle = UserHandle.Normalize(request.Handle);
        var bio = string.IsNullOrWhiteSpace(request.Bio) ? null : request.Bio.Trim();

        var errors = new Dictionary<string, string[]>();
        if (name.Length == 0)
        {
            errors["name"] = ["Informe o nome."];
        }

        if (!UserHandle.IsValid(handle))
        {
            errors["handle"] = ["Este @handle não está disponível. Use de 3 a 30 letras, números, ponto ou sublinhado."];
        }

        if (errors.Count > 0)
        {
            return TypedResults.ValidationProblem(errors);
        }

        switch (await users.UpdateProfileAsync(userId, name, handle, bio, cancellationToken))
        {
            case UpdateProfileStatus.NotFound:
                return TypedResults.NotFound(UserNotFound());
            case UpdateProfileStatus.HandleTaken:
                return TypedResults.Conflict(new ProblemDetails
                {
                    Status = StatusCodes.Status409Conflict,
                    Title = "Handle em uso",
                    Detail = $"Já existe um perfil com o @{handle}.",
                    Extensions = { ["errors"] = new Dictionary<string, string[]> { ["handle"] = ["Este @handle já está em uso."] } },
                });
        }

        var profile = await users.FindProfileAsync(handle, cancellationToken);
        return TypedResults.Ok(profile!);
    }

    private static async Task<Results<Ok<AvatarResponse>, ValidationProblem, NotFound<ProblemDetails>, UnauthorizedHttpResult>> UploadAvatar(
        [FromForm] UploadAvatarForm form,
        ClaimsPrincipal principal,
        IUserRepository users,
        IImageStorage images,
        CancellationToken cancellationToken)
    {
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        var user = await users.FindByIdAsync(userId, cancellationToken);
        if (user is null)
        {
            return TypedResults.NotFound(UserNotFound());
        }

        var avatarUrl = form.Avatar is { } file ? await images.SaveAsync(file, cancellationToken) : null;
        if (avatarUrl is null)
        {
            return TypedResults.ValidationProblem(new Dictionary<string, string[]>
            {
                ["avatar"] = ["Envie uma imagem PNG, JPEG ou WebP de até 2 MB."],
            });
        }

        try
        {
            await users.UpdateAvatarAsync(userId, avatarUrl, cancellationToken);
        }
        catch
        {
            images.Delete(avatarUrl);
            throw;
        }

        // Só apaga arquivos enviados (uploads); as fotos do seed ficam.
        if (user.AvatarUrl is { } previous)
        {
            images.Delete(previous);
        }

        return TypedResults.Ok(new AvatarResponse(avatarUrl));
    }

    private static async Task<Results<NoContent, NotFound<ProblemDetails>, UnauthorizedHttpResult>> RemoveAvatar(
        ClaimsPrincipal principal,
        IUserRepository users,
        IImageStorage images,
        CancellationToken cancellationToken)
    {
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        var user = await users.FindByIdAsync(userId, cancellationToken);
        if (user is null)
        {
            return TypedResults.NotFound(UserNotFound());
        }

        if (user.AvatarUrl is { } previous)
        {
            await users.UpdateAvatarAsync(userId, null, cancellationToken);
            images.Delete(previous);
        }

        return TypedResults.NoContent();
    }

    private static ProblemDetails UserNotFound() => new()
    {
        Status = StatusCodes.Status404NotFound,
        Title = "Usuário não encontrado",
        Detail = "O usuário do token não existe mais.",
    };
}
