using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services
{
    public class WalletService(WalletDbContext context)
    {
        private static WalletResponseDto MapToDto(Wallet Wallet)
        {
            return new WalletResponseDto
            {
               Id = Wallet.Id,
                Name = Wallet.Name,
                Balance = Wallet.Balance,
                Currency = Wallet.Currency,
                WalletType = Wallet.WalletType,
                CreatedAt = Wallet.CreatedAt
            };
        }
        public async Task<List<WalletResponseDto>> GetAllAsync(int userId)
        {
            var wallets= await context.Wallets
                .Include(t => t.WalletType)
                .AsNoTracking()
                .OrderByDescending(t => t.CreatedAt)
                .Where(t=> t.UserId == userId)
                .ToListAsync();
            return wallets.Select(MapToDto).ToList();
     

        }
        public async Task<WalletResponseDto> CreateAsync(CreateWalletDto createWalletDto, int userId)
        {
            if (createWalletDto == null) {
                throw new ArgumentException("Invalid credentials or null Wallet");
            }
            if (string.IsNullOrWhiteSpace(createWalletDto.Name))
            {
                throw new ArgumentException("Please check your Name It is wrong, Maybe a spelling error");
            }
            var wallet = new Wallet
            {
                Name = createWalletDto.Name,
                Balance = createWalletDto.Balance,
                Currency = createWalletDto.Currency,
                WalletType = createWalletDto.WalletType
            };

            
            context.Wallets.Add(wallet);
            await context.SaveChangesAsync();
            return MapToDto(wallet);
        }

        public async Task<WalletResponseDto?> GetByIdAsync(int id, int userId)
        {
            var wallet = await context.Wallets
                .AsNoTracking()
                .FirstOrDefaultAsync(b => b.Id==id && b.UserId == userId);
            if (wallet == null)
            {
                throw new ArgumentException("I do not know what you are trying to find, there is nothing here");

            }
            return MapToDto(wallet);
                
        }

        public async Task<WalletResponseDto?> UpdateAsync(int id, UpdateWalletDto updateWalletDto, int userId)
        {
            var wallet = await w
        } 
        

            
    }
}
