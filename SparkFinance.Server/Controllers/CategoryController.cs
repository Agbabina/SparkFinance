using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Controllers;
[Authorize,ApiController,Route("api/[controller]")]
public class CategoryController(AppDbContext db):ControllerBase
{
 [HttpGet] public async Task<IActionResult> GetAll()=>Ok(await db.Categories.AsNoTracking().OrderBy(c=>c.Name).ToListAsync());
 [HttpPost] public async Task<IActionResult> Create(CreateCategoryDto dto){if(string.IsNullOrWhiteSpace(dto.Name))return BadRequest(new{message="Name is required."});if(!Enum.IsDefined(dto.Type))return BadRequest(new{message="Invalid category type."});if(await db.Categories.AnyAsync(c=>c.Name.ToLower()==dto.Name.Trim().ToLower()&&c.Type==dto.Type))return Conflict(new{message="Category already exists."});var c=new Category{Name=dto.Name.Trim(),Type=dto.Type};db.Categories.Add(c);await db.SaveChangesAsync();return Ok(c);}
}