namespace SparkFinance.Server.Models;

/// <summary>
/// A single usage event sent by the frontend (page view, click, ...).
/// Used by the admin dashboard to show traffic and popular pages/actions.
/// </summary>
public class AnalyticsEvent
{
    public long Id { get; set; }

    /// <summary>The logged-in user, or null when the visitor is anonymous.</summary>
    public Guid? UserId { get; set; }

    /// <summary>Client-generated ID that identifies one browser/visitor across events.</summary>
    public string VisitorId { get; set; } = string.Empty;

    /// <summary>Kind of event, stored lowercase (e.g. "page_view" or "click").</summary>
    public string EventType { get; set; } = string.Empty;

    /// <summary>The page the event happened on (for "page_view" events).</summary>
    public string? Page { get; set; }

    /// <summary>The button/link that was clicked (for "click" events).</summary>
    public string? Action { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
