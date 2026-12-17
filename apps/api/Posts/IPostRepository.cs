using Api.Contracts;

namespace Api.Posts;

public sealed record PostSearch(
    FullTextQuery? Query,
    IReadOnlyList<string> Tags,
    bool Popular,
    int Page,
    int PageSize,
    Guid? CurrentUserId,
    Guid? AuthorId = null,
    Guid? LikedBy = null,
    Guid? SharedBy = null);

public sealed record NewPost(
    Guid AuthorId,
    string Title,
    string Description,
    string? Code,
    string? ThumbnailUrl,
    IReadOnlyList<string> Tags);

public enum CreateCommentStatus
{
    Created,
    PostNotFound,
    ParentNotFound,
}

public sealed record CreateCommentResult(CreateCommentStatus Status, Guid CommentId = default);

public interface IPostRepository
{
    Task<PagedResponse<PostSummaryResponse>> SearchAsync(PostSearch search, CancellationToken cancellationToken = default);

    Task<PostDetailsResponse?> FindAsync(Guid postId, Guid? currentUserId, CancellationToken cancellationToken = default);

    Task<Guid> CreateAsync(NewPost post, CancellationToken cancellationToken = default);

    /// <summary>Curte o post (idempotente). Retorna <c>false</c> se o post não existe.</summary>
    Task<bool> LikeAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Remove a curtida (idempotente). Retorna <c>false</c> se o post não existe.</summary>
    Task<bool> UnlikeAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Registra o compartilhamento (idempotente). Retorna <c>false</c> se o post não existe.</summary>
    Task<bool> ShareAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Remove o compartilhamento (idempotente). Retorna <c>false</c> se o post não existe.</summary>
    Task<bool> UnshareAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);

    /// <summary>Comentários raiz paginados, com as respostas. <c>null</c> se o post não existe.</summary>
    Task<PagedResponse<CommentResponse>?> ListCommentsAsync(
        Guid postId, int page, int pageSize, CancellationToken cancellationToken = default);

    Task<CommentResponse?> FindCommentAsync(Guid postId, Guid commentId, CancellationToken cancellationToken = default);

    Task<CreateCommentResult> CreateCommentAsync(
        Guid postId, Guid authorId, string body, Guid? parentId, CancellationToken cancellationToken = default);

    Task<PagedResponse<TagResponse>> ListTagsAsync(
        bool byName, int page, int pageSize, CancellationToken cancellationToken = default);
}
