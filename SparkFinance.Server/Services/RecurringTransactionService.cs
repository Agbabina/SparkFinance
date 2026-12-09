using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services;

/// <summary>
/// CRUD for recurring transactions (e.g. rent, salary, subscriptions) plus the logic that
/// turns due schedules into real transactions and wallet balance changes.
/// </summary>
public class RecurringTransactionService(AppDbContext appDb, WalletDbContext walletDb)
{
    private static RecurringTransactionResponseDto MapToDto(RecurringTransaction schedule) => new(
        schedule.Id,
        schedule.Title,
        schedule.Amount,
        schedule.Description,
        schedule.Type,
        schedule.Frequency,
        schedule.StartDate,
        schedule.NextOccurrence,
        schedule.EndDate,
        schedule.IsActive,
        schedule.CategoryId,
        schedule.WalletId,
        schedule.CreatedAt);

    /// <summary>All of the user's schedules, soonest due first.</summary>
    public async Task<List<RecurringTransactionResponseDto>> GetAllAsync(Guid userId)
    {
        var schedules = await appDb.RecurringTransactions
            .AsNoTracking()
            .Where(r => r.UserId == userId)
            .OrderBy(r => r.NextOccurrence)
            .ToListAsync();

        return schedules.Select(MapToDto).ToList();
    }

    /// <summary>Returns one schedule, or null if it doesn't exist or belongs to another user.</summary>
    public async Task<RecurringTransactionResponseDto?> GetByIdAsync(int id, Guid userId)
    {
        var schedule = await appDb.RecurringTransactions
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId);

        return schedule is null ? null : MapToDto(schedule);
    }

    /// <summary>Creates a schedule. Throws <see cref="ArgumentException"/> if the input is invalid.</summary>
    public async Task<RecurringTransactionResponseDto> CreateAsync(CreateRecurringTransactionDto dto, Guid userId)
    {
        ValidateSchedule(dto.Title, dto.Amount, dto.StartDate, dto.EndDate);
        await EnsureCategoryAndWalletExistAsync(dto.CategoryId, dto.Type, dto.WalletId, userId);

        // Store dates as UTC so they compare correctly with DateTime.UtcNow in the processor.
        var startDate = DateTime.SpecifyKind(dto.StartDate, DateTimeKind.Utc);

        var schedule = new RecurringTransaction
        {
            Title = dto.Title.Trim(),
            Amount = dto.Amount,
            Description = dto.Description,
            Type = dto.Type,
            Frequency = dto.Frequency,
            StartDate = startDate,
            NextOccurrence = startDate, // The first run happens on the start date.
            EndDate = dto.EndDate,
            CategoryId = dto.CategoryId,
            WalletId = dto.WalletId,
            UserId = userId
        };

        appDb.Add(schedule);
        await appDb.SaveChangesAsync();
        return MapToDto(schedule);
    }

    /// <summary>
    /// Updates a schedule. Returns null if it isn't found.
    /// Throws <see cref="ArgumentException"/> if the new values are invalid.
    /// </summary>
    public async Task<RecurringTransactionResponseDto?> UpdateAsync(int id, UpdateRecurringTransactionDto dto, Guid userId)
    {
        var schedule = await appDb.RecurringTransactions.FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId);
        if (schedule is null)
            return null;

        ValidateSchedule(dto.Title, dto.Amount, dto.StartDate, dto.EndDate);
        await EnsureCategoryAndWalletExistAsync(dto.CategoryId, dto.Type, dto.WalletId, userId);

        schedule.Title = dto.Title.Trim();
        schedule.Amount = dto.Amount;
        schedule.Description = dto.Description;
        schedule.Type = dto.Type;
        schedule.Frequency = dto.Frequency;
        schedule.StartDate = dto.StartDate;
        schedule.EndDate = dto.EndDate;
        schedule.IsActive = dto.IsActive;
        schedule.CategoryId = dto.CategoryId;
        schedule.WalletId = dto.WalletId;

        // Restart the schedule from the (possibly new) start date.
        schedule.NextOccurrence = dto.StartDate;

        await appDb.SaveChangesAsync();
        return MapToDto(schedule);
    }

    /// <summary>Deletes a schedule. Returns false if it isn't found. Transactions it already created are kept.</summary>
    public async Task<bool> DeleteAsync(int id, Guid userId)
    {
        var schedule = await appDb.RecurringTransactions.FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId);
        if (schedule is null)
            return false;

        appDb.Remove(schedule);
        await appDb.SaveChangesAsync();
        return true;
    }

    /// <summary>
    /// Runs every active schedule whose <c>NextOccurrence</c> is on or before <paramref name="now"/>:
    /// creates the transaction, adjusts the wallet balance and moves the schedule to its next date.
    /// Called by <see cref="RecurringTransactionProcessor"/> once a minute.
    /// </summary>
    /// <returns>How many transactions were created.</returns>
    public async Task<int> ProcessDueAsync(DateTime now, CancellationToken cancellationToken = default)
    {
        var dueSchedules = await appDb.RecurringTransactions
            .Where(r => r.IsActive
                        && r.NextOccurrence <= now
                        && (r.EndDate == null || r.NextOccurrence <= r.EndDate))
            .ToListAsync(cancellationToken);

        var processedCount = 0;

        foreach (var schedule in dueSchedules)
        {
            var wallet = await walletDb.Wallets.FirstOrDefaultAsync(
                w => w.Id == schedule.WalletId && w.UserId == schedule.UserId,
                cancellationToken);

            // The wallet was deleted (or never existed): switch the schedule off instead of retrying forever.
            if (wallet is null)
            {
                schedule.IsActive = false;
                continue;
            }

            appDb.Transactions.Add(new Transaction
            {
                Title = schedule.Title,
                Amount = schedule.Amount,
                Type = schedule.Type,
                Date = DateOnly.FromDateTime(schedule.NextOccurrence),
                Description = schedule.Description,
                CategoryId = schedule.CategoryId,
                UserId = schedule.UserId
            });

            // Income adds to the balance, expenses subtract from it.
            wallet.Balance += schedule.Type == TransactionType.Income ? schedule.Amount : -schedule.Amount;

            // Move forward ONE period per run. If the app was off for a while, the schedule
            // catches up one occurrence per processor tick (once a minute).
            schedule.NextOccurrence = GetNextOccurrence(schedule.NextOccurrence, schedule.Frequency);

            // Past the end date: this was the last run, so switch the schedule off.
            if (schedule.EndDate.HasValue && schedule.NextOccurrence > schedule.EndDate.Value)
                schedule.IsActive = false;

            processedCount++;
        }

        if (dueSchedules.Count > 0)
        {
            // Transactions and wallets live in different contexts, so these are two separate saves.
            // If the second one fails, the first has already been committed.
            await appDb.SaveChangesAsync(cancellationToken);
            await walletDb.SaveChangesAsync(cancellationToken);
        }

        return processedCount;
    }

    /// <summary>
    /// Makes sure the category exists with the same type (Income/Expense) as the schedule,
    /// and that the wallet exists and belongs to the user.
    /// </summary>
    private async Task EnsureCategoryAndWalletExistAsync(Guid categoryId, TransactionType type, int walletId, Guid userId)
    {
        var categoryMatches = await appDb.Categories.AnyAsync(c => c.Id == categoryId && c.Type == type);
        if (!categoryMatches)
            throw new ArgumentException("A matching category is required.");

        var walletBelongsToUser = await walletDb.Wallets.AnyAsync(w => w.Id == walletId && w.UserId == userId);
        if (!walletBelongsToUser)
            throw new ArgumentException("Wallet not found.");
    }

    /// <summary>Adds one period (day, week, month or year) to a date.</summary>
    private static DateTime GetNextOccurrence(DateTime current, RecurrenceFrequency frequency) => frequency switch
    {
        RecurrenceFrequency.Daily => current.AddDays(1),
        RecurrenceFrequency.Weekly => current.AddDays(7),
        RecurrenceFrequency.Monthly => current.AddMonths(1),
        RecurrenceFrequency.Yearly => current.AddYears(1),
        _ => throw new ArgumentOutOfRangeException(nameof(frequency))
    };

    private static void ValidateSchedule(string title, decimal amount, DateTime startDate, DateTime? endDate)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("Title is required.");

        if (amount <= 0)
            throw new ArgumentException("Amount must be greater than zero.");

        if (endDate.HasValue && endDate.Value < startDate)
            throw new ArgumentException("End date cannot be before start date.");
    }
}
