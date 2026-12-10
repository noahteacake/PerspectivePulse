using PerspectivePulse.Models;

namespace PerspectivePulse.Services;

public sealed class AuthorEnrichmentService : IAuthorEnrichmentService
{
    private readonly IGeminiService _geminiService;

    public AuthorEnrichmentService(IGeminiService geminiService)
    {
        _geminiService = geminiService;
    }

    public async Task<GeminiAuthorDto?> EnrichAsync(
        string authorName,
        string workTitle,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(authorName))
        {
            throw new ArgumentException(
                "An author name is required.",
                nameof(authorName));
        }

        if (string.IsNullOrWhiteSpace(workTitle))
        {
            throw new ArgumentException(
                "A work title is required.",
                nameof(workTitle));
        }

        return await _geminiService.EnrichAuthorAsync(
            authorName,
            workTitle);
    }
}