using Api.Contracts;
using Api.Users;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Api.Endpoints;

public static class ProfilesEndpoints
{
    public static IEndpointRouteBuilder MapProfilesEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/profiles").WithTags("Profiles");

        group.MapGet("/{handle}", GetProfile)
            .WithName("GetProfile")
            .WithSummary("Retorna o perfil público de um usuário pelo @handle")
            .WithDescription(
                "Público. Traz nome, bio, foto e os contadores de projetos e conexões. " +
                "Os posts das abas vêm de GET /api/v1/posts com authorId, likedBy ou sharedBy.");

        return app;
    }

    private static async Task<Results<Ok<ProfileResponse>, NotFound<ProblemDetails>>> GetProfile(
        string handle,
        IUserRepository users,
        CancellationToken cancellationToken)
    {
        var profile = await users.FindProfileAsync(handle, cancellationToken);
        return profile is null
            ? TypedResults.NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Perfil não encontrado",
                Detail = $"Não existe um perfil com o @{UserHandle.Normalize(handle)}.",
            })
            : TypedResults.Ok(profile);
    }
}
