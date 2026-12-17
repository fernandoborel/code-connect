namespace Api.Users;

public interface IUserRepository
{
    /// <summary>Adiciona o usuário. Retorna <c>false</c> se o email já estiver cadastrado.</summary>
    Task<bool> TryAddAsync(User user, CancellationToken cancellationToken = default);

    Task<User?> FindByEmailAsync(string email, CancellationToken cancellationToken = default);

    Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken = default);

    /// <summary>Persiste um novo hash de senha (ex.: rehash após login).</summary>
    Task UpdatePasswordHashAsync(User user, CancellationToken cancellationToken = default);
}
