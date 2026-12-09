namespace SparkFinance.Server.Models;

/// <summary>
/// A schedule that automatically creates a <see cref="Transaction"/> (and updates a wallet
/// balance) every time <see cref="NextOccurrence"/> is reached.
/// The background <c>RecurringTransactionProcessor</c> does the actual work.
/// </summary>
public class RecurringTransaction
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public string? Description { get; set; }

    public TransactionType Type { get; set; }

    public RecurrenceFrequency Frequency { get; set; }

    /// <summary>The first date the transaction should happen.</summary>
    public DateTime StartDate { get; set; }

    /// <summary>The next date a transaction will be generated. Moves forward after each run.</summary>
    public DateTime NextOccurrence { get; set; }

    /// <summary>Optional last date. Once passed, the schedule is switched off.</summary>
    public DateTime? EndDate { get; set; }

    /// <summary>Inactive schedules are skipped by the processor.</summary>
    public bool IsActive { get; set; } = true;

    public Guid CategoryId { get; set; }

    /// <summary>The wallet whose balance is changed each time the schedule runs.</summary>
    public int WalletId { get; set; }

    public Guid UserId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
