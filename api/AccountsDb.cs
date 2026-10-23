using Microsoft.EntityFrameworkCore;

namespace TuneAndSlam.Api;

public sealed class AppUser
{
    public Guid Id { get; set; }
    public string GoogleSubject { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
    public bool Suspended { get; set; }
}

public sealed class Favorite
{
    public Guid UserId { get; set; }
    public string Kind { get; set; } = "";
    public string Target { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
}

public sealed class AccountsDb(DbContextOptions<AccountsDb> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Favorite> Favorites => Set<Favorite>();
    public DbSet<CommunityTab> Tabs => Set<CommunityTab>();
    public DbSet<TabRevision> TabRevisions => Set<TabRevision>();
    public DbSet<TabReport> TabReports => Set<TabReport>();
    public DbSet<TabAudit> TabAudits => Set<TabAudit>();
    public DbSet<TabRating> TabRatings => Set<TabRating>();
    public DbSet<TabComment> TabComments => Set<TabComment>();
    public DbSet<TabCommentReport> TabCommentReports => Set<TabCommentReport>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<CommunityTab>().ToTable("Tabs").HasKey(x => x.Id);
        model.Entity<CommunityTab>().Property(x => x.Revision).IsConcurrencyToken();
        model.Entity<CommunityTab>().Property(x => x.Hidden).IsConcurrencyToken();
        model.Entity<TabRevision>().ToTable("TabRevisions").HasKey(x => new { x.TabId, x.Number });
        model.Entity<TabRevision>().Property(x => x.Status).IsConcurrencyToken();
        model.Entity<TabReport>().ToTable("TabReports").HasKey(x => x.Id);
        model.Entity<TabAudit>().ToTable("TabAudits").HasKey(x => x.Id);
        model.Entity<TabRating>().ToTable("TabRatings").HasKey(x => new { x.TabId, x.UserId });
        model.Entity<TabComment>().ToTable("TabComments").HasKey(x => x.Id);
        model.Entity<TabComment>().Property(x => x.Hidden).IsConcurrencyToken();
        model.Entity<TabCommentReport>().ToTable("TabCommentReports").HasKey(x => x.Id);
        model.Entity<CommunityTab>().HasOne<AppUser>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<TabRevision>().HasOne<CommunityTab>().WithMany().HasForeignKey(x => x.TabId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<TabReport>().HasOne<CommunityTab>().WithMany().HasForeignKey(x => x.TabId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<TabReport>().HasOne<AppUser>().WithMany().HasForeignKey(x => x.ReporterId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<TabAudit>().HasOne<CommunityTab>().WithMany().HasForeignKey(x => x.TabId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<TabAudit>().HasOne<AppUser>().WithMany().HasForeignKey(x => x.ModeratorId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<TabRating>().HasOne<CommunityTab>().WithMany().HasForeignKey(x => x.TabId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<TabRating>().HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<TabComment>().HasOne<CommunityTab>().WithMany().HasForeignKey(x => x.TabId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<TabComment>().HasOne<AppUser>().WithMany().HasForeignKey(x => x.AuthorId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<TabCommentReport>().HasOne<TabComment>().WithMany().HasForeignKey(x => x.CommentId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<TabCommentReport>().HasOne<AppUser>().WithMany().HasForeignKey(x => x.ReporterId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<AppUser>(user => {
            user.ToTable("Users");
            user.HasKey(x => x.Id);
            user.Property(x => x.GoogleSubject).HasMaxLength(255);
            user.Property(x => x.DisplayName).HasMaxLength(100);
            user.HasIndex(x => x.GoogleSubject).IsUnique();
        });
        model.Entity<Favorite>(favorite => {
            favorite.ToTable("Favorites");
            favorite.HasKey(x => new { x.UserId, x.Kind, x.Target });
            favorite.Property(x => x.Kind).HasMaxLength(10);
            favorite.Property(x => x.Target).HasMaxLength(200);
            favorite.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
