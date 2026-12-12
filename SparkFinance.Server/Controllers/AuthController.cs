using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Interface;
using SparkFinance.Server.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace SparkFinance.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController(IAuthService authService) : ControllerBase
    {
        public static User user = new();
        [HttpPost("register")]
        public async Task<ActionResult<User>> Register(UserDto request)
        {
            if (string.IsNullOrWhiteSpace(request.UserName)) return BadRequest("Username is required");
            if (string.IsNullOrWhiteSpace(request.Email)) return BadRequest("Email is required");
            if (request.Password.Length < 6) return BadRequest("Use a password of at least 6 characters");
            var user = await authService.RegisterAsync(request);
            if (user is null) return BadRequest("Username already exists");
            return Ok(user);
        }

        [HttpPost("login")]
        public async Task<ActionResult<string>> Login(UserDto request)
        {
            var token = await authService.LoginAsync(request);
            if (token is null)
                return BadRequest("Invalid Username or password");
            return Ok(token);
        }
        [Authorize]
        [HttpGet]
        public IActionResult AuthenticatedOnlyEndpoint()
        {
            return Ok("You are authenticated");
        }
        

    }
}
