using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Data;

/// <summary>Database context for user accounts only.</summary>
public class UserDbContext(DbContextOptions<UserDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            // Wallets and transactions are stored through other contexts, so don't map them here.
            entity.Ignore(u => u.Wallets);
            entity.Ignore(u => u.Transactions);

            entity.Property(u => u.Role).HasDefaultValue("User");

            // Let the database fill in the timestamps when none is supplied.
            entity.Property(u => u.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(u => u.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        });
    }
}
