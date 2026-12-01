namespace PerspectivePulse.Models
{
    public class DemographicBreakdown
    {
        public Dictionary<string, double> ByGender { get; set; } = new();
        public Dictionary<string, double> ByRaceEthnicity { get; set; } = new();
        public Dictionary<string, double> ByReligiousAffiliation { get; set; } = new();
        public Dictionary<string, double> ByAdultClass { get; set; } = new();
        public double PercentLGBT { get; set; }
        public double PercentDisabled { get; set; }
        public double PercentWhiteMale { get; set; }
    }
}
