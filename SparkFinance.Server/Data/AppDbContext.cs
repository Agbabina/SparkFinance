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
    public DbSet<SavingsGoal> SavingsGoals => Set<SavingsGoal>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Transaction>(entity =>
        {
            entity.Property(t => t.Amount)
                  .HasPrecision(18, 2);
            entity.HasIndex(t => new { t.UserId, t.Date });

            entity.HasOne(t => t.Category)
                  .WithMany(c => c.Transactions)
                  .HasForeignKey(t => t.CategoryId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Category>()
            .HasIndex(c => new { c.UserId, c.Name, c.Type })
            .IsUnique();

        modelBuilder.Entity<Budget>(entity =>
        {
            entity.Property(b => b.Limit).HasPrecision(18, 2);
            entity.HasIndex(b => new { b.UserId, b.CategoryId }).IsUnique();
            entity.HasOne(b => b.Category)
                .WithMany()
                .HasForeignKey(b => b.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<SavingsGoal>(entity =>
        {
            entity.Property(g => g.TargetAmount).HasPrecision(18, 2);
            entity.Property(g => g.CurrentAmount).HasPrecision(18, 2);
            entity.HasIndex(g => new { g.UserId, g.CreatedAt });
        });
    }
}
