using System.Text.Json.Serialization;

namespace SparkFinance.Server.Models
{
    public class User
    {
        public Guid Id { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;

        [JsonIgnore]
        public string PassWordHash { get; set; } = string.Empty;

        public DateTime CreatedAt;
        public DateTime UpdatedAt;

        public ICollection<Wallet> Wallets { get; set; } = new List<Wallet>();
        public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
        public ICollection<Budget> Budgets { get; set; } = new List<Budget>();
        public ICollection<SafeToSpend> SafeToSpends { get; set; } = new List<SafeToSpend>();
    }
}