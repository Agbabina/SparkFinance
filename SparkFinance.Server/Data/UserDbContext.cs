using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Data
{
    public class UserDbContext(DbContextOptions<UserDbContext> options) : DbContext(options)
    {
        public DbSet<User> Users { get; set; }
        public DbSet<ActivityLog> Activity => Set<ActivityLog>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Only the Users table belongs to this context for now.
            modelBuilder.Entity<User>().Ignore(u => u.Wallets);
            modelBuilder.Entity<User>().Ignore(u => u.Transactions);
        }
    }
}
