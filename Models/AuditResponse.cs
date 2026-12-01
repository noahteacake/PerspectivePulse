using PerspectivePulse.Models;

namespace PerspectivePulse.Models
{
    public class AuditResponse
    {
        public string FileName { get; set; } = string.Empty;
        public int TotalUniqueAuthors { get; set; }
        public int CacheHits { get; set; }
        public int AiLookups { get; set; }
        public List<AuthorRecord> Authors { get; set; } = new();
        public DemographicBreakdown Percentages { get; set; } = new();
    }
}
