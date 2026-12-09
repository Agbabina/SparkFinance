namespace SparkFinance.Server.DTOs;

/// <summary>Payload for creating a savings goal.</summary>
public record CreateSavingsGoalDto(
    string Title,
    decimal TargetAmount,
    decimal CurrentAmount,
    string? Description,
    DateTime StartDate,
    DateTime TargetDate);

/// <summary>Payload for updating a savings goal.</summary>
public record UpdateSavingsGoalDto(
    string Title,
    decimal TargetAmount,
    decimal CurrentAmount,
    string? Description,
    DateTime StartDate,
    DateTime TargetDate,
    bool IsCompleted);

/// <summary>What the API returns for a savings goal. <paramref name="RemainingAmount"/> is calculated, not stored.</summary>
public record SavingsGoalResponseDto(
    int Id,
    string Title,
    decimal TargetAmount,
    decimal CurrentAmount,
    decimal RemainingAmount,
    string? Description,
    DateTime StartDate,
    DateTime TargetDate,
    bool IsCompleted);
