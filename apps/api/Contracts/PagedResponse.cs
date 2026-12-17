using System.ComponentModel;

namespace Api.Contracts;

[Description("Página de uma coleção.")]
public sealed record PagedResponse<T>(
    [property: Description("Itens da página atual.")]
    IReadOnlyList<T> Items,
    [property: Description("Número da página (começa em 1).")]
    int Page,
    [property: Description("Tamanho da página.")]
    int PageSize,
    [property: Description("Total de itens em todas as páginas.")]
    int TotalCount);
