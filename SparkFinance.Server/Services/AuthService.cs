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

namespace SparkFinance.Server.Services
{
    public class AuthService(UserDbContext context, IConfiguration configuration, ActivityLogger log) : IAuthService
    {
        public async Task<string?> LoginAsync(UserDto request)
        {
            var user = await context.Users.FirstOrDefaultAsync(u => u.UserName == request.UserName);

            if (user is null)
            {
                return null;
            }
            if (user.Email is null)
            {
                return "Email is necessary to create a user";
            }

           
            if (new PasswordHasher<User>().VerifyHashedPassword(user, user.PassWordHash, request.Password) == PasswordVerificationResult.Failed)
            {
                return null;
            }
            string token = CreateToken(user);
            await log.LogAsync(user.Id, user.UserName, "Login");
            return token;

        }

        public async Task<User?> RegisterAsync(UserDto request)
        {
            // Names differing only by capitals count as the same, so nobody can
            // register "agbabina" and pass the admin check.
            var name = request.UserName.Trim();
            if (await context.Users.AnyAsync(u => u.UserName.ToLower() == name.ToLower()))
            {
                return null;
               
            }
            var user = new User();

            var hashedPassword = new PasswordHasher<User>()
               .HashPassword(user, request.Password);
            user.UserName = name;
            user.Email = request.Email ?? string.Empty;
            user.PassWordHash = hashedPassword;
            context.Users.Add(user);
            await context.SaveChangesAsync();
            await log.LogAsync(user.Id, user.UserName, "Signed up");
            return user;
        }
        private string CreateToken(User user)
        {
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.Name, user.UserName),
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString())
            };
            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(configuration.GetValue<string>("AppSettings:Token")!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha512);
            var tokenDescriptor = new JwtSecurityToken(
                issuer: configuration.GetValue<string>("AppSettings:Issuer"),
                audience: configuration.GetValue<string>("AppSettings:Audience"),
                claims: claims,
                expires: DateTime.UtcNow.AddDays(1),
                signingCredentials: creds
                );
            return new JwtSecurityTokenHandler().WriteToken(tokenDescriptor);
        }
    }
}
