using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Api.Users;

/// <summary>
/// Apelido público do usuário (<c>@julio</c>): 3 a 30 caracteres entre <c>a-z</c>, <c>0-9</c>, <c>.</c> e <c>_</c>.
/// É único no banco (índice em <c>Users.Handle</c>) e identifica o perfil na URL (<c>/perfil/julio</c>).
/// </summary>
public static partial class UserHandle
{
    public const int MinLength = 3;
    public const int MaxLength = 30;
    public const string Pattern = "^[a-z0-9._]{3,30}$";

    /// <summary>Handles que colidem com rotas do front (<c>/perfil/editar</c>) ou com nomes do sistema.</summary>
    private static readonly HashSet<string> Reserved = new(StringComparer.Ordinal)
    {
        "editar", "me", "admin", "api", "perfil", "publicar", "login", "cadastro", "configuracoes",
    };

    [GeneratedRegex(Pattern)]
    private static partial Regex HandleRegex();

    /// <summary>Normaliza o que a pessoa digitou: sem espaços nas pontas, sem @ inicial e em minúsculas.</summary>
    public static string Normalize(string handle) => handle.Trim().TrimStart('@').ToLowerInvariant();

    /// <summary>Formato válido e não reservado (espera um handle já normalizado).</summary>
    public static bool IsValid(string handle) => HandleRegex().IsMatch(handle) && !Reserved.Contains(handle);

    /// <summary>Candidato derivado do nome (sem acentos, espaços viram <c>.</c>); sempre válido.</summary>
    public static string From(string name)
    {
        var builder = new StringBuilder(name.Length);
        var previousWasSeparator = false;
        foreach (var c in name.Trim().Normalize(NormalizationForm.FormD))
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            if (char.IsWhiteSpace(c) || c is '.' or '-' or '_')
            {
                if (!previousWasSeparator && builder.Length > 0)
                {
                    builder.Append(c is '_' ? '_' : '.');
                    previousWasSeparator = true;
                }
                continue;
            }

            if (char.IsAsciiLetterOrDigit(c))
            {
                builder.Append(char.ToLowerInvariant(c));
                previousWasSeparator = false;
            }
        }

        var handle = builder.ToString();
        if (handle.Length > MaxLength - 4)
        {
            // Deixa espaço para o sufixo numérico de desempate (julio2, julio3...).
            handle = handle[..(MaxLength - 4)];
        }

        handle = handle.TrimEnd('.', '_');
        if (handle.Length < MinLength || Reserved.Contains(handle))
        {
            handle = $"{(handle.Length > 0 ? handle : "usuario")}_user";
        }

        return handle;
    }

    /// <summary>Candidatos em ordem: <c>julio</c>, <c>julio2</c>, <c>julio3</c>...</summary>
    public static IEnumerable<string> Candidates(string name)
    {
        var baseHandle = From(name);
        yield return baseHandle;
        for (var i = 2; ; i++)
        {
            yield return $"{baseHandle}{i}";
        }
    }
}
