using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Data
{
    public class UserDbContext(DbContextOptions<UserDbContext> options) : DbContext(options)
    {
        public DbSet<User> Users { get; set; }

    }
}
