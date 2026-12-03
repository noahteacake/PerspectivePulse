namespace PerspectivePulse.Models
{
    public class PendingEditItem
    {
        public int EditId { get; set; }
        public string AuthorName { get; set; } = string.Empty;
        public string? SuggestedGender { get; set; }
        public string? SuggestedRaceEthnicity { get; set; }
        public string? SuggestedNationalityOrRegion { get; set; }
        public int? SuggestedBirthYear { get; set; }
        public bool? SuggestedIsAbleBodied { get; set; }
        public bool? SuggestedIsLGBT { get; set; }
        public int? SuggestedReligiousAffiliationId { get; set; }
        public int? SuggestedOriginClassId { get; set; }
        public int? SuggestedAdultClassId { get; set; }
        public string? Notes { get; set; }
        public int StatusId { get; set; } = 1;
        public DateTime SubmittedAt { get; set; }
    }
}
