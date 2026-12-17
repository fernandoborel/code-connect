using System.Security.Claims;
using Api.Auth;
using Api.Contracts;
using Api.Media;
using Api.Posts;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Api.Endpoints;

public static class PostsEndpoints
{
    private const int DefaultPageSize = 12;
    private const int DefaultCommentsPageSize = 20;

    public static IEndpointRouteBuilder MapPostsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/posts").WithTags("Posts");

        group.MapGet("/", ListPosts)
            .WithName("ListPosts")
            .WithSummary("Lista os posts do feed")
            .WithDescription(
                "Público. Busca full-text (q), filtro por tags, ordenação (-createdAt | -likes) e paginação. " +
                "authorId, likedBy e sharedBy filtram pelas abas do perfil. " +
                "Com token, likedByMe/sharedByMe indicam se o usuário curtiu/compartilhou cada post.")
            .ProducesValidationProblem();

        group.MapGet("/{postId:guid}", GetPost)
            .WithName("GetPost")
            .WithSummary("Retorna um post com o código");

        group.MapPost("/", CreatePost)
            .WithName("CreatePost")
            .WithSummary("Publica um post")
            .WithDescription("multipart/form-data com title, description, code (opcional), tags (1 a 5) e thumbnail (opcional).")
            .RequireAuthorization()
            // Autenticação é só por Bearer (sem cookies), então não há risco de CSRF no formulário.
            .DisableAntiforgery()
            .Accepts<CreatePostForm>("multipart/form-data")
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapPut("/{postId:guid}/likes/me", LikePost)
            .WithName("LikePost")
            .WithSummary("Curte o post (idempotente)")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapDelete("/{postId:guid}/likes/me", UnlikePost)
            .WithName("UnlikePost")
            .WithSummary("Remove a curtida do post (idempotente)")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapPut("/{postId:guid}/shares/me", SharePost)
            .WithName("SharePost")
            .WithSummary("Registra que o usuário compartilhou o post (idempotente)")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapDelete("/{postId:guid}/shares/me", UnsharePost)
            .WithName("UnsharePost")
            .WithSummary("Remove o compartilhamento do post (idempotente)")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapGet("/{postId:guid}/comments", ListComments)
            .WithName("ListComments")
            .WithSummary("Lista os comentários raiz do post, com as respostas")
            .ProducesValidationProblem();

        group.MapGet("/{postId:guid}/comments/{commentId:guid}", GetComment)
            .WithName("GetComment")
            .WithSummary("Retorna um comentário");

        group.MapPost("/{postId:guid}/comments", CreateComment)
            .WithName("CreateComment")
            .WithSummary("Comenta ou responde um comentário")
            .RequireAuthorization()
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        return app;
    }

    private static Task<PagedResponse<PostSummaryResponse>> ListPosts(
        [AsParameters] PostListQuery query,
        ClaimsPrincipal principal,
        IPostRepository posts,
        CancellationToken cancellationToken)
    {
        var tags = (query.Tags ?? [])
            .Where(tag => !string.IsNullOrWhiteSpace(tag))
            .Select(Tag.Normalize)
            .Distinct()
            .ToList();

        var search = new PostSearch(
            FullTextQuery.Parse(query.Q),
            tags,
            Popular: query.Sort == PostListQuery.SortPopular,
            Page: query.Page ?? 1,
            PageSize: query.PageSize ?? DefaultPageSize,
            CurrentUserId: principal.GetUserId(),
            AuthorId: query.AuthorId,
            LikedBy: query.LikedBy,
            SharedBy: query.SharedBy);

        return posts.SearchAsync(search, cancellationToken);
    }

    private static async Task<Results<Ok<PostDetailsResponse>, NotFound<ProblemDetails>>> GetPost(
        Guid postId,
        ClaimsPrincipal principal,
        IPostRepository posts,
        CancellationToken cancellationToken)
    {
        var post = await posts.FindAsync(postId, principal.GetUserId(), cancellationToken);
        return post is null ? TypedResults.NotFound(PostNotFound()) : TypedResults.Ok(post);
    }

    private static async Task<Results<Created<PostDetailsResponse>, ValidationProblem, UnauthorizedHttpResult>> CreatePost(
        [FromForm] CreatePostForm form,
        ClaimsPrincipal principal,
        IPostRepository posts,
        IImageStorage images,
        CancellationToken cancellationToken)
    {
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        var tags = form.Tags.Select(tag => tag.Trim()).Where(tag => tag.Length > 0)
            .DistinctBy(Tag.Normalize, StringComparer.Ordinal)
            .ToList();
        var errors = new Dictionary<string, string[]>();
        if (tags.Count is 0 or > CreatePostForm.MaxTags)
        {
            errors["tags"] = [$"Informe de 1 a {CreatePostForm.MaxTags} tags."];
        }
        else if (tags.Any(tag => tag.Length > Api.Posts.Tag.NameMaxLength))
        {
            errors["tags"] = [$"Cada tag pode ter no máximo {Api.Posts.Tag.NameMaxLength} caracteres."];
        }

        string? thumbnailUrl = null;
        if (errors.Count == 0 && form.Thumbnail is { } thumbnail)
        {
            thumbnailUrl = await images.SaveAsync(thumbnail, cancellationToken);
            if (thumbnailUrl is null)
            {
                errors["thumbnail"] = ["Envie uma imagem PNG, JPEG ou WebP de até 2 MB."];
            }
        }

        if (errors.Count > 0)
        {
            return TypedResults.ValidationProblem(errors);
        }

        Guid postId;
        try
        {
            postId = await posts.CreateAsync(
                new NewPost(
                    userId,
                    form.Title.Trim(),
                    form.Description.Trim(),
                    string.IsNullOrWhiteSpace(form.Code) ? null : form.Code,
                    thumbnailUrl,
                    tags),
                cancellationToken);
        }
        catch
        {
            if (thumbnailUrl is not null)
            {
                images.Delete(thumbnailUrl);
            }
            throw;
        }

        var created = await posts.FindAsync(postId, userId, cancellationToken);
        return TypedResults.Created($"/api/v1/posts/{postId}", created!);
    }

    private static async Task<Results<NoContent, NotFound<ProblemDetails>, UnauthorizedHttpResult>> LikePost(
        Guid postId,
        ClaimsPrincipal principal,
        IPostRepository posts,
        CancellationToken cancellationToken)
    {
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        return await posts.LikeAsync(postId, userId, cancellationToken)
            ? TypedResults.NoContent()
            : TypedResults.NotFound(PostNotFound());
    }

    private static async Task<Results<NoContent, NotFound<ProblemDetails>, UnauthorizedHttpResult>> UnlikePost(
        Guid postId,
        ClaimsPrincipal principal,
        IPostRepository posts,
        CancellationToken cancellationToken)
    {
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        return await posts.UnlikeAsync(postId, userId, cancellationToken)
            ? TypedResults.NoContent()
            : TypedResults.NotFound(PostNotFound());
    }

    private static async Task<Results<NoContent, NotFound<ProblemDetails>, UnauthorizedHttpResult>> SharePost(
        Guid postId,
        ClaimsPrincipal principal,
        IPostRepository posts,
        CancellationToken cancellationToken)
    {
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        return await posts.ShareAsync(postId, userId, cancellationToken)
            ? TypedResults.NoContent()
            : TypedResults.NotFound(PostNotFound());
    }

    private static async Task<Results<NoContent, NotFound<ProblemDetails>, UnauthorizedHttpResult>> UnsharePost(
        Guid postId,
        ClaimsPrincipal principal,
        IPostRepository posts,
        CancellationToken cancellationToken)
    {
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        return await posts.UnshareAsync(postId, userId, cancellationToken)
            ? TypedResults.NoContent()
            : TypedResults.NotFound(PostNotFound());
    }

    private static async Task<Results<Ok<PagedResponse<CommentResponse>>, NotFound<ProblemDetails>>> ListComments(
        Guid postId,
        [AsParameters] CommentListQuery query,
        IPostRepository posts,
        CancellationToken cancellationToken)
    {
        var page = await posts.ListCommentsAsync(
            postId, query.Page ?? 1, query.PageSize ?? DefaultCommentsPageSize, cancellationToken);
        return page is null ? TypedResults.NotFound(PostNotFound()) : TypedResults.Ok(page);
    }

    private static async Task<Results<Ok<CommentResponse>, NotFound<ProblemDetails>>> GetComment(
        Guid postId,
        Guid commentId,
        IPostRepository posts,
        CancellationToken cancellationToken)
    {
        var comment = await posts.FindCommentAsync(postId, commentId, cancellationToken);
        return comment is null
            ? TypedResults.NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Comentário não encontrado",
                Detail = "Não existe um comentário com este id neste post.",
            })
            : TypedResults.Ok(comment);
    }

    private static async Task<Results<Created<CommentResponse>, ValidationProblem, NotFound<ProblemDetails>, UnauthorizedHttpResult>> CreateComment(
        Guid postId,
        CreateCommentRequest request,
        ClaimsPrincipal principal,
        IPostRepository posts,
        CancellationToken cancellationToken)
    {
        if (principal.GetUserId() is not { } userId)
        {
            return TypedResults.Unauthorized();
        }

        var body = request.Body.Trim();
        if (body.Length == 0)
        {
            return TypedResults.ValidationProblem(new Dictionary<string, string[]>
            {
                ["body"] = ["O comentário não pode ficar vazio."],
            });
        }

        var result = await posts.CreateCommentAsync(postId, userId, body, request.ParentId, cancellationToken);
        switch (result.Status)
        {
            case CreateCommentStatus.PostNotFound:
                return TypedResults.NotFound(PostNotFound());
            case CreateCommentStatus.ParentNotFound:
                return TypedResults.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["parentId"] = ["O comentário respondido não existe neste post."],
                });
        }

        var comment = await posts.FindCommentAsync(postId, result.CommentId, cancellationToken);
        return TypedResults.Created($"/api/v1/posts/{postId}/comments/{result.CommentId}", comment!);
    }

    private static ProblemDetails PostNotFound() => new()
    {
        Status = StatusCodes.Status404NotFound,
        Title = "Post não encontrado",
        Detail = "Não existe um post com este id.",
    };
}
