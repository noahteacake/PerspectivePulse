using System.Text.RegularExpressions;

namespace PerspectivePulse.Services
{
    public class TextScrubberService : ITextScrubberService
    {
        private static readonly string[] BoilerplateKeywords =
        {
            "office hours", "grading scale", "late policy", "academic integrity",
            "plagiarism", "attendance policy", "disability services", "accommodations",
            "canvas", "blackboard", "zoom link", "final exam schedule", "course objectives"
        };

        public string ScrubBoilerplate(string rawText)
        {
            if (string.IsNullOrWhiteSpace(rawText)) return string.Empty;

            var lines = rawText.Split(new[] { "\r\n", "\r", "\n" }, StringSplitOptions.RemoveEmptyEntries);
            var filteredLines = new List<string>();

            foreach (var line in lines)
            {
                var trimmed = line.Trim();

                if (trimmed.Length < 4 || trimmed.Contains("@") || trimmed.StartsWith("http", StringComparison.OrdinalIgnoreCase))
                    continue;

                if (BoilerplateKeywords.Any(kw => trimmed.Contains(kw, StringComparison.OrdinalIgnoreCase)))
                    continue;

                var cleaned = Regex.Replace(trimmed, @"\s+", " ");
                filteredLines.Add(cleaned);
            }

            var result = string.Join("\n", filteredLines.Distinct());
            return result.Length > 15000 ? result[..15000] : result;
        }
    }
}
