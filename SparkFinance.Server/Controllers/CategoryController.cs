using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Controllers;

[ApiController]
[Microsoft.AspNetCore.Authorization.Authorize]
[Route("api/[controller]")]
public class CategoryController(AppDbContext db) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET: api/category
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await db.Categories.AsNoTracking()
            .Where(c => c.UserId == UserId)
            .OrderBy(c => c.Name)
            .ToListAsync());
    }

    // POST: api/category
    [HttpPost]
    public async Task<IActionResult> Create(CreateCategoryDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { Message = "Name must exist." });

        if (!Enum.IsDefined(dto.Type))
            return BadRequest(new { Message = "Type must be 0 (Income) or 1 (Expense)." });

        if (await db.Categories.AnyAsync(c =>
                c.UserId == UserId && c.Type == dto.Type && c.Name == dto.Name.Trim()))
            return BadRequest(new { Message = "A category with this name already exists." });

        var category = new Category { Name = dto.Name.Trim(), Type = dto.Type, UserId = UserId };
        db.Categories.Add(category);
        await db.SaveChangesAsync();

        return Ok(category);
    }
}
