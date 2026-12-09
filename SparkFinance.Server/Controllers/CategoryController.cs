using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Controllers;

/// <summary>
/// Categories are shared by all users (they are not tied to a user ID).
/// This controller talks to the database directly because the logic is small.
/// </summary>
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CategoryController(AppDbContext db) : ControllerBase
{
    // GET: api/category - all categories, A to Z
    [HttpGet]
    public async Task<IActionResult> GetAll() =>
        Ok(await db.Categories.AsNoTracking().OrderBy(c => c.Name).ToListAsync());

    // POST: api/category
    [HttpPost]
    public async Task<IActionResult> Create(CreateCategoryDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { message = "Name is required." });

        // Rejects numbers that aren't a real TransactionType (e.g. 5).
        if (!Enum.IsDefined(dto.Type))
            return BadRequest(new { message = "Invalid category type." });

        var name = dto.Name.Trim();
        var lowerCaseName = name.ToLower();

        // Names are compared ignoring case, so "Food" and "food" count as duplicates.
        // The same name is allowed once per type (e.g. "Other" for both Income and Expense).
        var alreadyExists = await db.Categories.AnyAsync(existing =>
            existing.Name.ToLower() == lowerCaseName && existing.Type == dto.Type);

        if (alreadyExists)
            return Conflict(new { message = "Category already exists." });

        var category = new Category { Name = name, Type = dto.Type };
        db.Categories.Add(category);
        await db.SaveChangesAsync();

        return Ok(category);
    }
}
