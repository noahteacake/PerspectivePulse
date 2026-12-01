using PerspectivePulse.Services;
namespace PerspectivePulse.Services
{
    public interface ITextScrubberService
    {
        string ScrubBoilerplate(string rawText);
    }
}
