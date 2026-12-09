namespace SparkFinance.Server.Models;

/// <summary>A target amount the user wants to save by a certain date.</summary>
public class SavingsGoal
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    /// <summary>How much the user wants to save in total.</summary>
    public decimal TargetAmount { get; set; }

    /// <summary>How much has been saved so far.</summary>
    public decimal CurrentAmount { get; set; }

    public string? Description { get; set; }

    public DateTime StartDate { get; set; } = DateTime.UtcNow;

    /// <summary>The date the user wants to reach the target by.</summary>
    public DateTime TargetDate { get; set; }

    /// <summary>True once <see cref="CurrentAmount"/> has reached <see cref="TargetAmount"/> (or the user marks it done).</summary>
    public bool IsCompleted { get; set; }

    public Guid UserId { get; set; }
}
