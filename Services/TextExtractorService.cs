using System.Text;
using UglyToad.PdfPig;

namespace PerspectivePulse.Services;

public class TextExtractorService : ITextExtractorService
{
    private const int MaxPages = 100;
    private const int MaxExtractedCharacters = 1_000_000;

    public async Task<string> ExtractTextAsync(IFormFile file)
    {
        var extension = Path.GetExtension(file.FileName);

        if (extension.Equals(".txt", StringComparison.OrdinalIgnoreCase))
        {
            using var reader = new StreamReader(
                file.OpenReadStream(),
                detectEncodingFromByteOrderMarks: true);

            var text = await reader.ReadToEndAsync();

            if (text.Length > MaxExtractedCharacters)
            {
                throw new InvalidDataException("The text file contains too much text.");
            }

            return text;
        }

        if (extension.Equals(".pdf", StringComparison.OrdinalIgnoreCase))
        {
            await using var memoryStream = new MemoryStream();
            await file.CopyToAsync(memoryStream);
            memoryStream.Position = 0;

            var builder = new StringBuilder();

            using var document = PdfDocument.Open(memoryStream);

            var pageCount = 0;

            foreach (var page in document.GetPages())
            {
                pageCount++;

                if (pageCount > MaxPages)
                {
                    throw new InvalidDataException("The PDF contains too many pages.");
                }

                builder.AppendLine(page.Text);

                if (builder.Length > MaxExtractedCharacters)
                {
                    throw new InvalidDataException("The PDF contains too much text.");
                }
            }

            return builder.ToString();
        }

        throw new NotSupportedException("Only .txt and .pdf files are supported.");
    }
}
