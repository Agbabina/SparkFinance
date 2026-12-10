namespace SparkFinance.Server.DTOs;

public record CreateSavingsGoalDto(string Name, decimal TargetAmount, DateOnly? TargetDate);
public record AddSavingsContributionDto(decimal Amount);
public record SavingsGoalDto(
    Guid Id,
    string Name,
    decimal TargetAmount,
    decimal CurrentAmount,
    DateOnly? TargetDate,
    int PercentComplete);
