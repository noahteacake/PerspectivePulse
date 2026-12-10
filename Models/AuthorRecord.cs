namespace PerspectivePulse.Models
{
    public class AuthorRecord
    {
        public int AuthorId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string NormalizedName { get; set; } = string.Empty;
        public string? Gender { get; set; }
        public string? RaceEthnicity { get; set; }
        public string? NationalityOrRegion { get; set; }
        public int? BirthYear { get; set; }
        public bool? IsAbleBodied { get; set; }
        public bool? IsLGBT { get; set; }
        public int? ReligiousAffiliationId { get; set; }
        public string? ReligiousAffiliationName { get; set; } // Populated via JOIN
        public int? OriginClassId { get; set; }
        public string? OriginClassName { get; set; } // Populated via JOIN
        public int? AdultClassId { get; set; }
        public string? AdultClassName { get; set; } // Populated via JOIN
        public string DataSource { get; set; } = "AI_Gemini";
        public bool IsVerified { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? ModifiedDate { get; set; }
        public string? ModifiedNotes { get; set; }
        public string? CitedWorkTitle { get; set; }
    }
}
