using PerspectivePulse.Models;

namespace PerspectivePulse.Services
{
    public interface IGeminiService
    {
        Task<List<GeminiAuthorDto>> ExtractAndClassifyAuthorsAsync(string scrubbedText);
    }
}
