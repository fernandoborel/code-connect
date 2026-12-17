using System.Text;

namespace Api.Posts;

/// <summary>
/// Converte o texto digitado pelo usuário numa search condition segura para <c>CONTAINS</c>
/// do SQL Server: cada termo vira um prefixo entre aspas (<c>"reac*"</c>) e todos são exigidos (AND).
/// </summary>
public sealed record FullTextQuery(string Condition, IReadOnlyList<string> Terms)
{
    public const int MaxTerms = 8;
    public const int MaxTermLength = 40;

    /// <summary>Retorna <c>null</c> quando não sobra nenhum termo válido (a busca deve ser ignorada).</summary>
    public static FullTextQuery? Parse(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return null;
        }

        var terms = input
            .Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(Sanitize)
            .Where(term => term.Length > 0)
            .Select(term => term.ToLowerInvariant())
            .Distinct()
            .Take(MaxTerms)
            .ToList();

        if (terms.Count == 0)
        {
            return null;
        }

        var condition = string.Join(" AND ", terms.Select(term => $"\"{term}*\""));
        return new FullTextQuery(condition, terms);
    }

    // Mantém só letras, dígitos e alguns símbolos comuns em nomes de tecnologias (c#, c++, .net, node-js).
    // Aspas, parênteses, '*', '~', '&', '|' etc. são removidos, então a condição nunca quebra a sintaxe do CONTAINS.
    private static string Sanitize(string term)
    {
        var builder = new StringBuilder(term.Length);
        foreach (var c in term)
        {
            if (char.IsLetterOrDigit(c) || c is '-' or '_' or '.' or '#' or '+')
            {
                builder.Append(c);
            }
        }

        var sanitized = builder.ToString().Trim('-', '_', '.');
        return sanitized.Length > MaxTermLength ? sanitized[..MaxTermLength] : sanitized;
    }
}
