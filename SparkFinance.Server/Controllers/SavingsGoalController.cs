using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/savingsgoal")]
    public class SavingsGoalController(SavingsGoalService service, ActivityLogger log) : ControllerBase
    {
        private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct) =>
            Ok(await service.GetAllAsync(UserId, ct));

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetById(Guid id, CancellationToken ct) =>
            await service.GetByIdAsync(id, UserId, ct) is { } item ? Ok(item) : NotFound();

        [HttpPost]
        public async Task<IActionResult> Create(CreateSavingsGoalDto dto, CancellationToken ct)
        {
            try
            {
                var item = await service.CreateAsync(dto, UserId, ct);
                await log.LogAsync(User, "Added a savings goal");
                return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        [HttpPut("{id:guid}")]
        public async Task<IActionResult> Update(Guid id, UpdateSavingsGoalDto dto, CancellationToken ct)
        {
            try
            {
                if (!await service.UpdateAsync(id, dto, UserId, ct))
                    return NotFound();
                await log.LogAsync(User, "Updated a savings goal");
                return NoContent();
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
        {
            if (!await service.DeleteAsync(id, UserId, ct))
                return NotFound();
            await log.LogAsync(User, "Deleted a savings goal");
            return NoContent();
        }
    }
}
