namespace SparkFinance.Server.Models;

/// <summary>A place where the user keeps money (cash, a bank account, savings, ...).</summary>
public class Wallet
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Current amount of money in the wallet. Recurring transactions update this automatically.</summary>
    public decimal Balance { get; set; }

    /// <summary>Currency code or symbol chosen by the user (e.g. "NGN").</summary>
    public string Currency { get; set; } = string.Empty;

    public WalletType WalletType { get; set; }

    public Guid UserId { get; set; }

    public DateTime CreatedAt { get; set; }
}
