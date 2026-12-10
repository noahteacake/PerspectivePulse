using PerspectivePulse.Helpers;
using PerspectivePulse.Models;
using PerspectivePulse.Repositories;

namespace PerspectivePulse.Services;

public class AuditService : IAuditService
{
    private readonly ITextExtractorService _textExtractor;
    private readonly ITextScrubberService _textScrubber;
    private readonly IGeminiService _geminiService;
    private readonly IAuthorRepository _authorRepo;
    private readonly IAuthorEnrichmentService _authorEnrichmentService;

    public AuditService(
        ITextExtractorService textExtractor,
        ITextScrubberService textScrubber,
        IGeminiService geminiService,
        IAuthorRepository authorRepo,
        IAuthorEnrichmentService authorEnrichmentService)
    {
        _textExtractor = textExtractor;
        _textScrubber = textScrubber;
        _geminiService = geminiService;
        _authorRepo = authorRepo;
        _authorEnrichmentService = authorEnrichmentService;
    }

    public async Task<AuditResponse> AnalyzeSyllabusAsync(IFormFile file)
    {
        var rawText = await _textExtractor.ExtractTextAsync(file);
        var scrubbedText = _textScrubber.ScrubBoilerplate(rawText);

        var aiAuthors = await _geminiService.ExtractAndClassifyAuthorsAsync(scrubbedText);
        var enrichedAuthors = new List<GeminiAuthorDto>();

        foreach (var author in aiAuthors)
        {
            if (IsInitialOnlyName(author.FullName) &&
                !string.IsNullOrWhiteSpace(author.CitedWorkTitle))
            {
                var enriched = await _authorEnrichmentService.EnrichAsync(
                    author.FullName,
                    author.CitedWorkTitle);

                enrichedAuthors.Add(enriched ?? author);
            }
            else
            {
                enrichedAuthors.Add(author);
            }
        }

        aiAuthors = enrichedAuthors;

        var uniqueCandidates = aiAuthors
            .Where(a => !string.IsNullOrWhiteSpace(a.FullName))
            .GroupBy(a => NameNormalizer.Normalize(a.FullName))
            .Where(g => !string.IsNullOrEmpty(g.Key))
            .ToDictionary(g => g.Key, g => g.First());

        if (!uniqueCandidates.Any())
        {
            return new AuditResponse { FileName = file.FileName };
        }

        var cachedAuthors = (await _authorRepo.GetByNormalizedNamesAsync(uniqueCandidates.Keys)).ToList();
        var cachedLookup = cachedAuthors.ToDictionary(a => a.NormalizedName, a => a);

        var newAuthorsToInsert = new List<AuthorRecord>();

        foreach (var kvp in uniqueCandidates)
        {
            if (!cachedLookup.ContainsKey(kvp.Key))
            {
                var dto = kvp.Value;
                bool? isLgbt = string.Equals(dto.Gender, "Non-binary", StringComparison.OrdinalIgnoreCase)
                    ? true
                    : dto.IsLGBT;

                newAuthorsToInsert.Add(new AuthorRecord
                {
                    FullName = dto.FullName.Trim(),
                    NormalizedName = kvp.Key,
                    CitedWorkTitle = dto.CitedWorkTitle,
                    Gender = dto.Gender ?? "Unknown",
                    RaceEthnicity = dto.RaceEthnicity ?? "Unknown",
                    NationalityOrRegion = dto.NationalityOrRegion,
                    BirthYear = dto.BirthYear,
                    IsAbleBodied = dto.IsAbleBodied,
                    IsLGBT = isLgbt,
                    ReligiousAffiliationId = dto.ReligiousAffiliationId > 0 ? dto.ReligiousAffiliationId : 1,
                    OriginClassId = dto.OriginClassId > 0 ? dto.OriginClassId : 1,
                    AdultClassId = dto.AdultClassId > 0 ? dto.AdultClassId : 1,
                    DataSource = "AI_Gemini",
                    IsVerified = false
                });
            }
        }

        if (newAuthorsToInsert.Any())
        {
            await _authorRepo.InsertAuthorsAsync(newAuthorsToInsert);
            cachedAuthors = (await _authorRepo.GetByNormalizedNamesAsync(uniqueCandidates.Keys)).ToList();
        }

        var breakdown = CalculatePercentages(cachedAuthors);

        return new AuditResponse
        {
            FileName = file.FileName,
            TotalUniqueAuthors = cachedAuthors.Count,
            CacheHits = cachedAuthors.Count - newAuthorsToInsert.Count,
            AiLookups = newAuthorsToInsert.Count,
            Authors = cachedAuthors.OrderBy(a => a.FullName).ToList(),
            Percentages = breakdown
        };
    }

    private static DemographicBreakdown CalculatePercentages(List<AuthorRecord> authors)
    {
        int total = authors.Count;
        if (total == 0) return new DemographicBreakdown();

        double Pct(int count) => Math.Round((double)count / total * 100, 1);

        int whiteMaleCount = authors.Count(a =>
            string.Equals(a.Gender, "Male", StringComparison.OrdinalIgnoreCase) &&
            string.Equals(a.RaceEthnicity, "White", StringComparison.OrdinalIgnoreCase));

        return new DemographicBreakdown
        {
            ByGender = authors
                .GroupBy(a => a.Gender ?? "Unknown")
                .ToDictionary(g => g.Key, g => Pct(g.Count())),

            ByRaceEthnicity = authors
                .GroupBy(a => a.RaceEthnicity ?? "Unknown")
                .ToDictionary(g => g.Key, g => Pct(g.Count())),

            ByReligiousAffiliation = authors
                .GroupBy(a => a.ReligiousAffiliationName ?? "Unknown / Unspecified")
                .ToDictionary(g => g.Key, g => Pct(g.Count())),

            ByAdultClass = authors
                .GroupBy(a => a.AdultClassName ?? "Unknown / Unspecified")
                .ToDictionary(g => g.Key, g => Pct(g.Count())),

            PercentLGBT = Pct(authors.Count(a => a.IsLGBT == true)),
            PercentDisabled = Pct(authors.Count(a => a.IsAbleBodied == false)),
            PercentWhiteMale = Pct(whiteMaleCount)
        };
    }

    private static bool IsInitialOnlyName(string? name)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            return false;
        }

        return System.Text.RegularExpressions.Regex.IsMatch(
            name.Trim(),
            @"^[^,]+,\s*[A-Z]\.?$",
            System.Text.RegularExpressions.RegexOptions.IgnoreCase);
    }
}
