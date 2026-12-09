using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Interface;

/// <summary>Registers users and logs them in.</summary>
public interface IAuthService
{
    /// <summary>
    /// Creates a new account. Returns null if a field is missing or the
    /// username/email is already taken.
    /// </summary>
    Task<User?> RegisterAsync(UserDto request);

    /// <summary>
    /// Checks the username and password. Returns a JWT on success, or null when the
    /// credentials are wrong (the same result for "unknown user" and "wrong password",
    /// so callers can't tell which usernames exist).
    /// </summary>
    Task<string?> LoginAsync(UserDto request);
}
