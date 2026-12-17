namespace Api.Users;

/// <summary>Entidade de domínio do usuário. Nunca é exposta diretamente pela API.</summary>
public sealed class User
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public required string Email { get; init; }

    /// <summary>Email normalizado (ver <see cref="NormalizeEmail"/>); único no banco.</summary>
    public required string NormalizedEmail { get; init; }

    public string PasswordHash { get; set; } = string.Empty;
    public required DateTimeOffset CreatedAt { get; init; }

    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}
