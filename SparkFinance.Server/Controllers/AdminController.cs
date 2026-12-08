using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.Services;
namespace SparkFinance.Server.Controllers;
[Authorize(Roles="Admin"),ApiController,Route("api/admin")]
public class AdminController(AnalyticsService analytics):ControllerBase
{
 [HttpGet("dashboard")] public async Task<IActionResult> Dashboard()=>Ok(await analytics.DashboardAsync());
 [HttpGet("users")] public async Task<IActionResult> Users()=>Ok(await analytics.UsersAsync());
 [HttpGet("events")] public async Task<IActionResult> Events([FromQuery]int take=100)=>Ok(await analytics.EventsAsync(take));
 [HttpGet("analytics/pages")] public async Task<IActionResult> Pages()=>Ok(await analytics.PopularPagesAsync());
 [HttpGet("analytics/actions")] public async Task<IActionResult> Actions()=>Ok(await analytics.PopularActionsAsync());
}