using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Data;

/// <summary>
/// Main database context: transactions, categories, savings goals, recurring transactions
/// and analytics events. (Users and wallets have their own contexts.)
/// </summary>
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<SavingsGoal> SavingsGoals => Set<SavingsGoal>();
    public DbSet<RecurringTransaction> RecurringTransactions => Set<RecurringTransaction>();
    public DbSet<AnalyticsEvent> AnalyticsEvents => Set<AnalyticsEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Transaction>(entity =>
        {
            // Money columns: up to 18 digits in total, 2 after the decimal point.
            entity.Property(t => t.Amount).HasPrecision(18, 2);

            // Rows created before UserId existed get an empty Guid.
            entity.Property(t => t.UserId).HasDefaultValue(Guid.Empty);

            // Nearly every query filters by user, so index it.
            entity.HasIndex(t => t.UserId);

            // Restrict: a category cannot be deleted while transactions still use it.
            entity.HasOne(t => t.Category)
                  .WithMany(c => c.Transactions)
                  .HasForeignKey(t => t.CategoryId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<SavingsGoal>(entity =>
        {
            entity.Property(g => g.TargetAmount).HasPrecision(18, 2);
            entity.Property(g => g.CurrentAmount).HasPrecision(18, 2);
            entity.HasIndex(g => g.UserId);
        });

        modelBuilder.Entity<RecurringTransaction>(entity =>
        {
            entity.Property(r => r.Amount).HasPrecision(18, 2);

            // The background processor looks up "which schedules are due" per user.
            entity.HasIndex(r => new { r.UserId, r.NextOccurrence });
        });

        // The admin dashboard filters events by date (e.g. "visitors today").
        modelBuilder.Entity<AnalyticsEvent>().HasIndex(e => e.CreatedAt);
    }
}
