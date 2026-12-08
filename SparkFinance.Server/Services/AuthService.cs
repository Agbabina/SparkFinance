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
public class AuthService(UserDbContext context,IConfiguration configuration):IAuthService
{
 public async Task<string?> LoginAsync(UserDto request){var user=await context.Users.FirstOrDefaultAsync(u=>u.UserName==request.UserName);if(user is null)return null;if(new PasswordHasher<User>().VerifyHashedPassword(user,user.PassWordHash,request.Password)==PasswordVerificationResult.Failed)return null;return CreateToken(user);}
 public async Task<User?> RegisterAsync(UserDto request){if(string.IsNullOrWhiteSpace(request.UserName)||string.IsNullOrWhiteSpace(request.Password)||string.IsNullOrWhiteSpace(request.Email))return null;if(await context.Users.AnyAsync(u=>u.UserName==request.UserName||u.Email==request.Email))return null;var user=new User{UserName=request.UserName.Trim(),Email=request.Email.Trim(),Role="User"};user.PassWordHash=new PasswordHasher<User>().HashPassword(user,request.Password);context.Users.Add(user);await context.SaveChangesAsync();return user;}
 private string CreateToken(User user){var claims=new[]{new Claim(ClaimTypes.Name,user.UserName),new Claim(ClaimTypes.NameIdentifier,user.Id.ToString()),new Claim(ClaimTypes.Role,user.Role)};var secret=configuration["AppSettings:Token"]??throw new InvalidOperationException("JWT signing key is missing.");var key=new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));var creds=new SigningCredentials(key,SecurityAlgorithms.HmacSha512);var token=new JwtSecurityToken(configuration["AppSettings:Issuer"],configuration["AppSettings:Audience"],claims,expires:DateTime.UtcNow.AddDays(1),signingCredentials:creds);return new JwtSecurityTokenHandler().WriteToken(token);}
}