using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using Api.Posts;

namespace Api.Contracts;

[Description("Comentário; comentários raiz trazem as respostas em replies.")]
public sealed record CommentResponse(
    Guid Id,
    [property: Description("Comentário raiz desta resposta; null para comentários raiz.")]
    Guid? ParentId,
    string Body,
    AuthorResponse Author,
    DateTimeOffset CreatedAt,
    IReadOnlyList<CommentResponse> Replies);

[Description("Novo comentário ou resposta.")]
public sealed record CreateCommentRequest(
    [property: Required, StringLength(Comment.BodyMaxLength, MinimumLength = 1), Description("Texto do comentário.")]
    string Body,
    [property: Description("Comentário respondido (opcional). Responder a uma resposta vira resposta do comentário raiz.")]
    Guid? ParentId);

/// <summary>Query string de <c>GET /api/v1/posts/{postId}/comments</c>.</summary>
public sealed class CommentListQuery
{
    [Range(1, 10_000)]
    public int? Page { get; init; }

    [Range(1, 50)]
    public int? PageSize { get; init; }
}
