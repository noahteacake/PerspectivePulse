using Microsoft.AspNetCore.Mvc;
using PerspectivePulse.Helpers;
using PerspectivePulse.Models;
using PerspectivePulse.Repositories;
using PerspectivePulse.Services;

namespace PerspectivePulse.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuditController : ControllerBase
{
    private readonly ITextExtractorService _textExtractor;
    private readonly IAuthorRepository _authorRepo;
    private readonly IAuditService _auditService;
    private readonly IAuthorEnrichmentService _authorEnrichmentService;
    public AuditController(
    ITextExtractorService textExtractor,
    IAuthorRepository authorRepo,
    IAuditService auditService,
    IAuthorEnrichmentService authorEnrichmentService)
    {
        _textExtractor = textExtractor;
        _authorRepo = authorRepo;
        _auditService = auditService;
        _authorEnrichmentService = authorEnrichmentService;
    }


    [HttpGet("lookups")]
    public async Task<IActionResult> GetLookups()
    {
        var religions = await _authorRepo.GetReligiousAffiliationsAsync();
        var classes = await _authorRepo.GetSocioeconomicClassesAsync();
        return Ok(new { Religions = religions, SocioeconomicClasses = classes });
    }

    [HttpPost("upload")]
    public async Task<IActionResult> UploadSyllabus(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest("No file uploaded.");

        try
        {
            var extractedText = await _textExtractor.ExtractTextAsync(file);
            return Ok(new
            {
                FileName = file.FileName,
                CharacterCount = extractedText.Length,
                Preview = extractedText.Length > 500 ? extractedText[..500] + "..." : extractedText
            });
        }
        catch (NotSupportedException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost("analyze")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> AnalyzeSyllabus(IFormFile file)
    {
        if (file == null|| file.Length == 0)
        {
            return BadRequest("No file uploaded.");
        }

        var validationError = await UploadValidationService.ValidateAsync(file);

        if (validationError is not null)
        {
            return BadRequest(validationError);
        }

        try
        {
            var result = await _auditService.AnalyzeSyllabusAsync(file);
            return Ok(result);
        }
        catch (NotSupportedException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidDataException)
        {
            return BadRequest("The uploaded PDF could not be safely processed.");
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(502, ex.Message);
        }
    }
    [HttpPost("suggest-edit")]
    public async Task<IActionResult> SuggestEdit([FromBody] SuggestedEditRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.AuthorName))
            return BadRequest("AuthorName is required.");

        await _authorRepo.InsertSuggestedEditAsync(request);
        return Ok(new { Message = "Correction flag submitted for review." });
    }

    [HttpGet("suggested-edits")]
    public async Task<IActionResult> GetPendingEdits()
    {
        var edits = await _authorRepo.GetPendingSuggestedEditsAsync();
        return Ok(edits);
    }

    [HttpPost("suggested-edits/{editId:int}/review")]
    public async Task<IActionResult> ReviewSuggestedEdit(int editId, [FromQuery] bool approve)
    {
        var updated = await _authorRepo.ReviewSuggestedEditAsync(editId, approve);
        if (!updated)
            return NotFound("Pending edit not found.");

        return Ok(new { Message = approve ? "Edit approved and author record as reviewed." : "Edit rejected." });
    }

    [HttpPost("missing-author")]
    public async Task<IActionResult> AddMissingAuthor(
        [FromBody] AddMissingAuthorRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.AuthorName))
        {
            return BadRequest("AuthorName is required.");
        }

        if (string.IsNullOrWhiteSpace(request.WorkTitle))
        {
            return BadRequest("WorkTitle is required.");
        }

        try
        {
            var enrichedAuthor = await _authorEnrichmentService.EnrichAsync(
                request.AuthorName,
                request.WorkTitle);

            if (enrichedAuthor is null ||
                string.IsNullOrWhiteSpace(enrichedAuthor.FullName))
            {
                return UnprocessableEntity(
                    "The author could not be resolved from the supplied citation.");
            }

            var normalizedName = NameNormalizer.Normalize(enrichedAuthor.FullName);

            var existingAuthors = (
                await _authorRepo.GetByNormalizedNamesAsync(new[] { normalizedName })
            ).ToList();

            var author = existingAuthors.FirstOrDefault();

            if (author is null)
            {
                var isLgbt = string.Equals(
                    enrichedAuthor.Gender,
                    "Non-binary",
                    StringComparison.OrdinalIgnoreCase)
                    ? true
                    : enrichedAuthor.IsLGBT;

                var newAuthor = new AuthorRecord
                {
                    FullName = enrichedAuthor.FullName.Trim(),
                    NormalizedName = normalizedName,
                    Gender = enrichedAuthor.Gender ?? "Unknown",
                    RaceEthnicity = enrichedAuthor.RaceEthnicity ?? "Unknown",
                    NationalityOrRegion = enrichedAuthor.NationalityOrRegion,
                    BirthYear = enrichedAuthor.BirthYear,
                    IsAbleBodied = enrichedAuthor.IsAbleBodied,
                    IsLGBT = isLgbt,
                    ReligiousAffiliationId =
                        enrichedAuthor.ReligiousAffiliationId > 0
                            ? enrichedAuthor.ReligiousAffiliationId
                            : 1,
                    OriginClassId =
                        enrichedAuthor.OriginClassId > 0
                            ? enrichedAuthor.OriginClassId
                            : 1,
                    AdultClassId =
                        enrichedAuthor.AdultClassId > 0
                            ? enrichedAuthor.AdultClassId
                            : 1,
                    DataSource = "AI_Gemini_MissingAuthor",
                    IsVerified = false,
                    CitedWorkTitle = request.WorkTitle.Trim()
                };

                await _authorRepo.InsertAuthorsAsync(new[] { newAuthor });

                author = (
                    await _authorRepo.GetByNormalizedNamesAsync(new[] { normalizedName })
                ).FirstOrDefault();

                if (author is null)
                {
                    return StatusCode(
                        StatusCodes.Status500InternalServerError,
                        "The author was inserted but could not be loaded.");
                }
            }

            return Ok(new
            {
                Author = author,
                Message = "Author added. Recalculate the syllabus breakdown on the client."
            });
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(StatusCodes.Status502BadGateway, ex.Message);
        }
    }
}

