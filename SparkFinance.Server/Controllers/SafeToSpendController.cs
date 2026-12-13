using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/safetospend")]
    public class SafeToSpendController(SafeToSpendService service, ActivityLogger log) : ControllerBase
    {
        private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        // "today" comes from the browser, because the server's clock is in UTC
        [HttpGet("summary")]
        public async Task<IActionResult> Summary([FromQuery] DateOnly? today, CancellationToken ct) =>
            Ok(await service.GetSummaryAsync(UserId, today ?? DateOnly.FromDateTime(DateTime.UtcNow), ct));

        [HttpPost("{id:guid}/pay")]
        public async Task<IActionResult> Pay(Guid id, [FromQuery] DateOnly? today, CancellationToken ct)
        {
            if (!await service.PayAsync(id, UserId, today ?? DateOnly.FromDateTime(DateTime.UtcNow), ct))
                return NotFound(new { Message = "That bill doesn't exist or is already paid." });
            await log.LogAsync(User, "Paid a bill");
            return NoContent();
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct) =>
            Ok(await service.GetAllAsync(UserId, ct));

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetById(Guid id, CancellationToken ct) =>
            await service.GetByIdAsync(id, UserId, ct) is { } item ? Ok(item) : NotFound();

        [HttpPost]
        public async Task<IActionResult> Create(CreateSafeToSpendDto dto, CancellationToken ct)
        {
            try
            {
                var item = await service.CreateAsync(dto, UserId, ct);
                await log.LogAsync(User, "Added a bill");
                return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        [HttpPut("{id:guid}")]
        public async Task<IActionResult> Update(Guid id, UpdateSafeToSpendDto dto, CancellationToken ct)
        {
            try
            {
                if (!await service.UpdateAsync(id, dto, UserId, ct))
                    return NotFound();
                await log.LogAsync(User, "Updated a bill");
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
            await log.LogAsync(User, "Deleted a bill");
            return NoContent();
        }
    }
}
