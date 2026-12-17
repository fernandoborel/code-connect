using System.Security.Claims;
using Microsoft.IdentityModel.JsonWebTokens;

namespace Api.Auth;

public static class ClaimsPrincipalExtensions
{
    /// <summary>Id do usuário do token (claim <c>sub</c>), ou <c>null</c> se a requisição é anônima.</summary>
    public static Guid? GetUserId(this ClaimsPrincipal principal) =>
        Guid.TryParse(principal.FindFirstValue(JwtRegisteredClaimNames.Sub), out var id) ? id : null;
}
