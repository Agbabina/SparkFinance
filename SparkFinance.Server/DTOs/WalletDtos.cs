using SparkFinance.Server.Models;

namespace SparkFinance.Server.DTOs;

/// <summary>Payload for creating a wallet. <paramref name="Balance"/> is the opening balance.</summary>
public record CreateWalletDto(
    string Name,
    decimal Balance,
    string Currency,
    WalletType WalletType);

/// <summary>Payload for updating every editable field of a wallet.</summary>
public record UpdateWalletDto(
    string Name,
    decimal Balance,
    string Currency,
    WalletType WalletType);

/// <summary>Lighter update payload that only renames a wallet / changes its currency (balance and type untouched).</summary>
public record ChangeOnlyNameAndCurrencyWalletDto(
    string Name,
    string Currency);

/// <summary>What the API returns for a wallet.</summary>
public class WalletResponseDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public decimal Balance { get; set; }

    public WalletType WalletType { get; set; }

    public string Currency { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }
}
