using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Interface
{
    public interface IAuthService
    {
        Task<User?> RegisterAsync(UserDto request);
        Task<string?> LoginAsync(UserDto request);
    }
}
