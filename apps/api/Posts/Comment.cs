using Api.Users;

namespace Api.Posts;

/// <summary>Comentário de um post. Respostas têm <see cref="ParentId"/> (um único nível).</summary>
public sealed class Comment
{
    public const int BodyMaxLength = 1000;

    public required Guid Id { get; init; }
    public required Guid PostId { get; init; }
    public required Guid AuthorId { get; init; }
    public User? Author { get; init; }

    /// <summary>Comentário raiz ao qual esta resposta pertence; <c>null</c> para comentários raiz.</summary>
    public Guid? ParentId { get; init; }

    public required string Body { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }

    public List<Comment> Replies { get; init; } = [];
}
