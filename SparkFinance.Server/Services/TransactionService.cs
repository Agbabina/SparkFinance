
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services
{
    public class TransactionService(AppDbContext _db)
    {
        // GET ALL
        public async Task<List<Transaction>> GetAllAsync(
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            return await _db.Transactions
                .AsNoTracking()
                .Include(t => t.Category)
                .Where(t => t.UserId == userId)
                .OrderByDescending(t => t.Date)
                .ToListAsync(cancellationToken);
        }

        // GET BY ID
        public async Task<Transaction?> GetByIdAsync(
            Guid id,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            return await _db.Transactions
                .AsNoTracking()
                .Include(t => t.Category)
                .FirstOrDefaultAsync(
                    t => t.Id == id && t.UserId == userId, cancellationToken);
        }

        // CREATE
        public async Task<Transaction> CreateAsync(
            CreateTransactionDto dto,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            ValidateTransaction(dto.Title, dto.Amount);

            var category = await _db.Categories
                .FirstOrDefaultAsync(
                    c => c.Id == dto.CategoryId,
                    cancellationToken);

            if (category is null)
                throw new ArgumentException(
                    "Category does not exist.");

            if (category.Type != dto.Type)
                throw new ArgumentException(
                    "Category type does not match transaction type.");

            var transaction = new Transaction
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Title = dto.Title.Trim(),
                Amount = dto.Amount,
                Type = dto.Type,
                Date = dto.Date,
                Description = dto.Description,
                CategoryId = dto.CategoryId,
                Category = category
            };

            _db.Transactions.Add(transaction);

            await _db.SaveChangesAsync(cancellationToken);

            return transaction;
        }

        // UPDATE
        public async Task<Transaction?> UpdateAsync(
            Guid id,
            UpdateTransactionDto dto,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var transaction = await _db.Transactions
                .FirstOrDefaultAsync(
                    t => t.Id == id && t.UserId == userId, cancellationToken);

            if (transaction is null)
                return null;

            ValidateTransaction(dto.Title, dto.Amount);

            var category = await _db.Categories
                .FirstOrDefaultAsync(
                    c => c.Id == dto.CategoryId,
                    cancellationToken);

            if (category is null)
                throw new ArgumentException(
                    "Category does not exist.");

            if (category.Type != dto.Type)
                throw new ArgumentException(
                    "Category type does not match transaction type.");

            transaction.Title = dto.Title.Trim();
            transaction.Amount = dto.Amount;
            transaction.Type = dto.Type;
            transaction.Date = dto.Date;
            transaction.Description = dto.Description;
            transaction.CategoryId = dto.CategoryId;

            await _db.SaveChangesAsync(cancellationToken);

            return transaction;
        }

        // PATCH DESCRIPTION
        public async Task<Transaction?> PatchDescriptionAsync(
            Guid id,
            UpdateTransactionDto dto,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var transaction = await _db.Transactions
                .FirstOrDefaultAsync(
                    t => t.Id == id && t.UserId == userId, cancellationToken);

            if (transaction is null)
                return null;

            transaction.Description = dto.Description;

            await _db.SaveChangesAsync(cancellationToken);

            return transaction;
        }

        // DELETE
        public async Task<bool> DeleteAsync(
            Guid id,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var transaction = await _db.Transactions
                .FirstOrDefaultAsync(
                    t => t.Id == id && t.UserId == userId, cancellationToken);

            if (transaction is null)
                return false;

            _db.Transactions.Remove(transaction);

            await _db.SaveChangesAsync(cancellationToken);

            return true;
        }

        // VALIDATION
        private static void ValidateTransaction(
            string title,
            decimal amount)
        {
            if (amount <= 0)
                throw new ArgumentException(
                    "Amount must be greater than zero.");

            if (string.IsNullOrWhiteSpace(title))
                throw new ArgumentException(
                    "Title must exist.");
        }
    }
}
