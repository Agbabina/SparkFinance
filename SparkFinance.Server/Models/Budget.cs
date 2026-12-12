namespace SparkFinance.Server.Models;

// A monthly spending limit for one category, owned by one user.
public class Budget
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid CategoryId { get; set; }
    public Category? Category { get; set; }
    public decimal Limit { get; set; }
}
