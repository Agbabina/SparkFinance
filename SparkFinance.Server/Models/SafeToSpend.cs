namespace SparkFinance.Server.Models
{
    // A bill you still have to pay. It is held back from "safe to spend" until it's paid.
    public class SafeToSpend
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid UserId { get; set; }
        public string Merchant { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateOnly Date { get; set; } // the day it is due
        public bool IsPaid { get; set; }
    }
}
