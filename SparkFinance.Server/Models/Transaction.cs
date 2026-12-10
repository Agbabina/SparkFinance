using System.ComponentModel;

namespace SparkFinance.Server.Models
{
    public class Transaction
    {
        public Guid Id { get; set; }= Guid.NewGuid();
        public string Title { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public TransactionType Type { get; set; }
        public DateOnly Date {  get; set; }
        public string? Description { get; set; }
        public Guid? UserId { get; set; }
        public Guid CategoryId { get; set; }
        public Category? Category { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
