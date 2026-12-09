using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;

namespace SparkFinance.Server.Services;

/// <summary>Create, read and update wallets. Every query is limited to the given user.</summary>
public class WalletService(WalletDbContext walletDb)
{
    private static WalletResponseDto MapToDto(Wallet wallet) => new()
    {
        Id = wallet.Id,
        Name = wallet.Name,
        Balance = wallet.Balance,
        Currency = wallet.Currency,
        WalletType = wallet.WalletType,
        CreatedAt = wallet.CreatedAt
    };

    /// <summary>All of the user's wallets, newest first.</summary>
    public async Task<List<WalletResponseDto>> GetAllAsync(Guid userId)
    {
        var wallets = await walletDb.Wallets
            .AsNoTracking()
            .Where(w => w.UserId == userId)
            .OrderByDescending(w => w.CreatedAt)
            .ToListAsync();

        return wallets.Select(MapToDto).ToList();
    }

    /// <summary>Creates a wallet. Throws <see cref="ArgumentException"/> if the input is invalid.</summary>
    public async Task<WalletResponseDto> CreateAsync(CreateWalletDto createWalletDto, Guid userId)
    {
        if (createWalletDto == null)
            throw new ArgumentException("Invalid credentials or null Wallet");

        if (string.IsNullOrWhiteSpace(createWalletDto.Name))
            throw new ArgumentException("Please check your Name It is wrong, Maybe a spelling error");

        var wallet = new Wallet
        {
            Name = createWalletDto.Name,
            Balance = createWalletDto.Balance, // The opening balance.
            Currency = createWalletDto.Currency,
            WalletType = createWalletDto.WalletType,
            UserId = userId,
            CreatedAt = DateTime.UtcNow
        };

        walletDb.Wallets.Add(wallet);
        await walletDb.SaveChangesAsync();
        return MapToDto(wallet);
    }

    /// <summary>Returns one wallet, or null if it doesn't exist or belongs to another user.</summary>
    public async Task<WalletResponseDto?> GetByIdAsync(int id, Guid userId)
    {
        var wallet = await walletDb.Wallets
            .AsNoTracking()
            .FirstOrDefaultAsync(w => w.Id == id && w.UserId == userId);

        return wallet is null ? null : MapToDto(wallet);
    }

    /// <summary>
    /// Updates a wallet. Returns null if it isn't found.
    /// Throws <see cref="ArgumentException"/> if the name is blank.
    /// </summary>
    public async Task<WalletResponseDto?> UpdateAsync(int id, UpdateWalletDto updateWalletDto, Guid userId)
    {
        var wallet = await walletDb.Wallets.FirstOrDefaultAsync(w => w.Id == id && w.UserId == userId);
        if (wallet is null)
            return null;

        if (string.IsNullOrWhiteSpace(updateWalletDto.Name))
            throw new ArgumentException("Wallet name is required");

        wallet.Name = updateWalletDto.Name;
        wallet.Balance = updateWalletDto.Balance;
        wallet.Currency = updateWalletDto.Currency;
        wallet.WalletType = updateWalletDto.WalletType;

        await walletDb.SaveChangesAsync();
        return MapToDto(wallet);
    }
}
