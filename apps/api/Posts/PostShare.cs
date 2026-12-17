namespace Api.Posts;

/// <summary>Compartilhamento de um post por um usuário (no máximo um por par post/usuário).</summary>
public sealed class PostShare
{
    public required Guid PostId { get; init; }
    public required Guid UserId { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
}
