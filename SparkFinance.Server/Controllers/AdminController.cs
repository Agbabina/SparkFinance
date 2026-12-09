using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

/// <summary>Admin-only endpoints that power the analytics dashboard. Requires the "Admin" role.</summary>
[Authorize(Roles = "Admin")]
[ApiController]
[Route("api/admin")]
public class AdminController(AnalyticsService analytics) : ControllerBase
{
    // GET: api/admin/dashboard - headline numbers (users, visitors, page views, clicks)
    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard() => Ok(await analytics.DashboardAsync());

    // GET: api/admin/users - every registered user, newest first
    [HttpGet("users")]
    public async Task<IActionResult> Users() => Ok(await analytics.UsersAsync());

    // GET: api/admin/events?take=100 - latest raw events (max 500)
    [HttpGet("events")]
    public async Task<IActionResult> Events([FromQuery] int take = 100) => Ok(await analytics.EventsAsync(take));

    // GET: api/admin/analytics/pages - most viewed pages
    [HttpGet("analytics/pages")]
    public async Task<IActionResult> Pages() => Ok(await analytics.PopularPagesAsync());

    // GET: api/admin/analytics/actions - most clicked buttons/links
    [HttpGet("analytics/actions")]
    public async Task<IActionResult> Actions() => Ok(await analytics.PopularActionsAsync());
}
