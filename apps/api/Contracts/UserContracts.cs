using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using Api.Users;

namespace Api.Contracts;

[Description("Dados para cadastrar um novo usuário.")]
public sealed record RegisterUserRequest(
    [property: Required, StringLength(100, MinimumLength = 1), Description("Nome completo.")]
    string Name,
    [property: Required, EmailAddress, StringLength(254), Description("Email (único).")]
    string Email,
    [property: Required, StringLength(128, MinimumLength = 8), Description("Senha com no mínimo 8 caracteres.")]
    string Password);

[Description("Dados públicos de um usuário.")]
public sealed record UserResponse(Guid Id, string Name, string Email, DateTimeOffset CreatedAt)
{
    public static UserResponse From(User user) => new(user.Id, user.Name, user.Email, user.CreatedAt);
}
