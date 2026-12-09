using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services;

/// <summary>CRUD for a user's savings goals. Every query is limited to the given user.</summary>
public class SavingsGoalService(AppDbContext db)
{
    private static SavingsGoalResponseDto MapToDto(SavingsGoal goal)
    {
        // Calculated on the fly (not stored). Never negative, even if the user saved more than the target.
        var remainingAmount = Math.Max(0, goal.TargetAmount - goal.CurrentAmount);

        return new SavingsGoalResponseDto(
            goal.Id,
            goal.Title,
            goal.TargetAmount,
            goal.CurrentAmount,
            remainingAmount,
            goal.Description,
            goal.StartDate,
            goal.TargetDate,
            goal.IsCompleted);
    }

    /// <summary>All of the user's goals, ordered by the soonest target date.</summary>
    public async Task<List<SavingsGoalResponseDto>> GetAllAsync(Guid userId)
    {
        var goals = await db.SavingsGoals
            .AsNoTracking()
            .Where(g => g.UserId == userId)
            .OrderBy(g => g.TargetDate)
            .ToListAsync();

        return goals.Select(MapToDto).ToList();
    }

    /// <summary>Returns one goal, or null if it doesn't exist or belongs to another user.</summary>
    public async Task<SavingsGoalResponseDto?> GetByIdAsync(int id, Guid userId)
    {
        var goal = await db.SavingsGoals
            .AsNoTracking()
            .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);

        return goal is null ? null : MapToDto(goal);
    }

    /// <summary>Creates a goal. Throws <see cref="ArgumentException"/> if the input is invalid.</summary>
    public async Task<SavingsGoalResponseDto> CreateAsync(CreateSavingsGoalDto dto, Guid userId)
    {
        ValidateGoal(dto.Title, dto.TargetAmount, dto.CurrentAmount, dto.StartDate, dto.TargetDate);

        var goal = new SavingsGoal
        {
            Title = dto.Title.Trim(),
            TargetAmount = dto.TargetAmount,
            CurrentAmount = dto.CurrentAmount,
            Description = dto.Description,
            StartDate = dto.StartDate,
            TargetDate = dto.TargetDate,
            IsCompleted = dto.CurrentAmount >= dto.TargetAmount,
            UserId = userId
        };

        db.SavingsGoals.Add(goal);
        await db.SaveChangesAsync();
        return MapToDto(goal);
    }

    /// <summary>
    /// Updates a goal. Returns null if it isn't found.
    /// Throws <see cref="ArgumentException"/> if the new values are invalid.
    /// </summary>
    public async Task<SavingsGoalResponseDto?> UpdateAsync(int id, UpdateSavingsGoalDto dto, Guid userId)
    {
        var goal = await db.SavingsGoals.FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);
        if (goal is null)
            return null;

        ValidateGoal(dto.Title, dto.TargetAmount, dto.CurrentAmount, dto.StartDate, dto.TargetDate);

        goal.Title = dto.Title.Trim();
        goal.TargetAmount = dto.TargetAmount;
        goal.CurrentAmount = dto.CurrentAmount;
        goal.Description = dto.Description;
        goal.StartDate = dto.StartDate;
        goal.TargetDate = dto.TargetDate;

        // Completed if the user ticked it, or if they have saved enough.
        goal.IsCompleted = dto.IsCompleted || dto.CurrentAmount >= dto.TargetAmount;

        await db.SaveChangesAsync();
        return MapToDto(goal);
    }

    /// <summary>Deletes a goal. Returns false if it isn't found.</summary>
    public async Task<bool> DeleteAsync(int id, Guid userId)
    {
        var goal = await db.SavingsGoals.FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);
        if (goal is null)
            return false;

        db.Remove(goal);
        await db.SaveChangesAsync();
        return true;
    }

    private static void ValidateGoal(string title, decimal targetAmount, decimal currentAmount, DateTime startDate, DateTime targetDate)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("Title is required.");

        // The target must be positive, and what's saved so far must be between 0 and the target.
        if (targetAmount <= 0 || currentAmount < 0 || currentAmount > targetAmount)
            throw new ArgumentException("Amounts must be valid and current amount cannot exceed target amount.");

        // Compare dates only, so the time of day doesn't matter.
        if (targetDate.Date < startDate.Date)
            throw new ArgumentException("Target date cannot be before start date.");
    }
}
