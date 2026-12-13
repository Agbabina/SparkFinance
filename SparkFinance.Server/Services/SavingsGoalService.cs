using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;


namespace SparkFinance.Server.Services
{
    public class SavingsGoalService(AppDbContext _db)
    {
       
        public async Task<List<SavingsGoalResponseDto>> GetAllAsync(Guid userId)
        {
           var goals = await _db.SavingsGoals
                .AsNoTracking()
                .Where(b => b.UserID == userId)
                .ToListAsync();
            return goals.ToList();
        }
        
    }
}
