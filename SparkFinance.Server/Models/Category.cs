using System.Text.Json.Serialization;

namespace SparkFinance.Server.Models;

/// <summary>
/// A label for grouping transactions (e.g. "Groceries", "Salary").
/// A category is either an Income or an Expense category, and transactions
/// may only use a category whose type matches their own.
/// </summary>
public class Category
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string Name { get; set; } = string.Empty;

    public TransactionType Type { get; set; }

    /// <summary>Navigation property. Ignored in JSON to avoid circular references.</summary>
    [JsonIgnore]
    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
