using Api.Contracts;

namespace Api.Users;

public enum UpdateProfileStatus
{
    Updated,
    NotFound,
    HandleTaken,
}

public interface IUserRepository
{
    /// <summary>
    /// Adiciona o usuário, gerando um <see cref="User.Handle"/> livre a partir do nome
    /// (<c>julio</c>, <c>julio2</c>...). Retorna <c>false</c> se o email já estiver cadastrado.
    /// </summary>
    Task<bool> TryAddAsync(User user, CancellationToken cancellationToken = default);

    Task<User?> FindByEmailAsync(string email, CancellationToken cancellationToken = default);

    Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken = default);

    /// <summary>Perfil público com os contadores, ou <c>null</c> se o handle não existe.</summary>
    Task<ProfileResponse?> FindProfileAsync(string handle, CancellationToken cancellationToken = default);

    /// <summary>Persiste um novo hash de senha (ex.: rehash após login).</summary>
    Task UpdatePasswordHashAsync(User user, CancellationToken cancellationToken = default);

    /// <summary>Atualiza nome, handle e bio. O handle precisa estar livre.</summary>
    Task<UpdateProfileStatus> UpdateProfileAsync(
        Guid userId, string name, string handle, string? bio, CancellationToken cancellationToken = default);

    /// <summary>Troca a URL da foto (<c>null</c> remove). Retorna <c>false</c> se o usuário não existe.</summary>
    Task<bool> UpdateAvatarAsync(Guid userId, string? avatarUrl, CancellationToken cancellationToken = default);
}
