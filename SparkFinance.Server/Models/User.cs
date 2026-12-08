using System.Text.Json.Serialization;
namespace SparkFinance.Server.Models;
public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    [JsonIgnore] public string PassWordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "User";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    [JsonIgnore] public ICollection<Wallet> Wallets { get; set; } = new List<Wallet>();
    [JsonIgnore] public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}