namespace Api.Media;

/// <summary>Detecta o formato pelos primeiros bytes do arquivo (não confia no Content-Type nem na extensão).</summary>
public static class ImageFormat
{
    public const long MaxBytes = 2 * 1024 * 1024;

    /// <summary>Extensão (<c>.png</c>, <c>.jpg</c>, <c>.webp</c>) ou <c>null</c> se não for um formato aceito.</summary>
    public static string? DetectExtension(ReadOnlySpan<byte> header)
    {
        if (header.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))
        {
            return ".png";
        }

        if (header.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]))
        {
            return ".jpg";
        }

        // RIFF....WEBP
        if (header.Length >= 12
            && header[..4].SequenceEqual("RIFF"u8)
            && header[8..12].SequenceEqual("WEBP"u8))
        {
            return ".webp";
        }

        return null;
    }
}
