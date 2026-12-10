using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class BudgetController(BudgetService budgetService) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) =>
        Ok(await budgetService.GetAllAsync(UserId, ct));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateBudgetDto dto, CancellationToken ct)
    {
        try { return Ok(await budgetService.CreateAsync(dto, UserId, ct)); }
        catch (ArgumentException ex) { return BadRequest(new { Message = ex.Message }); }
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateBudgetDto dto, CancellationToken ct)
    {
        try
        {
            var budget = await budgetService.UpdateAsync(id, dto, UserId, ct);
            return budget is null ? NotFound("Budget not found.") : Ok(budget);
        }
        catch (ArgumentException ex) { return BadRequest(new { Message = ex.Message }); }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct) =>
        await budgetService.DeleteAsync(id, UserId, ct) ? NoContent() : NotFound("Budget not found.");
}
