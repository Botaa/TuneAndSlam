using Microsoft.EntityFrameworkCore;
namespace TuneAndSlam.Api;

public sealed class CommunityTab {
    public Guid Id { get; set; }
    public Guid OwnerId { get; set; }
    public string Song { get; set; } = "";
    public int Revision { get; set; }
    public bool Hidden { get; set; }
}
public sealed class TabRevision {
    public Guid TabId { get; set; }
    public int Number { get; set; }
    public string Title { get; set; } = "";
    public string Tuning { get; set; } = "";
    public int Capo { get; set; }
    public string Body { get; set; } = "";
    public string Status { get; set; } = "pending";
    public DateTimeOffset CreatedAt { get; set; }
}
public sealed class TabReport {
    public Guid Id { get; set; }
    public Guid TabId { get; set; }
    public Guid ReporterId { get; set; }
    public string Reason { get; set; } = "";
    public bool Resolved { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
public sealed class TabAudit {
    public Guid Id { get; set; }
    public Guid ModeratorId { get; set; }
    public Guid TabId { get; set; }
    public string Action { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
}
public sealed class TabRating {
    public Guid TabId { get; set; }
    public Guid UserId { get; set; }
    public int Value { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
public sealed class TabComment {
    public Guid Id { get; set; }
    public Guid TabId { get; set; }
    public Guid AuthorId { get; set; }
    public string Body { get; set; } = "";
    public bool Hidden { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
public sealed class TabCommentReport {
    public Guid Id { get; set; }
    public Guid CommentId { get; set; }
    public Guid ReporterId { get; set; }
    public string Reason { get; set; } = "";
    public bool Resolved { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
public sealed record TabInput(string? Song, string? Title, string? Tuning, int Capo, string? Body, bool RightsConfirmed, int ExpectedRevision);
public sealed record ReviewInput(int Revision, string? Action);
public sealed record ReportInput(string? Reason);
public sealed record RatingInput(int Value);
public sealed record CommentInput(string? Body);
