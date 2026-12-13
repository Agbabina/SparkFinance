namespace SparkFinance.Server.Models
{
    public class SavingsGoal
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public decimal TargetAmount { get; set; }
        public decimal CurrentAmount { get; set; }
        public string? Description { get; set; }
        public bool IsCompleted { get; set; }
        public Guid UserID { get; set;  }
        public DateOnly StartDate { get; set; }
        public DateOnly EndDate { get; set; }
        public DateTime CreatedAt { get; set; }

    }
}
