namespace SparkFinance.Server.DTOs;

/// <summary>Credentials sent to the register and login endpoints.</summary>
public class UserDto
{
    public string UserName { get; set; } = string.Empty;

    public string Password { get; set; } = string.Empty;

    /// <summary>Only required when registering; ignored on login.</summary>
    public string? Email { get; set; }
}
