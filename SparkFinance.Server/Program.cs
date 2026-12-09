using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using SparkFinance.Server.Data;
using SparkFinance.Server.Interface;
using SparkFinance.Server.Services;

var builder = WebApplication.CreateBuilder(args);

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

builder.Services.AddControllers();
builder.Services.AddOpenApi();

// All three contexts share one SQLite file. Each one only maps its own tables
// (users, wallets, or everything else), which keeps their migrations separate.
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection") ?? "Data Source=sparkfinance.db";
builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connectionString));
builder.Services.AddDbContext<WalletDbContext>(options => options.UseSqlite(connectionString));
builder.Services.AddDbContext<UserDbContext>(options => options.UseSqlite(connectionString));

// Business-logic services (one instance per HTTP request).
builder.Services.AddScoped<TransactionService>();
builder.Services.AddScoped<WalletService>();
builder.Services.AddScoped<SavingsGoalService>();
builder.Services.AddScoped<RecurringTransactionService>();
builder.Services.AddScoped<AnalyticsService>();
builder.Services.AddScoped<IAuthService, AuthService>();

// Background worker that creates transactions from due recurring schedules.
builder.Services.AddHostedService<RecurringTransactionProcessor>();

// JWT authentication. The same secret signs tokens (AuthService) and validates them here.
var jwtSecret = builder.Configuration["AppSettings:Token"]
                ?? throw new InvalidOperationException("Configure AppSettings:Token.");

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["AppSettings:Issuer"],
            ValidateAudience = true,
            ValidAudience = builder.Configuration["AppSettings:Audience"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ValidateLifetime = true,
            // Lets [Authorize(Roles = "Admin")] read the role claim that AuthService puts in the token.
            RoleClaimType = ClaimTypes.Role
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

// ---------------------------------------------------------------------------
// Startup tasks
// ---------------------------------------------------------------------------

// Admin accounts can't be created through the API. Instead, set "Admin:UserName" in
// configuration and that (already registered) user is promoted to Admin on startup.
static async Task PromoteConfiguredAdminAsync(IServiceProvider services)
{
    var configuration = services.GetRequiredService<IConfiguration>();
    var adminUserName = configuration["Admin:UserName"];
    if (string.IsNullOrWhiteSpace(adminUserName))
        return;

    var userDb = services.GetRequiredService<UserDbContext>();
    var adminUser = await userDb.Users.FirstOrDefaultAsync(u => u.UserName == adminUserName);

    // Nothing to do if the user hasn't registered yet or is already an admin.
    if (adminUser is null || adminUser.Role == "Admin")
        return;

    adminUser.Role = "Admin";
    adminUser.UpdatedAt = DateTime.UtcNow;
    await userDb.SaveChangesAsync();
}

using (var scope = app.Services.CreateScope())
{
    await PromoteConfiguredAdminAsync(scope.ServiceProvider);
}

// ---------------------------------------------------------------------------
// HTTP pipeline (the order of these calls matters)
// ---------------------------------------------------------------------------

// Serve the built React app (wwwroot) and fall back to index.html for client-side routes.
app.UseDefaultFiles();
app.MapStaticAssets();

if (app.Environment.IsDevelopment())
    app.MapOpenApi();

app.UseHttpsRedirection();

// Authentication must come before authorization: first work out WHO the caller is, then what they may do.
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapFallbackToFile("/index.html");

app.Run();
