using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services;

/// <summary>
/// Records usage events from the frontend and builds the numbers shown on the admin dashboard.
/// </summary>
public class AnalyticsService(AppDbContext appDb, UserDbContext userDb)
{
    // Limits that keep a malicious or buggy client from filling the database with huge strings.
    private const int MaxVisitorIdLength = 100;
    private const int MaxEventTypeLength = 40;
    private const int MaxPageLength = 200;
    private const int MaxActionLength = 100;

    /// <summary>Saves one analytics event. Throws <see cref="ArgumentException"/> if the event is invalid.</summary>
    /// <param name="userId">The logged-in user, or null for anonymous visitors.</param>
    public async Task TrackAsync(TrackEventDto dto, Guid? userId)
    {
        var isInvalid = string.IsNullOrWhiteSpace(dto.VisitorId)
                        || dto.VisitorId.Length > MaxVisitorIdLength
                        || string.IsNullOrWhiteSpace(dto.EventType)
                        || dto.EventType.Length > MaxEventTypeLength;

        if (isInvalid)
            throw new ArgumentException("Invalid analytics event.");

        appDb.AnalyticsEvents.Add(new AnalyticsEvent
        {
            VisitorId = dto.VisitorId.Trim(),
            // Lowercase so "Click" and "click" are counted together.
            EventType = dto.EventType.Trim().ToLowerInvariant(),
            Page = TrimAndTruncate(dto.Page, MaxPageLength),
            Action = TrimAndTruncate(dto.Action, MaxActionLength),
            UserId = userId
        });

        await appDb.SaveChangesAsync();
    }

    /// <summary>Headline numbers for the top of the admin dashboard.</summary>
    public async Task<object> DashboardAsync()
    {
        // "Today" starts at midnight UTC.
        var startOfToday = DateTime.UtcNow.Date;

        // Property names are lowercase-first because this object is sent straight to the client as JSON.
        return new
        {
            totalUsers = await userDb.Users.CountAsync(),
            newUsersToday = await userDb.Users.CountAsync(u => u.CreatedAt >= startOfToday),
            totalEvents = await appDb.AnalyticsEvents.CountAsync(),

            // A visitor can trigger many events, so count distinct visitor IDs.
            visitorsToday = await appDb.AnalyticsEvents
                .Where(e => e.CreatedAt >= startOfToday)
                .Select(e => e.VisitorId)
                .Distinct()
                .CountAsync(),

            pageViews = await appDb.AnalyticsEvents.CountAsync(e => e.EventType == "page_view"),
            clicks = await appDb.AnalyticsEvents.CountAsync(e => e.EventType == "click")
        };
    }

    /// <summary>All registered users, newest first (no password hashes are returned).</summary>
    public async Task<object> UsersAsync() =>
        await userDb.Users
            .AsNoTracking()
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new { u.Id, u.UserName, u.Email, u.Role, u.CreatedAt })
            .ToListAsync();

    /// <summary>The most recent events. <paramref name="take"/> is clamped to 1–500.</summary>
    public async Task<object> EventsAsync(int take = 100) =>
        await appDb.AnalyticsEvents
            .AsNoTracking()
            .OrderByDescending(e => e.CreatedAt)
            .Take(Math.Clamp(take, 1, 500))
            .Select(e => new { e.Id, e.UserId, e.VisitorId, e.EventType, e.Page, e.Action, e.CreatedAt })
            .ToListAsync();

    /// <summary>Top 20 pages by number of views, with how many different visitors saw each.</summary>
    public async Task<object> PopularPagesAsync() =>
        await appDb.AnalyticsEvents
            .Where(e => e.EventType == "page_view" && e.Page != null)
            .GroupBy(e => e.Page)
            .Select(group => new
            {
                page = group.Key,
                views = group.Count(),
                visitors = group.Select(e => e.VisitorId).Distinct().Count()
            })
            .OrderByDescending(page => page.views)
            .Take(20)
            .ToListAsync();

    /// <summary>Top 20 most clicked buttons/links.</summary>
    public async Task<object> PopularActionsAsync() =>
        await appDb.AnalyticsEvents
            .Where(e => e.EventType == "click" && e.Action != null)
            .GroupBy(e => e.Action)
            .Select(group => new { action = group.Key, clicks = group.Count() })
            .OrderByDescending(action => action.clicks)
            .Take(20)
            .ToListAsync();

    /// <summary>Trims whitespace and cuts the text to <paramref name="maxLength"/>. Blank text becomes null.</summary>
    private static string? TrimAndTruncate(string? value, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        var trimmed = value.Trim();
        return trimmed[..Math.Min(trimmed.Length, maxLength)];
    }
}
