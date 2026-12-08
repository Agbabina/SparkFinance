using SparkFinance.Server.Models;

namespace SparkFinance.Server.Models
{
    public class Wallet
    {
        public int Id { get; set; } 
        public string Name { get; set; } = string.Empty;
        public decimal Balance { get; set; }
        public string Currency { get; set; } = string.Empty;
        public WalletType WalletType { get; set; }
        public Guid UserId { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
