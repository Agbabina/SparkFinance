using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Data;
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
 public DbSet<Transaction> Transactions => Set<Transaction>(); public DbSet<Category> Categories => Set<Category>(); public DbSet<SavingsGoal> SavingsGoals => Set<SavingsGoal>(); public DbSet<RecurringTransaction> RecurringTransactions => Set<RecurringTransaction>(); public DbSet<AnalyticsEvent> AnalyticsEvents => Set<AnalyticsEvent>();
 protected override void OnModelCreating(ModelBuilder modelBuilder) { base.OnModelCreating(modelBuilder); modelBuilder.Entity<Transaction>(e=>{e.Property(x=>x.Amount).HasPrecision(18,2);e.Property(x=>x.UserId).HasDefaultValue(Guid.Empty);e.HasIndex(x=>x.UserId);e.HasOne(x=>x.Category).WithMany(c=>c.Transactions).HasForeignKey(x=>x.CategoryId).OnDelete(DeleteBehavior.Restrict);}); modelBuilder.Entity<SavingsGoal>(e=>{e.Property(x=>x.TargetAmount).HasPrecision(18,2);e.Property(x=>x.CurrentAmount).HasPrecision(18,2);e.HasIndex(x=>x.UserId);}); modelBuilder.Entity<RecurringTransaction>(e=>{e.Property(x=>x.Amount).HasPrecision(18,2);e.HasIndex(x=>new{x.UserId,x.NextOccurrence});}); modelBuilder.Entity<AnalyticsEvent>().HasIndex(x=>x.CreatedAt); }
}