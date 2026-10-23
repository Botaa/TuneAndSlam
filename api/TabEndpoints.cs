using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
namespace TuneAndSlam.Api;

public static class TabEndpoints {
    private static Guid UserId(HttpContext context) => Guid.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : Guid.Empty;
    public static void MapTabs(this WebApplication app, Dictionary<string, string[]> catalogue) {
        // Operator-managed internal user IDs; never accept a role from the browser.
        var moderators = (app.Configuration["Community:ModeratorIds"] ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToHashSet();
        bool IsModerator(HttpContext c) => c.User.Identity?.IsAuthenticated == true && moderators.Contains(UserId(c).ToString());
        bool Valid(TabInput r) => r.Song != null && catalogue["song"].Contains(r.Song)
            && r.Tuning != null && catalogue["tuning"].Contains(r.Tuning)
            && r.Title?.Trim().Length is >= 1 and <= 80 && r.Body?.Trim().Length is >= 1 and <= 8000
            && !r.Body.Any(c => char.IsControl(c) && c != '\n' && c != '\r' && c != '\t')
            && r.Capo is >= 0 and <= 12 && r.RightsConfirmed;
        TabRevision Revision(Guid id, int number, TabInput r) => new() {
            TabId = id, Number = number, Title = r.Title!.Trim(), Tuning = r.Tuning!, Capo = r.Capo,
            Body = r.Body!.Replace("\r\n", "\n").Trim(), CreatedAt = DateTimeOffset.UtcNow
        };
        async Task<bool> CanWrite(AccountsDb db, Guid id, CancellationToken ct) => await db.Users.AnyAsync(u => u.Id == id && !u.Suspended, ct);
        async Task<bool> IsPublic(AccountsDb db, Guid id, CancellationToken ct) => await db.Tabs.AnyAsync(t => t.Id == id && !t.Hidden
            && db.TabRevisions.Any(v => v.TabId == id && v.Status == "approved"), ct);
        bool ValidComment(string? body) => body is { } text && text.Trim().Length is >= 1 and <= 1000
            && !text.Any(ch => char.IsControl(ch) && ch != '\n' && ch != '\r' && ch != '\t');

        app.MapGet("/api/tabs", async Task<IResult> (string song, HttpContext c, AccountsDb db) => {
            if (!catalogue["song"].Contains(song)) return Results.BadRequest();
            var uid = UserId(c);
            // Bounded list; full text/history fetched only on demand.
            var items = await (from t in db.Tabs.AsNoTracking()
                join r in db.TabRevisions.AsNoTracking() on t.Id equals r.TabId
                join u in db.Users.AsNoTracking() on t.OwnerId equals u.Id
                where t.Song == song && ((!t.Hidden && r.Status == "approved") || t.OwnerId == uid)
                where !db.TabRevisions.Any(newer => newer.TabId == t.Id && newer.Number > r.Number && (t.OwnerId == uid || newer.Status == "approved"))
                orderby r.CreatedAt descending
                select new { t.Id, t.Song, r.Title, r.Number, r.Status, r.Tuning, r.Capo, author = u.DisplayName, canEdit = t.OwnerId == uid, t.Hidden })
                .Take(100).ToArrayAsync(c.RequestAborted);
            return Results.Ok(items);
        });
        app.MapGet("/api/tabs/{id:guid}", async Task<IResult> (Guid id, HttpContext c, AccountsDb db) => {
            var tab = await db.Tabs.AsNoTracking().SingleOrDefaultAsync(t => t.Id == id, c.RequestAborted);
            if (tab == null) return Results.NotFound();
            var privileged = tab.OwnerId == UserId(c) || IsModerator(c);
            if (tab.Hidden && !privileged) return Results.NotFound();
            var versions = await db.TabRevisions.AsNoTracking().Where(r => r.TabId == id && (privileged || r.Status == "approved"))
                .OrderByDescending(r => r.Number).Take(100).ToArrayAsync(c.RequestAborted);
            if (versions.Length == 0) return Results.NotFound();
            var uid = UserId(c);
            var rating = await db.TabRatings.AsNoTracking().Where(x => x.TabId == id).GroupBy(_ => 1)
                .Select(g => new { count = g.Count(), average = g.Average(x => x.Value) }).SingleOrDefaultAsync(c.RequestAborted);
            var viewerRating = uid == Guid.Empty ? null : await db.TabRatings.AsNoTracking().Where(x => x.TabId == id && x.UserId == uid)
                .Select(x => (int?)x.Value).SingleOrDefaultAsync(c.RequestAborted);
            var commentCount = await db.TabComments.CountAsync(x => x.TabId == id && !x.Hidden, c.RequestAborted);
            var comments = await (from comment in db.TabComments.AsNoTracking()
                join author in db.Users.AsNoTracking() on comment.AuthorId equals author.Id
                where comment.TabId == id && !comment.Hidden
                orderby comment.CreatedAt descending
                select new { comment.Id, comment.Body, author = author.DisplayName, comment.CreatedAt,
                    canDelete = comment.AuthorId == uid }).Take(100).ToArrayAsync(c.RequestAborted);
            return Results.Ok(new { tab.Id, tab.Song, tab.Hidden, canEdit = tab.OwnerId == uid, versions,
                rating = new { count = rating?.count ?? 0, average = rating == null ? (double?)null : rating.average,
                    viewerRating, canRate = uid != Guid.Empty && tab.OwnerId != uid && !tab.Hidden }, commentCount, comments });
        });
        app.MapPost("/api/tabs", async Task<IResult> ([FromBody] TabInput r, HttpContext c, AccountsDb db) => {
            var uid = UserId(c);
            if (!Valid(r) || r.ExpectedRevision != 0) return Results.BadRequest();
            if (!await CanWrite(db, uid, c.RequestAborted)) return Results.StatusCode(403);
            var tab = new CommunityTab { Id = Guid.NewGuid(), OwnerId = uid, Song = r.Song!, Revision = 1 };
            db.Tabs.Add(tab); db.TabRevisions.Add(Revision(tab.Id, 1, r));
            await db.SaveChangesAsync(c.RequestAborted);
            return Results.Ok(new { tab.Id });
        }).RequireAuthorization().RequireRateLimiting("contribution");
        app.MapPost("/api/tabs/{id:guid}/versions", async Task<IResult> (Guid id, [FromBody] TabInput r, HttpContext c, AccountsDb db) => {
            if (!Valid(r)) return Results.BadRequest();
            var uid = UserId(c);
            if (!await CanWrite(db, uid, c.RequestAborted)) return Results.StatusCode(403);
            var tab = await db.Tabs.SingleOrDefaultAsync(t => t.Id == id && t.OwnerId == uid, c.RequestAborted);
            if (tab == null) return Results.NotFound();
            if (tab.Hidden || tab.Revision != r.ExpectedRevision || tab.Song != r.Song || tab.Revision >= 100) return Results.Conflict();
            tab.Revision++;
            db.TabRevisions.Add(Revision(id, tab.Revision, r));
            try { await db.SaveChangesAsync(c.RequestAborted); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: "23505" }) { return Results.Conflict(); }
            return Results.Ok(new { tab.Id });
        }).RequireAuthorization().RequireRateLimiting("contribution");
        app.MapPost("/api/tabs/{id:guid}/rating", async Task<IResult> (Guid id, [FromBody] RatingInput r, HttpContext c, AccountsDb db) => {
            if (r.Value is < 1 or > 5) return Results.BadRequest();
            var uid = UserId(c);
            if (!await CanWrite(db, uid, c.RequestAborted)) return Results.StatusCode(403);
            if (!await IsPublic(db, id, c.RequestAborted)) return Results.NotFound();
            if (await db.Tabs.AnyAsync(t => t.Id == id && t.OwnerId == uid, c.RequestAborted)) return Results.StatusCode(403);
            var now = DateTimeOffset.UtcNow;
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "TabRatings" ("TabId", "UserId", "Value", "CreatedAt")
                VALUES ({id}, {uid}, {r.Value}, {now})
                ON CONFLICT ("TabId", "UserId") DO UPDATE SET "Value" = EXCLUDED."Value", "CreatedAt" = EXCLUDED."CreatedAt"
                """, c.RequestAborted);
            return Results.NoContent();
        }).RequireAuthorization().RequireRateLimiting("contribution");
        app.MapDelete("/api/tabs/{id:guid}/rating", async Task<IResult> (Guid id, HttpContext c, AccountsDb db) => {
            await db.TabRatings.Where(x => x.TabId == id && x.UserId == UserId(c)).ExecuteDeleteAsync(c.RequestAborted);
            return Results.NoContent();
        }).RequireAuthorization().RequireRateLimiting("contribution");
        app.MapPost("/api/tabs/{id:guid}/comments", async Task<IResult> (Guid id, [FromBody] CommentInput r, HttpContext c, AccountsDb db) => {
            if (!ValidComment(r.Body)) return Results.BadRequest();
            var uid = UserId(c);
            if (!await CanWrite(db, uid, c.RequestAborted)) return Results.StatusCode(403);
            if (!await IsPublic(db, id, c.RequestAborted)) return Results.NotFound();
            var comment = new TabComment { Id = Guid.NewGuid(), TabId = id, AuthorId = uid,
                Body = r.Body!.Replace("\r\n", "\n").Trim(), CreatedAt = DateTimeOffset.UtcNow };
            db.TabComments.Add(comment);
            await db.SaveChangesAsync(c.RequestAborted);
            return Results.Ok(new { comment.Id });
        }).RequireAuthorization().RequireRateLimiting("contribution");
        app.MapDelete("/api/tabs/{id:guid}/comments/{commentId:guid}", async Task<IResult> (Guid id, Guid commentId, HttpContext c, AccountsDb db) => {
            var comment = await db.TabComments.SingleOrDefaultAsync(x => x.Id == commentId && x.TabId == id, c.RequestAborted);
            if (comment == null) return Results.NotFound();
            if (comment.AuthorId != UserId(c)) return Results.StatusCode(403);
            comment.Hidden = true;
            foreach (var report in await db.TabCommentReports.Where(x => x.CommentId == commentId && !x.Resolved).ToArrayAsync(c.RequestAborted)) report.Resolved = true;
            await db.SaveChangesAsync(c.RequestAborted);
            return Results.NoContent();
        }).RequireAuthorization().RequireRateLimiting("contribution");
        app.MapPost("/api/comments/{commentId:guid}/reports", async Task<IResult> (Guid commentId, [FromBody] ReportInput r, HttpContext c, AccountsDb db) => {
            if (r.Reason?.Trim().Length is not (>= 10 and <= 1000)) return Results.BadRequest();
            var uid = UserId(c);
            if (!await db.TabComments.AnyAsync(x => x.Id == commentId && !x.Hidden && db.Tabs.Any(t => t.Id == x.TabId && !t.Hidden
                && db.TabRevisions.Any(v => v.TabId == t.Id && v.Status == "approved")), c.RequestAborted)) return Results.NotFound();
            if (await db.TabCommentReports.AnyAsync(x => x.CommentId == commentId && x.ReporterId == uid && !x.Resolved, c.RequestAborted)) return Results.NoContent();
            db.TabCommentReports.Add(new() { Id = Guid.NewGuid(), CommentId = commentId, ReporterId = uid,
                Reason = r.Reason!.Trim(), CreatedAt = DateTimeOffset.UtcNow });
            try { await db.SaveChangesAsync(c.RequestAborted); }
            catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: "23505" }) { }
            return Results.NoContent();
        }).RequireAuthorization().RequireRateLimiting("contribution");
        app.MapPost("/api/tabs/{id:guid}/reports", async Task<IResult> (Guid id, [FromBody] ReportInput r, HttpContext c, AccountsDb db) => {
            if (r.Reason?.Trim().Length is not (>= 10 and <= 1000)) return Results.BadRequest();
            if (!await db.Tabs.AnyAsync(t => t.Id == id && !t.Hidden && db.TabRevisions.Any(v => v.TabId == id && v.Status == "approved"), c.RequestAborted)) return Results.NotFound();
            var uid = UserId(c);
            if (await db.TabReports.AnyAsync(x => x.TabId == id && x.ReporterId == uid && !x.Resolved, c.RequestAborted)) return Results.NoContent();
            db.TabReports.Add(new() { Id = Guid.NewGuid(), TabId = id, ReporterId = uid, Reason = r.Reason!.Trim(), CreatedAt = DateTimeOffset.UtcNow });
            await db.SaveChangesAsync(c.RequestAborted);
            return Results.NoContent();
        }).RequireAuthorization().RequireRateLimiting("contribution");
        app.MapGet("/api/moderation/tabs", async Task<IResult> (HttpContext c, AccountsDb db) => {
            if (!IsModerator(c)) return Results.StatusCode(403);
            var pending = await db.TabRevisions.AsNoTracking().Where(r => r.Status == "pending" && db.Tabs.Any(t => t.Id == r.TabId && !t.Hidden)).OrderBy(r => r.CreatedAt).Take(100).ToArrayAsync(c.RequestAborted);
            var reports = await db.TabReports.AsNoTracking().Where(r => !r.Resolved).OrderBy(r => r.CreatedAt).Take(100).ToArrayAsync(c.RequestAborted);
            var commentReports = await (from report in db.TabCommentReports.AsNoTracking()
                join comment in db.TabComments.AsNoTracking() on report.CommentId equals comment.Id
                where !report.Resolved && !comment.Hidden
                orderby report.CreatedAt
                select new { report.Id, report.CommentId, comment.TabId, comment.Body, report.Reason }).Take(100).ToArrayAsync(c.RequestAborted);
            return Results.Ok(new { pending, reports, commentReports });
        }).RequireAuthorization();
        app.MapPost("/api/moderation/tabs/{id:guid}", async Task<IResult> (Guid id, [FromBody] ReviewInput r, HttpContext c, AccountsDb db) => {
            if (!IsModerator(c)) return Results.StatusCode(403);
            if (r.Action is not ("approve" or "reject" or "hide" or "resolve" or "suspend")) return Results.BadRequest();
            var tab = await db.Tabs.SingleOrDefaultAsync(t => t.Id == id, c.RequestAborted);
            if (tab == null) return Results.NotFound();
            if (r.Action is "approve" or "reject") {
                var revision = await db.TabRevisions.SingleOrDefaultAsync(v => v.TabId == id && v.Number == r.Revision, c.RequestAborted);
                if (revision == null || revision.Status != "pending" || tab.Hidden) return Results.Conflict();
                revision.Status = r.Action == "approve" ? "approved" : "rejected";
            }
            if (r.Action is "hide" or "suspend") tab.Hidden = true;
            if (r.Action == "suspend") {
                var owner = await db.Users.SingleAsync(u => u.Id == tab.OwnerId, c.RequestAborted);
                owner.Suspended = true;
            }
            if (r.Action is "hide" or "resolve" or "suspend") {
                var reports = await db.TabReports.Where(x => x.TabId == id && !x.Resolved).ToArrayAsync(c.RequestAborted);
                foreach (var report in reports) report.Resolved = true;
            }
            db.TabAudits.Add(new() { Id = Guid.NewGuid(), TabId = id, ModeratorId = UserId(c), Action = $"{r.Action}:{r.Revision}", CreatedAt = DateTimeOffset.UtcNow });
            try { await db.SaveChangesAsync(c.RequestAborted); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.NoContent();
        }).RequireAuthorization().RequireRateLimiting("contribution");
        app.MapPost("/api/moderation/comments/{id:guid}", async Task<IResult> (Guid id, [FromBody] ReviewInput r, HttpContext c, AccountsDb db) => {
            if (!IsModerator(c)) return Results.StatusCode(403);
            if (r.Action is not ("hide" or "resolve" or "suspend")) return Results.BadRequest();
            var comment = await db.TabComments.SingleOrDefaultAsync(x => x.Id == id, c.RequestAborted);
            if (comment == null) return Results.NotFound();
            if (r.Action is "hide" or "suspend") comment.Hidden = true;
            if (r.Action == "suspend") {
                var author = await db.Users.SingleAsync(x => x.Id == comment.AuthorId, c.RequestAborted);
                author.Suspended = true;
            }
            foreach (var report in await db.TabCommentReports.Where(x => x.CommentId == id && !x.Resolved).ToArrayAsync(c.RequestAborted)) report.Resolved = true;
            db.TabAudits.Add(new() { Id = Guid.NewGuid(), TabId = comment.TabId, ModeratorId = UserId(c),
                Action = $"comment-{r.Action}:{id}", CreatedAt = DateTimeOffset.UtcNow });
            try { await db.SaveChangesAsync(c.RequestAborted); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.NoContent();
        }).RequireAuthorization().RequireRateLimiting("contribution");
    }
}
