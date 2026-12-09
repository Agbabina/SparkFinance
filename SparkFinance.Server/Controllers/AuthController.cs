using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Interface;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Controllers;

/// <summary>Registration and login.</summary>
[Route("api/[controller]")]
[ApiController]
public class AuthController(IAuthService authService) : ControllerBase
{
    // POST: api/auth/register
    [HttpPost("register")]
    public async Task<ActionResult<User>> Register(UserDto request)
    {
        if (string.IsNullOrWhiteSpace(request.Email))
            return BadRequest("Email is required");

        var user = await authService.RegisterAsync(request);

        // The service returns null for any failure (missing field, or username/email already taken).
        if (user is null)
            return BadRequest("Username already exists");

        // Safe to return: the password hash is marked [JsonIgnore] on the User model.
        return Ok(user);
    }

    // POST: api/auth/login - returns the JWT as a plain string
    [HttpPost("login")]
    public async Task<ActionResult<string>> Login(UserDto request)
    {
        var token = await authService.LoginAsync(request);

        if (token is null)
            return BadRequest("Invalid Username or password");

        return Ok(token);
    }

    // GET: api/auth - simple check the frontend can call to see if its token is still valid
    [Authorize]
    [HttpGet]
    public IActionResult AuthenticatedOnlyEndpoint()
    {
        return Ok("You are authenticated");
    }
}
