using PerspectivePulse.Models;

namespace PerspectivePulse.Repositories
{
    public interface IAuthorRepository
    {
        Task<IEnumerable<AuthorRecord>> GetByNormalizedNamesAsync(IEnumerable<string> normalizedNames);
        Task InsertAuthorsAsync(IEnumerable<AuthorRecord> authors);
        Task InsertSuggestedEditAsync(SuggestedEditRequest edit);
        Task<IEnumerable<LookupOption>> GetReligiousAffiliationsAsync();
        Task<IEnumerable<LookupOption>> GetSocioeconomicClassesAsync();
        Task<IEnumerable<PendingEditItem>> GetPendingSuggestedEditsAsync();
        Task<bool> ReviewSuggestedEditAsync(int editId, bool approve);
    }

    public class AuthorForm
    {
        public string AuthorName { get; set; }
        public string WorkTitle { get; set; }
        public bool IsSubmitting { get; set; }

        public void HandleSubmit()
        {
            // Handle form submission logic
        }
    }
}

