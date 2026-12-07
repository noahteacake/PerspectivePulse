using Microsoft.AspNetCore.Mvc;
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
    public AuditController(
    ITextExtractorService textExtractor,
    IAuthorRepository authorRepo,
    IAuditService auditService)
    {
        _textExtractor = textExtractor;
        _authorRepo = authorRepo;
        _auditService = auditService;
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
}

