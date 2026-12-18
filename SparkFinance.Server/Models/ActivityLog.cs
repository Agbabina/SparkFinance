namespace SparkFinance.Server.Models;

public class ActivityLog
{
    public int Id { get; set; }
    public Guid UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public DateTime At { get; set; } = DateTime.UtcNow;
}
