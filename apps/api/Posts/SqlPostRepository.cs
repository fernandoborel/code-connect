using Api.Contracts;
using Api.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace Api.Posts;

/// <summary>Posts, curtidas, compartilhamentos, comentários e tags no SQL Server via EF Core. Registrado como scoped.</summary>
public sealed class SqlPostRepository(AppDbContext db, TimeProvider timeProvider) : IPostRepository
{
    private const int UniqueIndexViolation = 2601;
    private const int UniqueConstraintViolation = 2627;

    public async Task<PagedResponse<PostSummaryResponse>> SearchAsync(
        PostSearch search, CancellationToken cancellationToken = default)
    {
        var posts = db.Posts.AsNoTracking();

        if (search.Query is { } query)
        {
            var condition = query.Condition;
            var terms = query.Terms.ToArray();
            // CONTAINS usa o índice full-text (migration AddPostsFullTextIndex); tags casam por prefixo, como o texto.
            posts = posts.Where(p =>
                EF.Functions.Contains(p.Title, condition)
                || EF.Functions.Contains(p.Description, condition)
                || EF.Functions.Contains(p.Code!, condition)
                || p.Tags.Any(t => terms.Any(term => t.NormalizedName.StartsWith(term))));
        }

        foreach (var tag in search.Tags)
        {
            posts = posts.Where(p => p.Tags.Any(t => t.NormalizedName == tag));
        }

        // Abas do perfil: posts do autor, curtidos ou compartilhados por um usuário.
        if (search.AuthorId is { } authorId)
        {
            posts = posts.Where(p => p.AuthorId == authorId);
        }

        if (search.LikedBy is { } likedBy)
        {
            posts = posts.Where(p => db.PostLikes.Any(l => l.PostId == p.Id && l.UserId == likedBy));
        }

        if (search.SharedBy is { } sharedBy)
        {
            posts = posts.Where(p => db.PostShares.Any(s => s.PostId == p.Id && s.UserId == sharedBy));
        }

        var totalCount = await posts.CountAsync(cancellationToken);

        var ordered = search.Popular
            ? posts.OrderByDescending(p => p.LikesCount).ThenByDescending(p => p.CreatedAt).ThenBy(p => p.Id)
            : posts.OrderByDescending(p => p.CreatedAt).ThenBy(p => p.Id);

        var currentUserId = search.CurrentUserId;
        var items = await ordered
            .Skip((search.Page - 1) * search.PageSize)
            .Take(search.PageSize)
            .Select(p => new PostSummaryResponse(
                p.Id,
                p.Title,
                p.Description,
                p.ThumbnailUrl,
                p.Tags.OrderBy(t => t.Name).Select(t => t.Name).ToList(),
                new AuthorResponse(p.Author!.Id, p.Author.Name, p.Author.Handle, p.Author.AvatarUrl),
                p.LikesCount,
                p.CommentsCount,
                p.SharesCount,
                currentUserId != null && db.PostLikes.Any(l => l.PostId == p.Id && l.UserId == currentUserId),
                currentUserId != null && db.PostShares.Any(s => s.PostId == p.Id && s.UserId == currentUserId),
                p.CreatedAt))
            .ToListAsync(cancellationToken);

        return new PagedResponse<PostSummaryResponse>(items, search.Page, search.PageSize, totalCount);
    }

    public Task<PostDetailsResponse?> FindAsync(
        Guid postId, Guid? currentUserId, CancellationToken cancellationToken = default) =>
        db.Posts.AsNoTracking()
            .Where(p => p.Id == postId)
            .Select(p => new PostDetailsResponse(
                p.Id,
                p.Title,
                p.Description,
                p.Code,
                p.ThumbnailUrl,
                p.Tags.OrderBy(t => t.Name).Select(t => t.Name).ToList(),
                new AuthorResponse(p.Author!.Id, p.Author.Name, p.Author.Handle, p.Author.AvatarUrl),
                p.LikesCount,
                p.CommentsCount,
                p.SharesCount,
                currentUserId != null && db.PostLikes.Any(l => l.PostId == p.Id && l.UserId == currentUserId),
                currentUserId != null && db.PostShares.Any(s => s.PostId == p.Id && s.UserId == currentUserId),
                p.CreatedAt))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<Guid> CreateAsync(NewPost newPost, CancellationToken cancellationToken = default)
    {
        var normalized = newPost.Tags.ToDictionary(Tag.Normalize, name => name.Trim());
        var keys = normalized.Keys.ToArray();
        var tags = await db.Tags.Where(t => keys.Contains(t.NormalizedName)).ToListAsync(cancellationToken);
        foreach (var (key, name) in normalized)
        {
            if (!tags.Any(t => t.NormalizedName == key))
            {
                tags.Add(new Tag { Id = Guid.NewGuid(), Name = name, NormalizedName = key });
            }
        }

        var post = new Post
        {
            Id = Guid.NewGuid(),
            AuthorId = newPost.AuthorId,
            Title = newPost.Title,
            Description = newPost.Description,
            Code = newPost.Code,
            ThumbnailUrl = newPost.ThumbnailUrl,
            CreatedAt = timeProvider.GetUtcNow(),
            Tags = tags,
        };

        db.Posts.Add(post);
        await db.SaveChangesAsync(cancellationToken);
        return post.Id;
    }

    public async Task<bool> LikeAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        if (!await db.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
        {
            return false;
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var like = new PostLike { PostId = postId, UserId = userId, CreatedAt = timeProvider.GetUtcNow() };
        db.PostLikes.Add(like);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            // Já curtido: PUT é idempotente.
            db.Entry(like).State = EntityState.Detached;
            await transaction.RollbackAsync(cancellationToken);
            return true;
        }

        await db.Posts
            .Where(p => p.Id == postId)
            .ExecuteUpdateAsync(set => set.SetProperty(p => p.LikesCount, p => p.LikesCount + 1), cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<bool> UnlikeAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        if (!await db.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
        {
            return false;
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var deleted = await db.PostLikes
            .Where(l => l.PostId == postId && l.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);
        if (deleted > 0)
        {
            await db.Posts
                .Where(p => p.Id == postId)
                .ExecuteUpdateAsync(set => set.SetProperty(p => p.LikesCount, p => p.LikesCount - deleted), cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<bool> ShareAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        if (!await db.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
        {
            return false;
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var share = new PostShare { PostId = postId, UserId = userId, CreatedAt = timeProvider.GetUtcNow() };
        db.PostShares.Add(share);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            // Já compartilhado: PUT é idempotente.
            db.Entry(share).State = EntityState.Detached;
            await transaction.RollbackAsync(cancellationToken);
            return true;
        }

        await db.Posts
            .Where(p => p.Id == postId)
            .ExecuteUpdateAsync(set => set.SetProperty(p => p.SharesCount, p => p.SharesCount + 1), cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<bool> UnshareAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        if (!await db.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
        {
            return false;
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var deleted = await db.PostShares
            .Where(s => s.PostId == postId && s.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);
        if (deleted > 0)
        {
            await db.Posts
                .Where(p => p.Id == postId)
                .ExecuteUpdateAsync(set => set.SetProperty(p => p.SharesCount, p => p.SharesCount - deleted), cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<PagedResponse<CommentResponse>?> ListCommentsAsync(
        Guid postId, int page, int pageSize, CancellationToken cancellationToken = default)
    {
        if (!await db.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
        {
            return null;
        }

        var roots = db.Comments.AsNoTracking().Where(c => c.PostId == postId && c.ParentId == null);
        var totalCount = await roots.CountAsync(cancellationToken);
        var items = await ProjectComments(
                roots.OrderBy(c => c.CreatedAt).ThenBy(c => c.Id).Skip((page - 1) * pageSize).Take(pageSize))
            .ToListAsync(cancellationToken);

        return new PagedResponse<CommentResponse>(items, page, pageSize, totalCount);
    }

    public Task<CommentResponse?> FindCommentAsync(
        Guid postId, Guid commentId, CancellationToken cancellationToken = default) =>
        ProjectComments(db.Comments.AsNoTracking().Where(c => c.PostId == postId && c.Id == commentId))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<CreateCommentResult> CreateCommentAsync(
        Guid postId, Guid authorId, string body, Guid? parentId, CancellationToken cancellationToken = default)
    {
        if (!await db.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
        {
            return new CreateCommentResult(CreateCommentStatus.PostNotFound);
        }

        Guid? rootId = null;
        if (parentId is { } id)
        {
            var parent = await db.Comments.AsNoTracking()
                .Where(c => c.Id == id && c.PostId == postId)
                .Select(c => new { c.Id, c.ParentId })
                .SingleOrDefaultAsync(cancellationToken);
            if (parent is null)
            {
                return new CreateCommentResult(CreateCommentStatus.ParentNotFound);
            }

            // Um único nível de respostas: responder a uma resposta vira resposta do comentário raiz.
            rootId = parent.ParentId ?? parent.Id;
        }

        var comment = new Comment
        {
            Id = Guid.NewGuid(),
            PostId = postId,
            AuthorId = authorId,
            ParentId = rootId,
            Body = body,
            CreatedAt = timeProvider.GetUtcNow(),
        };

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        db.Comments.Add(comment);
        await db.SaveChangesAsync(cancellationToken);
        await db.Posts
            .Where(p => p.Id == postId)
            .ExecuteUpdateAsync(set => set.SetProperty(p => p.CommentsCount, p => p.CommentsCount + 1), cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return new CreateCommentResult(CreateCommentStatus.Created, comment.Id);
    }

    public async Task<PagedResponse<TagResponse>> ListTagsAsync(
        bool byName, int page, int pageSize, CancellationToken cancellationToken = default)
    {
        var tags = db.Tags.AsNoTracking().Select(t => new { t.Name, PostCount = t.Posts.Count });
        var totalCount = await tags.CountAsync(cancellationToken);
        var ordered = byName
            ? tags.OrderBy(t => t.Name)
            : tags.OrderByDescending(t => t.PostCount).ThenBy(t => t.Name);

        var items = await ordered
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new TagResponse(t.Name, t.PostCount))
            .ToListAsync(cancellationToken);

        return new PagedResponse<TagResponse>(items, page, pageSize, totalCount);
    }

    private static IQueryable<CommentResponse> ProjectComments(IQueryable<Comment> comments) =>
        comments.Select(c => new CommentResponse(
            c.Id,
            c.ParentId,
            c.Body,
            new AuthorResponse(c.Author!.Id, c.Author.Name, c.Author.Handle, c.Author.AvatarUrl),
            c.CreatedAt,
            c.Replies
                .OrderBy(r => r.CreatedAt)
                .ThenBy(r => r.Id)
                .Select(r => new CommentResponse(
                    r.Id,
                    r.ParentId,
                    r.Body,
                    new AuthorResponse(r.Author!.Id, r.Author.Name, r.Author.Handle, r.Author.AvatarUrl),
                    r.CreatedAt,
                    new List<CommentResponse>()))
                .ToList()));

    private static bool IsUniqueViolation(DbUpdateException ex) =>
        ex.InnerException is SqlException { Number: UniqueIndexViolation or UniqueConstraintViolation };
}
