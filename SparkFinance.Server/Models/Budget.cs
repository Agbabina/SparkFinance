namespace SparkFinance.Server.Models;

public class Budget
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid CategoryId { get; set; }
    public Category? Category { get; set; }
    public decimal Limit { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
