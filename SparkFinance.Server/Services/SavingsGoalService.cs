using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services
{
    public class SavingsGoalService(AppDbContext _db)
    {
        public async Task<List<SavingsGoalResponseDto>> GetAllAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            var goals = await _db.SavingsGoals
                .AsNoTracking()
                .Where(g => g.UserId == userId)
                .OrderBy(g => g.TargetDate)
                .ToListAsync(cancellationToken);
            return goals.Select(ToDto).ToList();
        }

        public async Task<SavingsGoalResponseDto?> GetByIdAsync(Guid id, Guid userId, CancellationToken cancellationToken = default)
        {
            var goal = await _db.SavingsGoals
                .AsNoTracking()
                .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId, cancellationToken);
            return goal is null ? null : ToDto(goal);
        }

        public async Task<SavingsGoalResponseDto> CreateAsync(CreateSavingsGoalDto dto, Guid userId, CancellationToken cancellationToken = default)
        {
            Validate(dto.Name, dto.Description, dto.CurrentAmount, dto.TargetAmount, dto.StartDate, dto.TargetDate);

            var goal = new SavingsGoal
            {
                UserId = userId,
                Name = dto.Name.Trim(),
                Description = dto.Description,
                CurrentAmount = dto.CurrentAmount,
                TargetAmount = dto.TargetAmount,
                StartDate = dto.StartDate,
                TargetDate = dto.TargetDate,
                IsCompleted = dto.CurrentAmount >= dto.TargetAmount
            };

            _db.SavingsGoals.Add(goal);
            await _db.SaveChangesAsync(cancellationToken);
            return ToDto(goal);
        }

        public async Task<bool> UpdateAsync(Guid id, UpdateSavingsGoalDto dto, Guid userId, CancellationToken cancellationToken = default)
        {
            var goal = await _db.SavingsGoals
                .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId, cancellationToken);
            if (goal is null)
                return false;

            Validate(dto.Name, dto.Description, dto.CurrentAmount, dto.TargetAmount, dto.StartDate, dto.TargetDate);

            goal.Name = dto.Name.Trim();
            goal.Description = dto.Description;
            goal.CurrentAmount = dto.CurrentAmount;
            goal.TargetAmount = dto.TargetAmount;
            goal.StartDate = dto.StartDate;
            goal.TargetDate = dto.TargetDate;
            goal.IsCompleted = dto.CurrentAmount >= dto.TargetAmount;

            await _db.SaveChangesAsync(cancellationToken);
            return true;
        }

        public async Task<bool> DeleteAsync(Guid id, Guid userId, CancellationToken cancellationToken = default) =>
            await _db.SavingsGoals
                .Where(g => g.Id == id && g.UserId == userId)
                .ExecuteDeleteAsync(cancellationToken) > 0;

        private static void Validate(string name, string? description, decimal current, decimal target, DateOnly start, DateOnly end)
        {
            if (string.IsNullOrWhiteSpace(name) || name.Trim().Length > 100)
                throw new ArgumentException("Enter a name of up to 100 characters.");
            if (description?.Length > 500)
                throw new ArgumentException("Description can be up to 500 characters.");
            if (target <= 0 || target > 1_000_000_000_000m)
                throw new ArgumentException("Target must be between 0 and 1 trillion.");
            if (current < 0 || current > 1_000_000_000_000m)
                throw new ArgumentException("Saved amount can't be negative.");
            if (end < start)
                throw new ArgumentException("Target date can't be before the start date.");
        }

        private static SavingsGoalResponseDto ToDto(SavingsGoal g) => new()
        {
            Id = g.Id,
            Name = g.Name,
            Description = g.Description,
            CurrentAmount = g.CurrentAmount,
            TargetAmount = g.TargetAmount,
            StartDate = g.StartDate,
            TargetDate = g.TargetDate,
            IsCompleted = g.IsCompleted,
            CreatedAt = g.CreatedAt
        };
    }
}
