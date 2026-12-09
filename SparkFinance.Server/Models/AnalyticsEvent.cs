namespace SparkFinance.Server.Models;

public class AnalyticsEvent { public long Id { get; set; } public Guid? UserId { get; set; } public string VisitorId { get; set; } = string.Empty; public string EventType { get; set; } = string.Empty; public string? Page { get; set; } public string? Action { get; set; } public DateTime CreatedAt { get; set; } = DateTime.UtcNow; }