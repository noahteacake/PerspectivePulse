using System.Text;

namespace PerspectivePulse.Services;

public static class UploadValidationService
{
    public const long MaxFileSize = 10 * 1024 * 1024;

    public static async Task<string?> ValidateAsync(IFormFile file)
    {
        if (file.Length <= 0)
        {
            return "The uploaded file is empty.";
        }

        if (file.Length > MaxFileSize)
        {
            return "The uploaded file exceeds the 10 MB limit.";
        }

        var extension = Path.GetExtension(file.FileName);

        if (!extension.Equals(".pdf", StringComparison.OrdinalIgnoreCase) &&
            !extension.Equals(".txt", StringComparison.OrdinalIgnoreCase))
        {
            return "Only PDF and TXT files are supported.";
        }

        await using var stream = file.OpenReadStream();

        if (extension.Equals(".pdf", StringComparison.OrdinalIgnoreCase))
        {
            var header = new byte[5];
            var bytesRead = await stream.ReadAsync(header);

            if (bytesRead < 5 ||
                Encoding.ASCII.GetString(header) != "%PDF-")
            {
                return "The file is not a valid PDF.";
            }

            return null;
        }

        var textSample = new byte[Math.Min(4096, (int)file.Length)];
        var sampleBytesRead = await stream.ReadAsync(textSample);

        if (textSample[..sampleBytesRead].Contains((byte)0))
        {
            return "The TXT file contains binary data.";
        }

        return null;
    }
}