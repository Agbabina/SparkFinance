using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;
namespace SparkFinance.Server.Controllers;
[ApiController,Route("api/[controller]")]
public class AnalyticsController(AnalyticsService service):ControllerBase
{
 [HttpPost("events")] public async Task<IActionResult> Track(TrackEventDto dto){try{Guid? uid=Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier),out var id)?id:null;await service.TrackAsync(dto,uid);return Accepted();}catch(ArgumentException e){return BadRequest(new{message=e.Message});}}
}