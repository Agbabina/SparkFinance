namespace SparkFinance.Server.DTOs
{
    public class CreateSavingsGoalDto
    {
        public string Name { get; set; }
        public string? Description { get; set;  }
        public decimal CurrentAmount { get; set; }
        public decimal TargetAmount { get; set; }
        public DateOnly StartDate { get; set; }
        public DateOnly TargetDate { get; set; }
        public bool IsCompleted { get; set; }

    }
    public class UpdateSavingsGoalDto
    {
        public string Name { get; set; }
        public string? Description { get; set; }
        public decimal CurrentAmount { get; set; }
        public decimal TargetAmount { get; set; }
        public DateOnly StartDate { get; set; }
        public DateOnly TargetDate { get; set; }
        public bool IsCompleted { get; set; }

    }
    public class SavingsGoalResponseDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public string? Description { get; set; }
        public decimal CurrentAmount { get; set; }
        public decimal TargetAmount { get; set; }
        public DateOnly StartDate { get; set; }
        public DateOnly TargetDate { get; set; }
        public bool IsCompleted { get; set; }
        public DateOnly CreatedAt { get; set; }

    }
}
