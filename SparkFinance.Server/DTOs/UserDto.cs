namespace SparkFinance.Server.DTOs
{
    public class UserDto
    {
        public string UserName { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string? Email { get; set; } // only needed to register

    }
}
