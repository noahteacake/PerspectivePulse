using PerspectivePulse.Models;

namespace PerspectivePulse.Services;

public interface IAuditService
{
    Task<AuditResponse> AnalyzeSyllabusAsync(IFormFile file);
}