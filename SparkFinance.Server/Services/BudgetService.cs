using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services;

public class BudgetService(AppDbContext db)
{
    public async Task<List<BudgetDto>> GetAllAsync(Guid userId, CancellationToken ct = default)
    {
        var budgets = await db.Budgets.AsNoTracking()
            .Include(b => b.Category)
            .Where(b => b.UserId == userId)
            .ToListAsync(ct);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var monthStart = new DateOnly(today.Year, today.Month, 1);
        var categoryIds = budgets.Select(b => b.CategoryId).ToList();
        var expenses = await db.Transactions.AsNoTracking()
            .Where(t => t.UserId == userId
                && t.Type == TransactionType.Expense
                && t.Date >= monthStart
                && categoryIds.Contains(t.CategoryId))
            .Select(t => new { t.CategoryId, t.Amount })
            .ToListAsync(ct);
        var spentByCategory = expenses.GroupBy(e => e.CategoryId)
            .ToDictionary(g => g.Key, g => g.Sum(e => e.Amount));

        return budgets.Select(b => ToDto(b, spentByCategory.GetValueOrDefault(b.CategoryId)))
            .OrderByDescending(b => b.PercentUsed)
            .ToList();
    }

    public async Task<BudgetDto> CreateAsync(CreateBudgetDto dto, Guid userId, CancellationToken ct = default)
    {
        ValidateLimit(dto.Limit);
        var category = await db.Categories.FirstOrDefaultAsync(
            c => c.Id == dto.CategoryId && c.UserId == userId, ct)
            ?? throw new ArgumentException("Expense category does not exist.");
        if (category.Type != TransactionType.Expense)
            throw new ArgumentException("Budgets can only be set on expense categories.");
        if (await db.Budgets.AnyAsync(b => b.UserId == userId && b.CategoryId == dto.CategoryId, ct))
            throw new ArgumentException($"You already have a budget for {category.Name}.");

        var budget = new Budget { UserId = userId, CategoryId = category.Id, Limit = dto.Limit, Category = category };
        db.Budgets.Add(budget);
        await db.SaveChangesAsync(ct);
        return ToDto(budget, 0);
    }

    public async Task<BudgetDto?> UpdateAsync(Guid id, UpdateBudgetDto dto, Guid userId, CancellationToken ct = default)
    {
        ValidateLimit(dto.Limit);
        var budget = await db.Budgets.Include(b => b.Category)
            .FirstOrDefaultAsync(b => b.Id == id && b.UserId == userId, ct);
        if (budget is null) return null;
        budget.Limit = dto.Limit;
        await db.SaveChangesAsync(ct);
        return (await GetAllAsync(userId, ct)).First(b => b.Id == id);
    }

    public async Task<bool> DeleteAsync(Guid id, Guid userId, CancellationToken ct = default)
    {
        var budget = await db.Budgets.FirstOrDefaultAsync(b => b.Id == id && b.UserId == userId, ct);
        if (budget is null) return false;
        db.Budgets.Remove(budget);
        await db.SaveChangesAsync(ct);
        return true;
    }

    private static BudgetDto ToDto(Budget budget, decimal spent)
    {
        var percent = budget.Limit > 0 ? (int)Math.Round(spent / budget.Limit * 100) : 0;
        return new BudgetDto(budget.Id, budget.CategoryId, budget.Category?.Name ?? "Uncategorized",
            budget.Limit, spent, budget.Limit - spent, percent);
    }

    private static void ValidateLimit(decimal limit)
    {
        if (limit <= 0) throw new ArgumentException("Limit must be greater than zero.");
    }
}
