using System.Text.Json.Serialization;

namespace SparkFinance.Server.Models;

/// <summary>An account that can log in to SparkFinance.</summary>
public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string UserName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    /// <summary>
    /// Hashed password (never the plain text). Hidden from JSON so it is never sent to the client.
    /// The odd casing is kept on purpose: renaming it would require a database migration.
    /// </summary>
    [JsonIgnore]
    public string PassWordHash { get; set; } = string.Empty;

    /// <summary>"User" by default, or "Admin" for people who can open the admin dashboard.</summary>
    public string Role { get; set; } = "User";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // The two navigation properties below are not mapped in UserDbContext (wallets and
    // transactions live in other contexts). They are ignored in JSON as well.
    [JsonIgnore]
    public ICollection<Wallet> Wallets { get; set; } = new List<Wallet>();

    [JsonIgnore]
    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
