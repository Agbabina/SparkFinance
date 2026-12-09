namespace SparkFinance.Server.Models;

/// <summary>A single income or expense entry that belongs to one user.</summary>
public class Transaction
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string Title { get; set; } = string.Empty;

    /// <summary>Always positive. <see cref="Type"/> says whether it is money in or money out.</summary>
    public decimal Amount { get; set; }

    public TransactionType Type { get; set; }

    /// <summary>The day the transaction happened (no time component).</summary>
    public DateOnly Date { get; set; }

    public string? Description { get; set; }

    public Guid CategoryId { get; set; }

    public Category? Category { get; set; }

    public Guid UserId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
