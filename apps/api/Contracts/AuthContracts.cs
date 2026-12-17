using System.ComponentModel;
using System.ComponentModel.DataAnnotations;

namespace Api.Contracts;

[Description("Credenciais para obter um token de acesso.")]
public sealed record LoginRequest(
    [property: Required, EmailAddress, Description("Email cadastrado.")]
    string Email,
    [property: Required, Description("Senha.")]
    string Password);

[Description("Token de acesso JWT.")]
public sealed record TokenResponse(
    [property: Description("JWT a ser enviado no header Authorization: Bearer <token>.")]
    string AccessToken,
    [property: Description("Sempre \"Bearer\".")]
    string TokenType,
    [property: Description("Validade do token em segundos.")]
    int ExpiresIn);
