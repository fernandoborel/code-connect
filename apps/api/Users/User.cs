namespace Api.Users;

/// <summary>Entidade de domínio do usuário. Nunca é exposta diretamente pela API.</summary>
public sealed class User
{
    public const int NameMaxLength = 100;
    public const int BioMaxLength = 300;
    public const int AvatarUrlMaxLength = 300;

    public required Guid Id { get; init; }
    public required string Name { get; set; }
    public required string Email { get; init; }

    /// <summary>Email normalizado (ver <see cref="NormalizeEmail"/>); único no banco.</summary>
    public required string NormalizedEmail { get; init; }

    /// <summary>Apelido público (<c>@julio</c>, sem o @), único; ver <see cref="UserHandle"/>.</summary>
    public required string Handle { get; set; }

    /// <summary>Texto de apresentação do perfil (opcional).</summary>
    public string? Bio { get; set; }

    /// <summary>URL da foto de perfil; <c>null</c> faz o front exibir as iniciais.</summary>
    public string? AvatarUrl { get; set; }

    public string PasswordHash { get; set; } = string.Empty;
    public required DateTimeOffset CreatedAt { get; init; }

    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}
