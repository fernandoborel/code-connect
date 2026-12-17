using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using Api.Users;
using Microsoft.AspNetCore.Mvc;

namespace Api.Contracts;

[Description("Dados para cadastrar um novo usuário.")]
public sealed record RegisterUserRequest(
    [property: Required, StringLength(User.NameMaxLength, MinimumLength = 1), Description("Nome completo.")]
    string Name,
    [property: Required, EmailAddress, StringLength(254), Description("Email (único).")]
    string Email,
    [property: Required, StringLength(128, MinimumLength = 8), Description("Senha com no mínimo 8 caracteres.")]
    string Password);

[Description("Usuário autenticado.")]
public sealed record UserResponse(
    Guid Id,
    string Name,
    string Email,
    [property: Description("Apelido público, único (sem o @).")]
    string Handle,
    string? Bio,
    [property: Description("URL da foto de perfil; null quando o usuário não tem foto.")]
    string? AvatarUrl,
    DateTimeOffset CreatedAt)
{
    public static UserResponse From(User user) =>
        new(user.Id, user.Name, user.Email, user.Handle, user.Bio, user.AvatarUrl, user.CreatedAt);
}

[Description("Perfil público de um usuário (sem o email).")]
public sealed record ProfileResponse(
    Guid Id,
    string Name,
    string Handle,
    string? Bio,
    string? AvatarUrl,
    [property: Description("Quantidade de posts publicados.")]
    int PostsCount,
    [property: Description("Pessoas distintas que curtiram ou comentaram os posts do usuário.")]
    int ConnectionsCount,
    DateTimeOffset CreatedAt);

[Description("Dados editáveis do perfil (substituição completa).")]
public sealed record UpdateProfileRequest(
    [property: Required, StringLength(User.NameMaxLength, MinimumLength = 1), Description("Nome de exibição.")]
    string Name,
    [property: Required, RegularExpression(@"^@?[A-Za-z0-9._]{3,30}$",
        ErrorMessage = "Use de 3 a 30 caracteres: letras, números, ponto ou sublinhado.")]
    [property: Description("Apelido público, único (com ou sem o @; é salvo em minúsculas).")]
    string Handle,
    [property: StringLength(User.BioMaxLength), Description("Texto de apresentação (opcional).")]
    string? Bio);

[Description("Foto de perfil salva.")]
public sealed record AvatarResponse(string AvatarUrl);

/// <summary>Formulário multipart de <c>PUT /api/v1/users/me/avatar</c>.</summary>
[Description("Foto de perfil (multipart/form-data).")]
public sealed class UploadAvatarForm
{
    [Required, Description("Imagem png, jpeg ou webp, até 2 MB.")]
    [FromForm(Name = "avatar")]
    public IFormFile? Avatar { get; set; }
}
