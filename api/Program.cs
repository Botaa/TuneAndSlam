using System.Security.Claims;
using System.Text.Json;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using TuneAndSlam.Api;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 64 * 1024);
string Required(string name) => builder.Configuration[name] is { Length: > 0 } value
    ? value : throw new InvalidOperationException($"Missing configuration: {name}");
var connection = Required("ConnectionStrings:Accounts");
var clientId = builder.Environment.IsDevelopment() ? builder.Configuration["Authentication:Google:ClientId"] ?? "" : Required("Authentication:Google:ClientId");
var clientSecret = builder.Environment.IsDevelopment() ? builder.Configuration["Authentication:Google:ClientSecret"] ?? "" : Required("Authentication:Google:ClientSecret");
var googleConfigured = !string.IsNullOrWhiteSpace(clientId) && !string.IsNullOrWhiteSpace(clientSecret);
var keysPath = Required("DataProtection:KeysPath");
// Serve /api/* behind the SAME HTTPS origin as the static app. No CORS needed.
builder.Services.AddDbContext<AccountsDb>(options => options.UseNpgsql(connection));
builder.Services.AddDataProtection().SetApplicationName("TuneAndSlam.Accounts")
    .PersistKeysToFileSystem(new DirectoryInfo(keysPath));
builder.Services.AddAntiforgery(options => {
    options.HeaderName = "X-CSRF-Token";
    options.Cookie.Name = "__Host-TuneAndSlam.Csrf";
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
});
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options => {
        options.Cookie.Name = "__Host-TuneAndSlam.Session";
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.SlidingExpiration = false;
        options.Events.OnRedirectToLogin = context => { context.Response.StatusCode = 401; return Task.CompletedTask; };
        options.Events.OnRedirectToAccessDenied = context => { context.Response.StatusCode = 403; return Task.CompletedTask; };
        options.Events.OnValidatePrincipal = async context => {
            var db = context.HttpContext.RequestServices.GetRequiredService<AccountsDb>();
            if (!Guid.TryParse(context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
                || !await db.Users.AnyAsync(u => u.Id == id, context.HttpContext.RequestAborted)) {
                context.RejectPrincipal();
                await context.HttpContext.SignOutAsync();
            }
        };
    })
    .AddGoogle(options => {
        options.ClientId = googleConfigured ? clientId : "not-configured";
        options.ClientSecret = googleConfigured ? clientSecret : "not-configured";
        options.CallbackPath = "/api/auth/google-callback";
        options.SaveTokens = false;
        options.UsePkce = true;
        options.Events.OnCreatingTicket = async context => {
            var subject = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrWhiteSpace(subject) || subject.Length > 255) throw new InvalidOperationException("Missing Google subject");
            var name = context.Principal?.FindFirstValue(ClaimTypes.Name)?.Trim() ?? "Guitarist";
            name = name.Length == 0 ? "Guitarist" : name[..Math.Min(name.Length, 100)];
            var db = context.HttpContext.RequestServices.GetRequiredService<AccountsDb>();
            var id = Guid.NewGuid();
            var now = DateTimeOffset.UtcNow;
            // Subject identifies the account, never email or client-supplied user IDs.
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "Users" ("Id", "GoogleSubject", "DisplayName", "CreatedAt")
                VALUES ({id}, {subject}, {name}, {now})
                ON CONFLICT ("GoogleSubject") DO UPDATE SET "DisplayName" = EXCLUDED."DisplayName"
                """, context.HttpContext.RequestAborted);
            var user = await db.Users.SingleAsync(u => u.GoogleSubject == subject, context.HttpContext.RequestAborted);
            context.Principal = new ClaimsPrincipal(new ClaimsIdentity([
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.DisplayName)
            ], CookieAuthenticationDefaults.AuthenticationScheme));
        };
        options.Events.OnRemoteFailure = context => {
            context.HandleResponse();
            context.Response.Redirect("/account/?login=failed");
            return Task.CompletedTask;
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options => {
    options.RejectionStatusCode = 429;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddFixedWindowLimiter("login", options => {
        options.PermitLimit = 20; options.Window = TimeSpan.FromMinutes(1); options.QueueLimit = 0;
    });
    options.AddPolicy("contribution", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
builder.Services.AddProblemDetails();
var catalogue = JsonSerializer.Deserialize<Dictionary<string, string[]>>(
    File.ReadAllText(Path.Combine(builder.Environment.ContentRootPath, "catalogue.json")))!;
var app = builder.Build();
app.UseExceptionHandler();
if (!app.Environment.IsDevelopment()) app.UseHsts();
app.UseHttpsRedirection();
app.Use(async (context, next) => {
    context.Response.Headers.CacheControl = "no-store, private";
    context.Response.Headers.Pragma = "no-cache";
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    await next();
});
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.Use(async (context, next) => {
    if (HttpMethods.IsPost(context.Request.Method) || HttpMethods.IsPut(context.Request.Method) || HttpMethods.IsDelete(context.Request.Method)) {
        try { await context.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context); }
        catch (AntiforgeryValidationException) { context.Response.StatusCode = 400; await context.Response.WriteAsJsonAsync(new { error = "Refresh the page and try again." }); return; }
    }
    await next();
});
app.MapGet("/api/auth/session", async (HttpContext context, IAntiforgery csrf, AccountsDb db) => {
    var authenticated = context.User.Identity?.IsAuthenticated == true;
    var userId = authenticated ? Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!) : Guid.Empty;
    // Identity and favorites use the SAME authenticated request, including after account switches.
    var favorites = authenticated
        ? await db.Favorites.AsNoTracking().Where(f => f.UserId == userId)
            .OrderByDescending(f => f.CreatedAt).Select(f => new FavoriteRequest(f.Kind, f.Target))
            .ToArrayAsync(context.RequestAborted)
        : Array.Empty<FavoriteRequest>();
    return Results.Ok(new {
        user = authenticated ? new { id = userId.ToString(), displayName = context.User.Identity!.Name } : null,
        csrfToken = csrf.GetAndStoreTokens(context).RequestToken,
        favorites
    });
});
// A fixed return URL prevents open redirects. OAuth state/correlation is handled by middleware.
app.MapGet("/api/auth/google", IResult () => !googleConfigured
    ? Results.Problem("Configure Google OAuth credentials in .local/settings.json and restart the local stack.", statusCode: 503)
    : Results.Challenge(
    new AuthenticationProperties { RedirectUri = "/account/" }, [GoogleDefaults.AuthenticationScheme]))
    .RequireRateLimiting("login");
app.MapPost("/api/auth/logout", async (HttpContext context) => {
    await context.SignOutAsync();
    return Results.NoContent();
}).RequireAuthorization();
var me = app.MapGroup("/api/me").RequireAuthorization();
me.MapGet("/favorites", async (HttpContext context, AccountsDb db) => {
    var userId = Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    return Results.Ok(await db.Favorites.AsNoTracking().Where(f => f.UserId == userId)
        .OrderByDescending(f => f.CreatedAt).Select(f => new { f.Kind, f.Target })
        .ToArrayAsync(context.RequestAborted));
});
me.MapPut("/favorites", async Task<IResult> ([FromBody] FavoriteRequest request, HttpContext context, AccountsDb db) => {
    if (request.Kind is null || request.Target is null || !catalogue.TryGetValue(request.Kind, out var targets) || !targets.Contains(request.Target))
        return Results.BadRequest(new { error = "Unknown song or tuning." });
    var userId = Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var now = DateTimeOffset.UtcNow;
    await db.Database.ExecuteSqlInterpolatedAsync($"""
        INSERT INTO "Favorites" ("UserId", "Kind", "Target", "CreatedAt")
        VALUES ({userId}, {request.Kind}, {request.Target}, {now}) ON CONFLICT DO NOTHING
        """, context.RequestAborted);
    return Results.NoContent();
});
me.MapDelete("/favorites", async Task<IResult> ([FromBody] FavoriteRequest request, HttpContext context, AccountsDb db) => {
    if (request.Kind is not ("song" or "tuning") || string.IsNullOrWhiteSpace(request.Target) || request.Target.Length > 200)
        return Results.BadRequest();
    var userId = Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    await db.Favorites.Where(f => f.UserId == userId && f.Kind == request.Kind && f.Target == request.Target)
        .ExecuteDeleteAsync(context.RequestAborted);
    return Results.NoContent();
});
app.MapTabs(catalogue);
app.Run();
public sealed record FavoriteRequest(string? Kind, string? Target);
