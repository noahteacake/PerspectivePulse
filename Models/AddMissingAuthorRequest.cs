namespace PerspectivePulse.Models;

public sealed class AddMissingAuthorRequest
{
    public string AuthorName { get; set; } = string.Empty;

    public string WorkTitle { get; set; } = string.Empty;
}