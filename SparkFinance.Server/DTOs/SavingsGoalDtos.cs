namespace SparkFinance.Server.DTOs;
public record CreateSavingsGoalDto(string Title, decimal TargetAmount, decimal CurrentAmount, string? Description, DateTime StartDate, DateTime TargetDate);
public record UpdateSavingsGoalDto(string Title, decimal TargetAmount, decimal CurrentAmount, string? Description, DateTime StartDate, DateTime TargetDate, bool IsCompleted);
public record SavingsGoalResponseDto(int Id, string Title, decimal TargetAmount, decimal CurrentAmount, decimal RemainingAmount, string? Description, DateTime StartDate, DateTime TargetDate, bool IsCompleted);