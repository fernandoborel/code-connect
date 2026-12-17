using Api.Contracts;
using Api.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace Api.Users;

/// <summary>Repositório de usuários no SQL Server via EF Core. Registrado como scoped.</summary>
public sealed class SqlUserRepository(AppDbContext db) : IUserRepository
{
    // Violação de índice único / chave primária no SQL Server.
    private const int UniqueIndexViolation = 2601;
    private const int UniqueConstraintViolation = 2627;

    /// <summary>Nome do índice único de <see cref="User.Handle"/> (ver <see cref="AppDbContext"/>).</summary>
    private const string HandleIndexName = "IX_Users_Handle";

    // Tentativas quando outro cadastro concorrente pega o mesmo handle entre a consulta e o INSERT.
    private const int MaxHandleAttempts = 3;

    public async Task<bool> TryAddAsync(User user, CancellationToken cancellationToken = default)
    {
        for (var attempt = 1; ; attempt++)
        {
            user.Handle = await NextFreeHandleAsync(user.Name, cancellationToken);
            db.Users.Add(user);
            try
            {
                await db.SaveChangesAsync(cancellationToken);
                return true;
            }
            catch (DbUpdateException ex) when (UniqueViolation(ex) is { } violation)
            {
                db.Entry(user).State = EntityState.Detached;
                if (!violation.Message.Contains(HandleIndexName, StringComparison.Ordinal))
                {
                    // O índice único em NormalizedEmail garante a unicidade mesmo com cadastros concorrentes.
                    return false;
                }

                if (attempt == MaxHandleAttempts)
                {
                    throw;
                }
            }
        }
    }

    public Task<User?> FindByEmailAsync(string email, CancellationToken cancellationToken = default)
    {
        var normalized = User.NormalizeEmail(email);
        return db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.NormalizedEmail == normalized, cancellationToken);
    }

    public Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.Id == id, cancellationToken);

    public async Task<ProfileResponse?> FindProfileAsync(string handle, CancellationToken cancellationToken = default)
    {
        var normalized = UserHandle.Normalize(handle);
        var user = await db.Users.AsNoTracking()
            .Where(u => u.Handle == normalized)
            .Select(u => new { u.Id, u.Name, u.Handle, u.Bio, u.AvatarUrl, u.CreatedAt })
            .SingleOrDefaultAsync(cancellationToken);
        if (user is null)
        {
            return null;
        }

        var postIds = db.Posts.Where(p => p.AuthorId == user.Id).Select(p => p.Id);
        var postsCount = await postIds.CountAsync(cancellationToken);

        // Conexões: pessoas distintas que curtiram ou comentaram os posts do usuário (UNION já remove repetidos).
        var likers = db.PostLikes.Where(l => postIds.Contains(l.PostId) && l.UserId != user.Id).Select(l => l.UserId);
        var commenters = db.Comments.Where(c => postIds.Contains(c.PostId) && c.AuthorId != user.Id).Select(c => c.AuthorId);
        var connectionsCount = await likers.Union(commenters).CountAsync(cancellationToken);

        return new ProfileResponse(
            user.Id, user.Name, user.Handle, user.Bio, user.AvatarUrl, postsCount, connectionsCount, user.CreatedAt);
    }

    public Task UpdatePasswordHashAsync(User user, CancellationToken cancellationToken = default) =>
        db.Users
            .Where(u => u.Id == user.Id)
            .ExecuteUpdateAsync(set => set.SetProperty(u => u.PasswordHash, user.PasswordHash), cancellationToken);

    public async Task<UpdateProfileStatus> UpdateProfileAsync(
        Guid userId, string name, string handle, string? bio, CancellationToken cancellationToken = default)
    {
        try
        {
            var updated = await db.Users
                .Where(u => u.Id == userId)
                .ExecuteUpdateAsync(
                    set => set
                        .SetProperty(u => u.Name, name)
                        .SetProperty(u => u.Handle, handle)
                        .SetProperty(u => u.Bio, bio),
                    cancellationToken);
            return updated > 0 ? UpdateProfileStatus.Updated : UpdateProfileStatus.NotFound;
        }
        catch (Exception ex) when (UniqueViolation(ex) is not null)
        {
            // O índice único em Handle resolve a corrida entre duas pessoas escolhendo o mesmo handle.
            return UpdateProfileStatus.HandleTaken;
        }
    }

    public async Task<bool> UpdateAvatarAsync(Guid userId, string? avatarUrl, CancellationToken cancellationToken = default) =>
        await db.Users
            .Where(u => u.Id == userId)
            .ExecuteUpdateAsync(set => set.SetProperty(u => u.AvatarUrl, avatarUrl), cancellationToken) > 0;

    private async Task<string> NextFreeHandleAsync(string name, CancellationToken cancellationToken)
    {
        var baseHandle = UserHandle.From(name);
        var taken = (await db.Users.AsNoTracking()
                .Where(u => u.Handle.StartsWith(baseHandle))
                .Select(u => u.Handle)
                .ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.Ordinal);
        return UserHandle.Candidates(name).First(candidate => !taken.Contains(candidate));
    }

    /// <summary>A <see cref="SqlException"/> de violação de unicidade (direta ou interna), se houver.</summary>
    private static SqlException? UniqueViolation(Exception ex) =>
        (ex as SqlException ?? ex.InnerException as SqlException) is
        {
            Number: UniqueIndexViolation or UniqueConstraintViolation,
        } sql
            ? sql
            : null;
}
