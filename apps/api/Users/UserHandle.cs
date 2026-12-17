using System.Globalization;
using System.Text;

namespace Api.Users;

/// <summary>Apelido de exibição (<c>@julio</c>) derivado do nome. Só para exibição: não é único.</summary>
public static class UserHandle
{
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

        var handle = builder.ToString().TrimEnd('.', '_');
        return handle.Length > 0 ? handle : "usuario";
    }
}
