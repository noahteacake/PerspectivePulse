using PerspectivePulse.Models;

namespace PerspectivePulse.Services;

public interface IGeminiService
{
    Task<List<GeminiAuthorDto>> ExtractAndClassifyAuthorsAsync(
        string scrubbedText);

    Task<GeminiAuthorDto?> EnrichAuthorAsync(
        string authorName,
        string workTitle);
}
