
namespace SparkFinance.Server.DTOs
{
    public class CreateSafeToSpendDto
    {
        public string Merchant { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateOnly Date { get; set; }
    }

    public class UpdateSafeToSpendDto
    {
        public string Merchant { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateOnly Date { get; set; }
    }

    public class SafeToSpendResponseDto
    {
        public Guid Id { get; set; }
        public string Merchant { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateOnly Date { get; set; }
        public bool IsPaid { get; set; }
    }

    // Safe = Balance - BillsDue - SetAside. A negative value means money is short.
    public record SafeToSpendSummaryDto(
        string Currency,
        decimal Balance,
        decimal BillsDue,
        decimal SetAside,
        decimal SafeToSpend,
        decimal PerDay,
        DateOnly Until);
}
