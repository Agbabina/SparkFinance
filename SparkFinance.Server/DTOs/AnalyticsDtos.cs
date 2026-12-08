namespace SparkFinance.Server.DTOs;
public record TrackEventDto(string VisitorId, string EventType, string? Page, string? Action);