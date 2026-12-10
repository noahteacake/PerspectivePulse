namespace PerspectivePulse.Models
{
    public class GeminiAuthorDto
    {
        public string FullName { get; set; } = string.Empty;

        public string? CitedWorkTitle { get; set; }

        public string? Gender { get; set; }

        public string? RaceEthnicity { get; set; }

        public string? NationalityOrRegion { get; set; }

        public int? BirthYear { get; set; }

        public bool? IsAbleBodied { get; set; }

        public bool? IsLGBT { get; set; }

        public int ReligiousAffiliationId { get; set; } = 1;

        public int OriginClassId { get; set; } = 1;

        public int AdultClassId { get; set; } = 1;
    }
}
