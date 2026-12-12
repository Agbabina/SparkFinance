using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.Models;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

public record SaveBudgetDto(Guid CategoryId, decimal Limit);

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class BudgetController(AppDbContext db, ActivityLogger log) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetAll() =>
        Ok(await db.Budgets.AsNoTracking()
            .Include(b => b.Category)
            .Where(b => b.UserId == UserId)
            .ToListAsync());

    // PUT creates or changes the budget for a category. A limit of 0 removes it.
    [HttpPut]
    public async Task<IActionResult> Save(SaveBudgetDto dto)
    {
        if (dto.Limit < 0)
            return BadRequest(new { Message = "Limit cannot be negative." });

        var category = await db.Categories.FindAsync(dto.CategoryId);
        if (category is null || category.Type != TransactionType.Expense)
            return BadRequest(new { Message = "Pick an expense category." });

        var budget = await db.Budgets
            .FirstOrDefaultAsync(b => b.UserId == UserId && b.CategoryId == dto.CategoryId);

        if (dto.Limit == 0)
        {
            if (budget is not null) db.Budgets.Remove(budget);
        }
        else if (budget is null)
        {
            db.Budgets.Add(new Budget { UserId = UserId, CategoryId = dto.CategoryId, Limit = dto.Limit });
        }
        else
        {
            budget.Limit = dto.Limit;
        }

        await db.SaveChangesAsync();
        await log.LogAsync(User, "Changed a budget");
        return NoContent();
    }
}
