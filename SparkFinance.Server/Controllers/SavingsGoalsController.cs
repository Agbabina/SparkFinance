using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

[Authorize]
[ApiController]
[Route("api/savings-goals")]
public class SavingsGoalsController(SavingsGoalService service) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) =>
        Ok(await service.GetAllAsync(UserId, ct));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateSavingsGoalDto dto, CancellationToken ct)
    {
        try { return Ok(await service.CreateAsync(dto, UserId, ct)); }
        catch (ArgumentException ex) { return BadRequest(new { Message = ex.Message }); }
    }

    [HttpPost("{id:guid}/contributions")]
    public async Task<IActionResult> AddContribution(Guid id, [FromBody] AddSavingsContributionDto dto, CancellationToken ct)
    {
        try
        {
            var goal = await service.AddContributionAsync(id, dto, UserId, ct);
            return goal is null ? NotFound("Savings goal not found.") : Ok(goal);
        }
        catch (ArgumentException ex) { return BadRequest(new { Message = ex.Message }); }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct) =>
        await service.DeleteAsync(id, UserId, ct) ? NoContent() : NotFound("Savings goal not found.");
}
