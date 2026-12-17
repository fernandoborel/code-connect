using Api.Contracts;
using Api.Posts;

namespace Api.Endpoints;

public static class TagsEndpoints
{
    private const int DefaultPageSize = 10;

    public static IEndpointRouteBuilder MapTagsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/tags").WithTags("Tags");

        group.MapGet("/", ListTags)
            .WithName("ListTags")
            .WithSummary("Lista as tags")
            .WithDescription("Público. Ordenação -postCount (mais usadas, padrão) ou name; paginada.")
            .ProducesValidationProblem();

        return app;
    }

    private static Task<PagedResponse<TagResponse>> ListTags(
        [AsParameters] TagListQuery query,
        IPostRepository posts,
        CancellationToken cancellationToken) =>
        posts.ListTagsAsync(
            byName: query.Sort == TagListQuery.SortName,
            page: query.Page ?? 1,
            pageSize: query.PageSize ?? DefaultPageSize,
            cancellationToken);
}
