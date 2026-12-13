using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using SparkFinance.Server.Data;
using SparkFinance.Server.Interface;
using SparkFinance.Server.Services;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();

// Postgres. The value lives in User Secrets on your computer and in environment
// variables on the host, never in appsettings.json.
// `dotnet ef` uses DirectConnection (Neon's non-pooled address) when it is set.
var connectionString =
    (EF.IsDesignTime ? builder.Configuration.GetConnectionString("DirectConnection") : null)
    ?? builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException("ConnectionStrings:DefaultConnection is not set. See SETUP.md.");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));
builder.Services.AddScoped<TransactionService>();
builder.Services.AddDbContext<WalletDbContext>(options => options.UseNpgsql(connectionString));
builder.Services.AddScoped<WalletService>();
builder.Services.AddScoped<ActivityLogger>();
builder.Services.AddScoped<SafeToSpendService>();
builder.Services.AddScoped<SavingsGoalService>();
builder.Services.AddDbContext<UserDbContext>(options => options.UseNpgsql(connectionString));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["AppSettings:Issuer"],
            ValidateAudience= true,
            ValidAudience= builder.Configuration["AppSettings:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["AppSettings:Token"]!)),
            ValidateIssuerSigningKey= true,
        };
    });

builder.Services.AddScoped<IAuthService, AuthService>();

// CORS: which websites may call this API from a browser. Only needed when the
// frontend is on a different address (VITE_API_URL). Set them in configuration:
//   Cors__AllowedOrigins__0=https://your-frontend.example
var allowedOrigins = (builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [])
    .Select(origin => origin.TrimEnd('/'))
    .ToArray();
builder.Services.AddCors(options => options.AddPolicy("Frontend", policy =>
    policy.WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()));
var app = builder.Build();

app.UseDefaultFiles();
app.MapStaticAssets();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseCors("Frontend"); // must come before authentication
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapFallbackToFile("/index.html");

app.Run();
