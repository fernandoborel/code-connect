using Api.Users;

namespace Api.Posts;

/// <summary>Publicação do feed. Entidade de persistência: nunca é exposta diretamente pela API.</summary>
public sealed class Post
{
    public const int TitleMaxLength = 120;
    public const int DescriptionMaxLength = 2000;
    public const int CodeMaxLength = 20000;
    public const int ThumbnailUrlMaxLength = 300;

    public required Guid Id { get; init; }
    public required Guid AuthorId { get; init; }
    public User? Author { get; init; }

    public required string Title { get; init; }
    public required string Description { get; init; }

    /// <summary>Trecho de código exibido na página de detalhes (opcional).</summary>
    public string? Code { get; init; }

    /// <summary>URL da imagem de capa; <c>null</c> faz o front exibir o placeholder.</summary>
    public string? ThumbnailUrl { get; init; }

    public required DateTimeOffset CreatedAt { get; init; }

    /// <summary>Contadores desnormalizados (ordenação "Populares" sem COUNT por linha).</summary>
    public int LikesCount { get; set; }
    public int CommentsCount { get; set; }
    public int SharesCount { get; set; }

    public List<Tag> Tags { get; init; } = [];
}
