
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services
{
    public class SafeToSpendService(AppDbContext context)
    {
        public async Task<List<SafeToSpendResponseDto>> GetAllAsync(
            Guid userId,
            CancellationToken cancellationToken)
        {
            return await context.SafeToSpends
                .AsNoTracking()
                .Where(s => s.UserId == userId)
                .OrderByDescending(s => s.Date)
                .Select(s => new SafeToSpendResponseDto
                {
                    Id = s.Id,
                    Merchant = s.Merchant,
                    Amount = s.Amount,
                    Date = s.Date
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
                    Date = s.Date
                })
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<SafeToSpendResponseDto> CreateAsync(
            CreateSafeToSpendDto dto,
            Guid userId,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(dto.Merchant))
                throw new ArgumentException("Merchant is required.");

            if (dto.Amount <= 0)
                throw new ArgumentException("Amount must be greater than zero.");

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

            if (string.IsNullOrWhiteSpace(dto.Merchant))
                throw new ArgumentException("Merchant is required.");

            if (dto.Amount <= 0)
                throw new ArgumentException("Amount must be greater than zero.");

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
    }
}
