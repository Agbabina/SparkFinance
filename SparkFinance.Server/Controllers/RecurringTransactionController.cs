using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

/// <summary>Manage the logged-in user's recurring transactions (rent, salary, subscriptions...).</summary>
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class RecurringTransactionController(RecurringTransactionService service) : ControllerBase
{
    /// <summary>The logged-in user's ID, read from the JWT.</summary>
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET: api/recurringtransaction
    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await service.GetAllAsync(UserId));

    // GET: api/recurringtransaction/{id}
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var schedule = await service.GetByIdAsync(id, UserId);
        return schedule is null ? NotFound() : Ok(schedule);
    }

    // POST: api/recurringtransaction
    [HttpPost]
    public async Task<IActionResult> Create(CreateRecurringTransactionDto dto)
    {
        try
        {
            var schedule = await service.CreateAsync(dto, UserId);
            return CreatedAtAction(nameof(GetById), new { id = schedule.Id }, schedule);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // PUT: api/recurringtransaction/{id}
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateRecurringTransactionDto dto)
    {
        try
        {
            var schedule = await service.UpdateAsync(id, dto, UserId);
            return schedule is null ? NotFound() : Ok(schedule);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // DELETE: api/recurringtransaction/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        await service.DeleteAsync(id, UserId) ? NoContent() : NotFound();
}
