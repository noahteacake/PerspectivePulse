using System.Text;
using UglyToad.PdfPig;

namespace PerspectivePulse.Services
{
    public class TextExtractorService : ITextExtractorService
    {
        public async Task<string> ExtractTextAsync(IFormFile file)
        {
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

            if (extension == ".txt")
            {
                using var reader = new StreamReader(file.OpenReadStream());
                return await reader.ReadToEndAsync();
            }

            if (extension == ".pdf")
            {
                using var memoryStream = new MemoryStream();
                await file.CopyToAsync(memoryStream);
                memoryStream.Position = 0;

                var sb = new StringBuilder();
                using var document = PdfDocument.Open(memoryStream);
                foreach (var page in document.GetPages())
                {
                    sb.AppendLine(page.Text);
                }
                return sb.ToString();
            }

            throw new NotSupportedException("Only .txt and .pdf files are supported.");
        }
    }
}
