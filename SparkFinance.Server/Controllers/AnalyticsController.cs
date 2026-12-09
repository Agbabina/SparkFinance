using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

/// <summary>Receives usage events from the frontend. Open to anonymous visitors (no [Authorize]).</summary>
[ApiController]
[Route("api/[controller]")]
public class AnalyticsController(AnalyticsService service) : ControllerBase
{
    // POST: api/analytics/events
    [HttpPost("events")]
    public async Task<IActionResult> Track(TrackEventDto dto)
    {
        try
        {
            // If the caller sent a valid token, link the event to that user; otherwise it stays anonymous.
            Guid? userId = Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var parsedId)
                ? parsedId
                : null;

            await service.TrackAsync(dto, userId);

            // 202: accepted, nothing to send back.
            return Accepted();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
