using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Data;
public class UserDbContext(DbContextOptions<UserDbContext> options) : DbContext(options)
{
 public DbSet<User> Users => Set<User>();
 protected override void OnModelCreating(ModelBuilder modelBuilder) { base.OnModelCreating(modelBuilder); modelBuilder.Entity<User>().Ignore(u=>u.Wallets); modelBuilder.Entity<User>().Ignore(u=>u.Transactions); modelBuilder.Entity<User>().HasIndex(u=>u.Email).IsUnique(); }
}