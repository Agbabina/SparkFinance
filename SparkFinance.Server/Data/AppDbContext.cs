using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options) { }

    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Budget> Budgets => Set<Budget>();
    public DbSet<SafeToSpend> SafeToSpends => Set<SafeToSpend>();
    public DbSet<SavingsGoal> SavingsGoals => Set<SavingsGoal>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<SafeToSpend>(entity =>
        {
            entity.HasIndex(b => b.UserId);
            entity.Property(b => b.Merchant).HasMaxLength(100);
            entity.Property(b => b.Amount).HasPrecision(18, 2);
        });

        modelBuilder.Entity<SavingsGoal>(entity =>
        {
            entity.HasIndex(g => g.UserId);
            entity.Property(g => g.Name).HasMaxLength(100);
            entity.Property(g => g.Description).HasMaxLength(500);
            entity.Property(g => g.CurrentAmount).HasPrecision(18, 2);
            entity.Property(g => g.TargetAmount).HasPrecision(18, 2);
        });

        modelBuilder.Entity<Budget>(entity =>
        {
            entity.Property(b => b.Limit).HasPrecision(18, 2);
            entity.HasIndex(b => new { b.UserId, b.CategoryId }).IsUnique();
        });

        modelBuilder.Entity<Transaction>(entity =>
        {
            entity.HasIndex(t => t.UserId);

            entity.Property(t => t.Amount)
                  .HasPrecision(18, 2);

            entity.HasOne(t => t.Category)
                  .WithMany(c => c.Transactions)
                  .HasForeignKey(t => t.CategoryId)
                  .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
