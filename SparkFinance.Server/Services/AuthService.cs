using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Interface;
using SparkFinance.Server.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace SparkFinance.Server.Services;

/// <summary>Handles account creation, password checking and JWT creation.</summary>
public class AuthService(UserDbContext userDb, IConfiguration configuration) : IAuthService
{
    // The hasher keeps no per-user state, so one instance can be reused.
    private readonly PasswordHasher<User> _passwordHasher = new();

    /// <inheritdoc />
    public async Task<string?> LoginAsync(UserDto request)
    {
        var user = await userDb.Users.FirstOrDefaultAsync(u => u.UserName == request.UserName);
        if (user is null)
            return null;

        var passwordCheck = _passwordHasher.VerifyHashedPassword(user, user.PassWordHash, request.Password);
        if (passwordCheck == PasswordVerificationResult.Failed)
            return null;

        return CreateToken(user);
    }

    /// <inheritdoc />
    public async Task<User?> RegisterAsync(UserDto request)
    {
        // All three fields are required.
        if (string.IsNullOrWhiteSpace(request.UserName)
            || string.IsNullOrWhiteSpace(request.Password)
            || string.IsNullOrWhiteSpace(request.Email))
        {
            return null;
        }

        // Usernames and emails must both be unique.
        var alreadyExists = await userDb.Users.AnyAsync(u => u.UserName == request.UserName || u.Email == request.Email);
        if (alreadyExists)
            return null;

        var user = new User
        {
            UserName = request.UserName.Trim(),
            Email = request.Email.Trim(),
            Role = "User" // New accounts are never admins; see "Admin:UserName" in Program.cs.
        };

        // Only the hash is stored, never the plain-text password.
        user.PassWordHash = _passwordHasher.HashPassword(user, request.Password);

        userDb.Users.Add(user);
        await userDb.SaveChangesAsync();
        return user;
    }

    /// <summary>Builds a signed JWT (valid for 1 day) that carries the user's name, ID and role.</summary>
    private string CreateToken(User user)
    {
        var claims = new[]
        {
            new Claim(ClaimTypes.Name, user.UserName),
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()), // Controllers read the user ID from this claim.
            new Claim(ClaimTypes.Role, user.Role)                     // Used by [Authorize(Roles = "Admin")].
        };

        var signingSecret = configuration["AppSettings:Token"]
                            ?? throw new InvalidOperationException("JWT signing key is missing.");
        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingSecret));
        var signingCredentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha512);

        var token = new JwtSecurityToken(
            issuer: configuration["AppSettings:Issuer"],
            audience: configuration["AppSettings:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddDays(1),
            signingCredentials: signingCredentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
