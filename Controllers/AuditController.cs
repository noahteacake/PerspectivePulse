using Microsoft.AspNetCore.Mvc;
using PerspectivePulse.Repositories;
using PerspectivePulse.Services;

namespace PerspectivePulse.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuditController : ControllerBase
{
    private readonly ITextExtractorService _textExtractor;
    private readonly IAuthorRepository _authorRepo;

    public AuditController(ITextExtractorService textExtractor, IAuthorRepository authorRepo)
    {
        _textExtractor = textExtractor;
        _authorRepo = authorRepo;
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
}