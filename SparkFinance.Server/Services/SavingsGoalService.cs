using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services;

public class SavingsGoalService(AppDbContext db)
{
    public async Task<List<SavingsGoalDto>> GetAllAsync(Guid userId, CancellationToken ct = default) =>
        (await db.SavingsGoals.AsNoTracking()
            .Where(g => g.UserId == userId)
            .OrderBy(g => g.TargetDate)
            .ToListAsync(ct))
        .Select(ToDto)
        .ToList();

    public async Task<SavingsGoalDto> CreateAsync(CreateSavingsGoalDto dto, Guid userId, CancellationToken ct = default)
    {
        ValidateName(dto.Name);
        if (dto.TargetAmount <= 0) throw new ArgumentException("Target amount must be greater than zero.");
        var goal = new SavingsGoal
        {
            UserId = userId,
            Name = dto.Name.Trim(),
            TargetAmount = dto.TargetAmount,
            TargetDate = dto.TargetDate
        };
        db.SavingsGoals.Add(goal);
        await db.SaveChangesAsync(ct);
        return ToDto(goal);
    }

    public async Task<SavingsGoalDto?> AddContributionAsync(Guid id, AddSavingsContributionDto dto, Guid userId, CancellationToken ct = default)
    {
        if (dto.Amount <= 0) throw new ArgumentException("Contribution must be greater than zero.");
        var goal = await db.SavingsGoals.FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId, ct);
        if (goal is null) return null;
        goal.CurrentAmount += dto.Amount;
        await db.SaveChangesAsync(ct);
        return ToDto(goal);
    }

    public async Task<bool> DeleteAsync(Guid id, Guid userId, CancellationToken ct = default)
    {
        var goal = await db.SavingsGoals.FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId, ct);
        if (goal is null) return false;
        db.SavingsGoals.Remove(goal);
        await db.SaveChangesAsync(ct);
        return true;
    }

    private static SavingsGoalDto ToDto(SavingsGoal goal)
    {
        var percent = goal.TargetAmount > 0
            ? (int)Math.Round(goal.CurrentAmount / goal.TargetAmount * 100)
            : 0;
        return new SavingsGoalDto(goal.Id, goal.Name, goal.TargetAmount, goal.CurrentAmount, goal.TargetDate, percent);
    }

    private static void ValidateName(string name)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("Goal name is required.");
    }
}
