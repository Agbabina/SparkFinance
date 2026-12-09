using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services;

public class TransactionService(AppDbContext db)
{
    public Task<List<Transaction>> GetAllAsync(Guid userId, CancellationToken ct = default) =>
        UserTransactions(userId)
            .AsNoTracking()
            .Include(t => t.Category)
            .OrderByDescending(t => t.Date)
            .ToListAsync(ct);

    public Task<Transaction?> GetByIdAsync(Guid id, Guid userId, CancellationToken ct = default) =>
        UserTransactions(userId)
            .AsNoTracking()
            .Include(t => t.Category)
            .FirstOrDefaultAsync(t => t.Id == id, ct);

    public async Task<Transaction> CreateAsync(
        CreateTransactionDto dto, Guid userId, CancellationToken ct = default)
    {
        Validate(dto.Title, dto.Amount);
        var category = await GetCategoryAsync(dto.CategoryId, dto.Type, ct);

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
        await db.SaveChangesAsync(ct);

        transaction.Category = category;
        return transaction;
    }

    public async Task<Transaction?> UpdateAsync(
        Guid id, UpdateTransactionDto dto, Guid userId, CancellationToken ct = default)
    {
        var transaction = await FindAsync(id, userId, ct);
        if (transaction is null)
            return null;

        Validate(dto.Title, dto.Amount);
        var category = await GetCategoryAsync(dto.CategoryId, dto.Type, ct);

        transaction.Title = dto.Title.Trim();
        transaction.Amount = dto.Amount;
        transaction.Type = dto.Type;
        transaction.Date = dto.Date;
        transaction.Description = dto.Description;
        transaction.CategoryId = dto.CategoryId;

        await db.SaveChangesAsync(ct);

        transaction.Category = category;
        return transaction;
    }

    public async Task<bool> DeleteAsync(Guid id, Guid userId, CancellationToken ct = default)
    {
        var transaction = await FindAsync(id, userId, ct);
        if (transaction is null)
            return false;

        db.Remove(transaction);
        await db.SaveChangesAsync(ct);
        return true;
    }

    private IQueryable<Transaction> UserTransactions(Guid userId) =>
        db.Transactions.Where(t => t.UserId == userId);

    private Task<Transaction?> FindAsync(Guid id, Guid userId, CancellationToken ct) =>
        UserTransactions(userId).FirstOrDefaultAsync(t => t.Id == id, ct);

    private async Task<Category> GetCategoryAsync(
        Guid categoryId, TransactionType type, CancellationToken ct) =>
        await db.Categories.FirstOrDefaultAsync(c => c.Id == categoryId && c.Type == type, ct)
        ?? throw new ArgumentException("A matching category is required.");

    private static void Validate(string title, decimal amount)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("Title is required.");

        if (amount <= 0)
            throw new ArgumentException("Amount must be greater than zero.");
    }
}