using System.Text;
using UglyToad.PdfPig;

namespace PerspectivePulse.Services;

public interface ITextExtractorService
{
    Task<string> ExtractTextAsync(IFormFile file);
}
