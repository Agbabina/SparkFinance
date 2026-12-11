using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using SparkFinance.Server.Data;
using SparkFinance.Server.Interface;
using SparkFinance.Server.Services;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using SparkFinance.Server.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=sparkfinance.db";

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(connectionString));
builder.Services.AddScoped<TransactionService>();
builder.Services.AddDbContext<WalletDbContext>(options => options.UseSqlite(connectionString));
builder.Services.AddScoped<WalletService>();
builder.Services.AddDbContext<UserDbContext>(options => options.UseSqlite(connectionString));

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
var app = builder.Build();

await using (var scope = app.Services.CreateAsyncScope())
{
    var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();
    var adminUserName = configuration["AdminBootstrap:UserName"];
    var adminPassword = configuration["AdminBootstrap:Password"];
    var hasAdminUserName = !string.IsNullOrWhiteSpace(adminUserName);
    var hasAdminPassword = !string.IsNullOrWhiteSpace(adminPassword);

    if (hasAdminUserName != hasAdminPassword)
    {
        throw new InvalidOperationException(
            "Configure both AdminBootstrap:UserName and AdminBootstrap:Password to provision the admin account.");
    }

    var userDb = scope.ServiceProvider.GetRequiredService<UserDbContext>();
    await userDb.Database.MigrateAsync();
    var walletDb = scope.ServiceProvider.GetRequiredService<WalletDbContext>();
    await walletDb.Database.MigrateAsync();
    var appDb = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await appDb.Database.MigrateAsync();

    if (hasAdminUserName && hasAdminPassword)
    {
        var admin = await userDb.Users.SingleOrDefaultAsync(user => user.UserName == adminUserName);
        if (admin is null)
        {
            admin = new User
            {
                UserName = adminUserName!,
                Email = string.Empty
            };
            userDb.Users.Add(admin);
        }

        admin.Role = "Admin";
        admin.PassWordHash = new PasswordHasher<User>().HashPassword(admin, adminPassword!);
        await userDb.SaveChangesAsync();
    }
}

app.UseDefaultFiles();
app.MapStaticAssets();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapFallbackToFile("/index.html");

app.Run();
