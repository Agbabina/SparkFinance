using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Data
{
    public class UserDbContext(DbContextOptions<UserDbContext> options) : DbContext(options)
    {
        public DbSet<User> Users { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Only the Users table belongs to this context for now.
            modelBuilder.Entity<User>().Ignore(u => u.Wallets);
            modelBuilder.Entity<User>().Ignore(u => u.Transactions);
            modelBuilder.Entity<User>().Property(u => u.Role).HasDefaultValue("User");
        }
    }
}
