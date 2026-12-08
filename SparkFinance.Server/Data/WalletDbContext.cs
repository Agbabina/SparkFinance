using SparkFinance.Server.Models;
using Microsoft.EntityFrameworkCore;

namespace SparkFinance.Server.Data
{
    public class WalletDbContext(DbContextOptions<WalletDbContext> options) : DbContext(options)
    {
        public DbSet<Wallet> Wallets => Set<Wallet>();
    }
}
