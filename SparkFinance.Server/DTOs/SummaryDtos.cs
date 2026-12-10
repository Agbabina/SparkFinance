namespace SparkFinance.Server.DTOs;

public record SummaryDto(
    decimal Income,
    decimal Expenses,
    decimal EstimatedBalance,
    IReadOnlyList<MonthlySummaryDto> Monthly,
    IReadOnlyList<CategorySummaryDto> ExpensesByCategory);

public record MonthlySummaryDto(string Month, decimal Income, decimal Expenses);
public record CategorySummaryDto(string Category, decimal Amount);
