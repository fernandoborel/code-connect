using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using Api.Posts;
using Microsoft.AspNetCore.Mvc;

namespace Api.Contracts;

[Description("Autor de um post ou comentário.")]
public sealed record AuthorResponse(
    Guid Id,
    string Name,
    [property: Description("Apelido público, único (sem o @).")]
    string Handle,
    [property: Description("URL da foto de perfil; null quando o autor não tem foto.")]
    string? AvatarUrl);

[Description("Post resumido, como aparece no feed.")]
public sealed record PostSummaryResponse(
    Guid Id,
    string Title,
    string Description,
    [property: Description("URL da imagem de capa; null quando o post não tem imagem.")]
    string? ThumbnailUrl,
    IReadOnlyList<string> Tags,
    AuthorResponse Author,
    int LikesCount,
    int CommentsCount,
    int SharesCount,
    [property: Description("Se o usuário autenticado curtiu o post (sempre false para anônimos).")]
    bool LikedByMe,
    [property: Description("Se o usuário autenticado compartilhou o post (sempre false para anônimos).")]
    bool SharedByMe,
    DateTimeOffset CreatedAt);

[Description("Post completo, com o código.")]
public sealed record PostDetailsResponse(
    Guid Id,
    string Title,
    string Description,
    string? Code,
    string? ThumbnailUrl,
    IReadOnlyList<string> Tags,
    AuthorResponse Author,
    int LikesCount,
    int CommentsCount,
    int SharesCount,
    bool LikedByMe,
    bool SharedByMe,
    DateTimeOffset CreatedAt);

/// <summary>Query string de <c>GET /api/v1/posts</c>.</summary>
public sealed class PostListQuery
{
    public const string SortRecent = "-createdAt";
    public const string SortPopular = "-likes";

    [Description("Busca full-text em título, descrição, código e tags (prefixo: \"reac\" encontra \"React\").")]
    [StringLength(200)]
    public string? Q { get; init; }

    [Description("Filtra por tags (todas precisam estar no post). Repita o parâmetro: ?tags=react&tags=css.")]
    public string[]? Tags { get; init; }

    [Description("Ordenação: -createdAt (recentes, padrão) ou -likes (populares).")]
    [AllowedValues(null, SortRecent, SortPopular)]
    public string? Sort { get; init; }

    [Description("Só os posts publicados por este usuário (aba \"Meus projetos\" do perfil).")]
    public Guid? AuthorId { get; init; }

    [Description("Só os posts curtidos por este usuário (aba \"Aprovados\" do perfil).")]
    public Guid? LikedBy { get; init; }

    [Description("Só os posts compartilhados por este usuário (aba \"Compartilhados\" do perfil).")]
    public Guid? SharedBy { get; init; }

    [Range(1, 10_000)]
    public int? Page { get; init; }

    [Range(1, 50)]
    public int? PageSize { get; init; }
}

/// <summary>Formulário multipart de <c>POST /api/v1/posts</c>.</summary>
[Description("Dados para publicar um post (multipart/form-data).")]
public sealed class CreatePostForm
{
    public const int MaxTags = 5;

    [Required, StringLength(Post.TitleMaxLength, MinimumLength = 1), Description("Nome do projeto.")]
    public string Title { get; set; } = string.Empty;

    [Required, StringLength(Post.DescriptionMaxLength, MinimumLength = 1), Description("Descrição.")]
    public string Description { get; set; } = string.Empty;

    [StringLength(Post.CodeMaxLength), Description("Trecho de código (opcional).")]
    public string? Code { get; set; }

    [Required, MinLength(1), MaxLength(MaxTags), Description("De 1 a 5 tags (repita o campo \"tags\").")]
    public string[] Tags { get; set; } = [];

    [Description("Imagem de capa (png, jpeg ou webp, até 2 MB). Opcional.")]
    [FromForm(Name = "thumbnail")]
    public IFormFile? Thumbnail { get; set; }
}

[Description("Tag com a quantidade de posts.")]
public sealed record TagResponse(string Name, int PostCount);

/// <summary>Query string de <c>GET /api/v1/tags</c>.</summary>
public sealed class TagListQuery
{
    public const string SortPopular = "-postCount";
    public const string SortName = "name";

    [Description("Ordenação: -postCount (mais usadas, padrão) ou name.")]
    [AllowedValues(null, SortPopular, SortName)]
    public string? Sort { get; init; }

    [Range(1, 10_000)]
    public int? Page { get; init; }

    [Range(1, 50)]
    public int? PageSize { get; init; }
}
