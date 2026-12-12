using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;

namespace SparkFinance.Server.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AdminController(UserDbContext db, IConfiguration config) : ControllerBase
{
    // GET: api/admin/overview
    [HttpGet("overview")]
    public async Task<IActionResult> Overview()
    {
        // Checked here on the server. Hiding the button in React is not security.
        var admin = config["AppSettings:AdminUserName"] ?? "Agbabina";
        if (!string.Equals(User.Identity?.Name, admin, StringComparison.OrdinalIgnoreCase))
            return Forbid();

        var users = await db.Users.AsNoTracking().ToListAsync();
        var stats = await db.Activity
            .GroupBy(a => a.UserId)
            .Select(g => new
            {
                UserId = g.Key,
                Count = g.Count(),
                LastLogin = g.Max(a => a.Action == "Login" ? a.At : (DateTime?)null)
            })
            .ToListAsync();
        var recent = await db.Activity.AsNoTracking()
            .OrderByDescending(a => a.At)
            .Take(200)
            .ToListAsync();

        // SQLite forgets that these are UTC, so say so before sending them out.
        static DateTime? Utc(DateTime? d) => d is null ? null : DateTime.SpecifyKind(d.Value, DateTimeKind.Utc);

        return Ok(new
        {
            Users = users.Select(u =>
            {
                var s = stats.FirstOrDefault(x => x.UserId == u.Id);
                return new
                {
                    u.Id,
                    u.UserName,
                    u.Email,
                    LastLogin = Utc(s?.LastLogin),
                    ActionCount = s?.Count ?? 0
                };
            }).OrderByDescending(u => u.LastLogin),
            Activity = recent.Select(a => new { a.Id, a.UserName, a.Action, At = Utc(a.At) })
        });
    }
}
