
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services
{
    public class SafeToSpendService(AppDbContext context, WalletDbContext wallets)
    {
        public async Task<List<SafeToSpendResponseDto>> GetAllAsync(
            Guid userId,
            CancellationToken cancellationToken)
        {
            return await context.SafeToSpends
                .AsNoTracking()
                .Where(s => s.UserId == userId)
                .OrderBy(s => s.IsPaid)
                .ThenBy(s => s.Date)
                .Select(s => new SafeToSpendResponseDto
                {
                    Id = s.Id,
                    Merchant = s.Merchant,
                    Amount = s.Amount,
                    Date = s.Date,
                    IsPaid = s.IsPaid
                })
                .ToListAsync(cancellationToken);
        }

        public async Task<SafeToSpendResponseDto?> GetByIdAsync(
            Guid id,
            Guid userId,
            CancellationToken cancellationToken)
        {
            return await context.SafeToSpends
                .AsNoTracking()
                .Where(s => s.Id == id && s.UserId == userId)
                .Select(s => new SafeToSpendResponseDto
                {
                    Id = s.Id,
                    Merchant = s.Merchant,
                    Amount = s.Amount,
                    Date = s.Date,
                    IsPaid = s.IsPaid
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<SafeToSpendResponseDto> CreateAsync(
            CreateSafeToSpendDto dto,
            Guid userId,
            CancellationToken cancellationToken)
        {
            Validate(dto.Merchant, dto.Amount, dto.Date);

            var safeToSpend = new SafeToSpend
            {
                Merchant = dto.Merchant.Trim(),
                Amount = dto.Amount,
                Date = dto.Date,
                UserId = userId
            };

            context.SafeToSpends.Add(safeToSpend);
            await context.SaveChangesAsync(cancellationToken);

            return new SafeToSpendResponseDto
            {
                Id = safeToSpend.Id,
                Merchant = safeToSpend.Merchant,
                Amount = safeToSpend.Amount,
                Date = safeToSpend.Date
            };
        }

        public async Task<bool> UpdateAsync(
            Guid id,
            UpdateSafeToSpendDto dto,
            Guid userId,
            CancellationToken cancellationToken)
        {
            var safeToSpend = await context.SafeToSpends
                .FirstOrDefaultAsync(
                    s => s.Id == id && s.UserId == userId,
                    cancellationToken);

            if (safeToSpend is null)
                return false;

            if (safeToSpend.IsPaid)
                throw new ArgumentException("A paid bill can't be changed.");

            Validate(dto.Merchant, dto.Amount, dto.Date);

            safeToSpend.Merchant = dto.Merchant.Trim();
            safeToSpend.Amount = dto.Amount;
            safeToSpend.Date = dto.Date;

            await context.SaveChangesAsync(cancellationToken);

            return true;
        }

        public async Task<bool> DeleteAsync(
            Guid id,
            Guid userId,
            CancellationToken cancellationToken)
        {
            var safeToSpend = await context.SafeToSpends
                .FirstOrDefaultAsync(
                    s => s.Id == id && s.UserId == userId,
                    cancellationToken);

            if (safeToSpend is null)
                return false;

            context.SafeToSpends.Remove(safeToSpend);
            await context.SaveChangesAsync(cancellationToken);

            return true;
        }

        public const int WindowDays = 30;

        public async Task<SafeToSpendSummaryDto> GetSummaryAsync(
            Guid userId,
            DateOnly today,
            CancellationToken cancellationToken)
        {
            // Same sums as the dashboard: transactions have no currency of their own,
            // so the newest wallet's currency is used (NGN if there are no wallets).
            var myWallets = await wallets.Wallets
                .AsNoTracking()
                .Where(w => w.UserId == userId)
                .OrderByDescending(w => w.CreatedAt)
                .ToListAsync(cancellationToken);
            var currency = myWallets.FirstOrDefault()?.Currency ?? "NGN";
            var opening = myWallets.Where(w => w.Currency == currency).Sum(w => w.Balance);

            var mine = context.Transactions.Where(t => t.UserId == userId);
            var income = await mine.Where(t => t.Type == TransactionType.Income)
                .SumAsync(t => t.Amount, cancellationToken);
            var expense = await mine.Where(t => t.Type == TransactionType.Expense)
                .SumAsync(t => t.Amount, cancellationToken);

            // Unpaid bills due in the window. Overdue ones still count.
            var until = today.AddDays(WindowDays);
            var billsDue = await context.SafeToSpends
                .Where(b => b.UserId == userId && !b.IsPaid && b.Date <= until)
                .SumAsync(b => b.Amount, cancellationToken);

            var setAside = await context.SavingsGoals
                .Where(g => g.UserId == userId)
                .SumAsync(g => g.CurrentAmount, cancellationToken);

            var balance = opening + income - expense;
            var safe = balance - billsDue - setAside;
            var perDay = safe > 0 ? Math.Floor(safe / WindowDays * 100) / 100 : 0;

            return new SafeToSpendSummaryDto(currency, balance, billsDue, setAside, safe, perDay, until);
        }

        // Marks a bill paid and records the expense together, so the money is counted once.
        public async Task<bool> PayAsync(
            Guid id,
            Guid userId,
            DateOnly today,
            CancellationToken cancellationToken)
        {
            await using var work = await context.Database.BeginTransactionAsync(cancellationToken);

            // only one request can flip IsPaid, so a double tap can't charge twice
            var changed = await context.SafeToSpends
                .Where(b => b.Id == id && b.UserId == userId && !b.IsPaid)
                .ExecuteUpdateAsync(u => u.SetProperty(b => b.IsPaid, true), cancellationToken);
            if (changed == 0)
                return false;

            var bill = await context.SafeToSpends
                .AsNoTracking()
                .FirstAsync(b => b.Id == id, cancellationToken);

            var category = await context.Categories.FirstOrDefaultAsync(
                c => c.Name == "Bills" && c.Type == TransactionType.Expense, cancellationToken)
                ?? new Category { Name = "Bills", Type = TransactionType.Expense };

            context.Transactions.Add(new Transaction
            {
                UserId = userId,
                Title = bill.Merchant,
                Amount = bill.Amount,
                Type = TransactionType.Expense,
                Date = today,
                Category = category
            });

            await context.SaveChangesAsync(cancellationToken);
            await work.CommitAsync(cancellationToken);
            return true;
        }

        private static void Validate(string merchant, decimal amount, DateOnly date)
        {
            if (string.IsNullOrWhiteSpace(merchant) || merchant.Trim().Length > 100)
                throw new ArgumentException("Enter a name of up to 100 characters.");

            if (amount <= 0 || amount > 1_000_000_000_000m)
                throw new ArgumentException("Amount must be between 0 and 1 trillion.");

            if (date == default)
                throw new ArgumentException("A due date is required.");
        }
    }
}
