namespace SparkFinance.Server.DTOs;

/// <summary>Payload the frontend sends to record a page view or click.</summary>
/// <param name="VisitorId">Client-generated ID for the browser (max 100 characters).</param>
/// <param name="EventType">E.g. "page_view" or "click" (max 40 characters).</param>
/// <param name="Page">Page the event happened on (optional, trimmed to 200 characters).</param>
/// <param name="Action">What was clicked (optional, trimmed to 100 characters).</param>
public record TrackEventDto(string VisitorId, string EventType, string? Page, string? Action);
