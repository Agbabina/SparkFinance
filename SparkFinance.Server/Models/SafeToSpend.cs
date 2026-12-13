namespace SparkFinance.Server.Models
{
    public class SafeToSpend
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        public string Merchant { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateOnly Date { get; set; }

        public Guid UserId { get; set; }
        public User User { get; set; } = null!;
    }
}