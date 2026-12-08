using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Services;
public class SavingsGoalService(AppDbContext db)
{
 private static SavingsGoalResponseDto Map(SavingsGoal x)=>new(x.Id,x.Title,x.TargetAmount,x.CurrentAmount,Math.Max(0,x.TargetAmount-x.CurrentAmount),x.Description,x.StartDate,x.TargetDate,x.IsCompleted);
 public async Task<List<SavingsGoalResponseDto>> GetAllAsync(Guid userId)=> (await db.SavingsGoals.AsNoTracking().Where(x=>x.UserId==userId).OrderBy(x=>x.TargetDate).ToListAsync()).Select(Map).ToList();
 public async Task<SavingsGoalResponseDto?> GetByIdAsync(int id,Guid userId){var x=await db.SavingsGoals.AsNoTracking().FirstOrDefaultAsync(x=>x.Id==id&&x.UserId==userId);return x is null?null:Map(x);}
 public async Task<SavingsGoalResponseDto> CreateAsync(CreateSavingsGoalDto dto,Guid userId){Validate(dto.Title,dto.TargetAmount,dto.CurrentAmount,dto.StartDate,dto.TargetDate);var x=new SavingsGoal{Title=dto.Title.Trim(),TargetAmount=dto.TargetAmount,CurrentAmount=dto.CurrentAmount,Description=dto.Description,StartDate=dto.StartDate,TargetDate=dto.TargetDate,IsCompleted=dto.CurrentAmount>=dto.TargetAmount,UserId=userId};db.SavingsGoals.Add(x);await db.SaveChangesAsync();return Map(x);}
 public async Task<SavingsGoalResponseDto?> UpdateAsync(int id,UpdateSavingsGoalDto dto,Guid userId){var x=await db.SavingsGoals.FirstOrDefaultAsync(x=>x.Id==id&&x.UserId==userId);if(x is null)return null;Validate(dto.Title,dto.TargetAmount,dto.CurrentAmount,dto.StartDate,dto.TargetDate);x.Title=dto.Title.Trim();x.TargetAmount=dto.TargetAmount;x.CurrentAmount=dto.CurrentAmount;x.Description=dto.Description;x.StartDate=dto.StartDate;x.TargetDate=dto.TargetDate;x.IsCompleted=dto.IsCompleted||dto.CurrentAmount>=dto.TargetAmount;await db.SaveChangesAsync();return Map(x);}
 public async Task<bool> DeleteAsync(int id,Guid userId){var x=await db.SavingsGoals.FirstOrDefaultAsync(x=>x.Id==id&&x.UserId==userId);if(x is null)return false;db.Remove(x);await db.SaveChangesAsync();return true;}
 private static void Validate(string title,decimal target,decimal current,DateTime start,DateTime end){if(string.IsNullOrWhiteSpace(title))throw new ArgumentException("Title is required.");if(target<=0||current<0||current>target)throw new ArgumentException("Amounts must be valid and current amount cannot exceed target amount.");if(end.Date<start.Date)throw new ArgumentException("Target date cannot be before start date.");}
}