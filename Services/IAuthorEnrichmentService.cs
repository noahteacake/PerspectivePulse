using PerspectivePulse.Models;

namespace PerspectivePulse.Services;

public interface IAuthorEnrichmentService
{
    Task<GeminiAuthorDto?> EnrichAsync(
        string authorName,
        string workTitle,
        CancellationToken cancellationToken = default);
}
