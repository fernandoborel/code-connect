using System.ComponentModel.DataAnnotations;

namespace Api.Auth;

/// <summary>Configuração do JWT, lida da seção <c>Jwt</c>.</summary>
public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required]
    public string Issuer { get; set; } = string.Empty;

    [Required]
    public string Audience { get; set; } = string.Empty;

    /// <summary>Chave HMAC-SHA256. Precisa ter ao menos 32 caracteres (256 bits).</summary>
    [Required, MinLength(32)]
    public string SigningKey { get; set; } = string.Empty;

    [Range(1, 1440)]
    public int ExpirationMinutes { get; set; } = 60;
}
