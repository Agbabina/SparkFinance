namespace SparkFinance.Server.DTOs;

public record CreateBudgetDto(Guid CategoryId, decimal Limit);
public record UpdateBudgetDto(decimal Limit);

public record BudgetDto(
    Guid Id,
    Guid CategoryId,
    string CategoryName,
    decimal Limit,
    decimal Spent,
    decimal Remaining,
    int PercentUsed);
