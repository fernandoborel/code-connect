namespace Api.Media;

/// <summary>Grava as imagens em <c>wwwroot/media/uploads</c>, servidas por <c>UseStaticFiles</c>.</summary>
public sealed class LocalImageStorage(IWebHostEnvironment environment) : IImageStorage
{
    private const string PublicPrefix = "/media/uploads/";

    private string Directory =>
        Path.Combine(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"), "media", "uploads");

    public async Task<string?> SaveAsync(IFormFile file, CancellationToken cancellationToken = default)
    {
        if (file.Length is 0 or > ImageFormat.MaxBytes)
        {
            return null;
        }

        await using var input = file.OpenReadStream();
        var header = new byte[12];
        var read = await input.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, cancellationToken);
        var extension = ImageFormat.DetectExtension(header.AsSpan(0, read));
        if (extension is null)
        {
            return null;
        }

        System.IO.Directory.CreateDirectory(Directory);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        input.Position = 0;
        await using (var output = File.Create(Path.Combine(Directory, fileName)))
        {
            await input.CopyToAsync(output, cancellationToken);
        }

        return PublicPrefix + fileName;
    }

    public void Delete(string url)
    {
        if (!url.StartsWith(PublicPrefix, StringComparison.Ordinal))
        {
            return;
        }

        // Só o nome do arquivo: impede path traversal.
        var path = Path.Combine(Directory, Path.GetFileName(url));
        if (File.Exists(path))
        {
            File.Delete(path);
        }
    }
}
