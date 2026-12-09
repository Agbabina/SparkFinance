using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services;

/// <summary>
/// CRUD for a user's income/expense transactions.
/// Every query is limited to the given user, so one user can never see or change another's data.
/// </summary>
public class TransactionService(AppDbContext db)
{
    /// <summary>All of the user's transactions (with category), newest first.</summary>
    public async Task<List<Transaction>> GetAllAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await db.Transactions
            .AsNoTracking()
            .Include(t => t.Category)
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.Date)
            .ToListAsync(cancellationToken);

    /// <summary>Returns one transaction, or null if it doesn't exist or belongs to another user.</summary>
    public async Task<Transaction?> GetByIdAsync(Guid id, Guid userId, CancellationToken cancellationToken = default) =>
        await db.Transactions
            .AsNoTracking()
            .Include(t => t.Category)
            .FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId, cancellationToken);

    /// <summary>Creates a transaction. Throws <see cref="ArgumentException"/> if the input is invalid.</summary>
    public async Task<Transaction> CreateAsync(CreateTransactionDto dto, Guid userId, CancellationToken cancellationToken = default)
    {
        ValidateTransaction(dto.Title, dto.Amount);
        var category = await GetMatchingCategoryAsync(dto.CategoryId, dto.Type, cancellationToken);

        var transaction = new Transaction
        {
            Title = dto.Title.Trim(),
            Amount = dto.Amount,
            Type = dto.Type,
            Date = dto.Date,
            Description = dto.Description,
            CategoryId = dto.CategoryId,
            UserId = userId
        };

        db.Add(transaction);
        await db.SaveChangesAsync(cancellationToken);

        // Attach the category after saving so callers get the name back without another query.
        transaction.Category = category;
        return transaction;
    }

    /// <summary>
    /// Updates a transaction. Returns null if it isn't found.
    /// Throws <see cref="ArgumentException"/> if the new values are invalid.
    /// </summary>
    public async Task<Transaction?> UpdateAsync(Guid id, UpdateTransactionDto dto, Guid userId, CancellationToken cancellationToken = default)
    {
        var transaction = await db.Transactions.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId, cancellationToken);
        if (transaction is null)
            return null;

        ValidateTransaction(dto.Title, dto.Amount);
        var category = await GetMatchingCategoryAsync(dto.CategoryId, dto.Type, cancellationToken);

        transaction.Title = dto.Title.Trim();
        transaction.Amount = dto.Amount;
        transaction.Type = dto.Type;
        transaction.Date = dto.Date;
        transaction.Description = dto.Description;
        transaction.CategoryId = dto.CategoryId;

        await db.SaveChangesAsync(cancellationToken);

        transaction.Category = category;
        return transaction;
    }

    /// <summary>Deletes a transaction. Returns false if it isn't found.</summary>
    public async Task<bool> DeleteAsync(Guid id, Guid userId, CancellationToken cancellationToken = default)
    {
        var transaction = await db.Transactions.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId, cancellationToken);
        if (transaction is null)
            return false;

        db.Remove(transaction);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    /// <summary>
    /// Finds the category and checks that its type (Income/Expense) matches the transaction's type,
    /// e.g. an Expense can't be filed under an Income category.
    /// </summary>
    private async Task<Category> GetMatchingCategoryAsync(Guid categoryId, TransactionType type, CancellationToken cancellationToken)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == categoryId && c.Type == type, cancellationToken);

        return category ?? throw new ArgumentException("A matching category is required.");
    }

    private static void ValidateTransaction(string title, decimal amount)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("Title is required.");

        if (amount <= 0)
            throw new ArgumentException("Amount must be greater than zero.");
    }
}
