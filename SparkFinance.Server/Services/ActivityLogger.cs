using System.Security.Claims;
using SparkFinance.Server.Data;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services;

public class ActivityLogger(UserDbContext db)
{
    public async Task LogAsync(Guid userId, string userName, string action)
    {
        db.Activity.Add(new ActivityLog { UserId = userId, UserName = userName, Action = action });
        await db.SaveChangesAsync();
    }

    public Task LogAsync(ClaimsPrincipal user, string action) =>
        LogAsync(
            Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!),
            user.Identity?.Name ?? "",
            action);
}
