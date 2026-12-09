using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Data;

/// <summary>Database context for wallets only.</summary>
public class WalletDbContext(DbContextOptions<WalletDbContext> options) : DbContext(options)
{
    public DbSet<Wallet> Wallets => Set<Wallet>();
}
