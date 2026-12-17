namespace Api.Posts;

public sealed class Tag
{
    public const int NameMaxLength = 40;

    public required Guid Id { get; init; }
    public required string Name { get; init; }

    /// <summary>Nome normalizado (ver <see cref="Normalize"/>); único no banco.</summary>
    public required string NormalizedName { get; init; }

    public List<Post> Posts { get; init; } = [];

    public static string Normalize(string name) => name.Trim().ToLowerInvariant();
}
