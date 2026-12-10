using System.Text.Json.Serialization;

namespace SparkFinance.Server.Models
{
    public class Category
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = string.Empty;
        public TransactionType Type { get; set; }
        public Guid? UserId { get; set; }
        [JsonIgnore]
        public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
    }
}
