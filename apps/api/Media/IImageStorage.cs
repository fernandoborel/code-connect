namespace Api.Media;

public interface IImageStorage
{
    /// <summary>
    /// Salva a imagem e retorna a URL pública (ex.: <c>/media/uploads/{id}.png</c>), ou <c>null</c> se o arquivo
    /// não for uma imagem aceita (png, jpeg ou webp, até <see cref="ImageFormat.MaxBytes"/>).
    /// </summary>
    Task<string?> SaveAsync(IFormFile file, CancellationToken cancellationToken = default);

    /// <summary>Remove uma imagem salva por <see cref="SaveAsync"/> (ex.: quando o post não pôde ser criado).</summary>
    void Delete(string url);
}
