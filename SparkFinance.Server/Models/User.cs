using System.Text.Json.Serialization;

namespace SparkFinance.Server.Models
{
    public class User
    {
        public Guid Id { get; set; } 
        public string UserName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = "User";

        [JsonIgnore]
        public string PassWordHash { get; set; } = string.Empty;
        public DateTime CreatedAt;
        public DateTime UpdatedAt;
        public ICollection<Wallet> Wallets { get; set; }
        public ICollection<Transaction> Transactions { get; set; }
        // public ICollection<Budget> Budgets { get; set; }
        // public ICollection<SavingGoal> { get; set; }
        // public ICollection<RecurringTransaction> recurringTransactions { get; set; }
    }
}
