using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

/// <summary>Manage the logged-in user's savings goals.</summary>
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class SavingsGoalController(SavingsGoalService service) : ControllerBase
{
    /// <summary>The logged-in user's ID, read from the JWT.</summary>
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET: api/savingsgoal
    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await service.GetAllAsync(UserId));

    // GET: api/savingsgoal/{id}
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var goal = await service.GetByIdAsync(id, UserId);
        return goal is null ? NotFound() : Ok(goal);
    }

    // POST: api/savingsgoal
    [HttpPost]
    public async Task<IActionResult> Create(CreateSavingsGoalDto dto)
    {
        try
        {
            var goal = await service.CreateAsync(dto, UserId);
            return CreatedAtAction(nameof(GetById), new { id = goal.Id }, goal);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // PUT: api/savingsgoal/{id}
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateSavingsGoalDto dto)
    {
        try
        {
            var goal = await service.UpdateAsync(id, dto, UserId);
            return goal is null ? NotFound() : Ok(goal);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // DELETE: api/savingsgoal/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        await service.DeleteAsync(id, UserId) ? NoContent() : NotFound();
}
