namespace Api.Posts;

/// <summary>Curtida de um usuário em um post (no máximo uma por par post/usuário).</summary>
public sealed class PostLike
{
    public required Guid PostId { get; init; }
    public required Guid UserId { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
}
