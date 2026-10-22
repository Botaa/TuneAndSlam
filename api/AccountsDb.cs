using Microsoft.EntityFrameworkCore;

namespace TuneAndSlam.Api;

public sealed class AppUser
{
    public Guid Id { get; set; }
    public string GoogleSubject { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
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

    protected override void OnModelCreating(ModelBuilder model)
    {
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
