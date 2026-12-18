using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CategoryController(AppDbContext db) : ControllerBase
{
    // GET: api/category
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await db.Categories.AsNoTracking().OrderBy(c => c.Name).ToListAsync());
    }

    // POST: api/category
    [HttpPost]
    public async Task<IActionResult> Create(CreateCategoryDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { Message = "Name must exist." });

        if (!Enum.IsDefined(dto.Type))
            return BadRequest(new { Message = "Type must be 0 (Income) or 1 (Expense)." });

        var category = new Category { Name = dto.Name.Trim(), Type = dto.Type };
        db.Categories.Add(category);
        await db.SaveChangesAsync();

        return Ok(category);
    }
}
