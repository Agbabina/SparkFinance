using SparkFinance.Server.Models;
namespace SparkFinance.Server.DTOs
{
    public record CreateWalletDto(
        string Name,
        decimal Balance,
        string Currency,
        WalletType WalletType
        ) { }
    public record UpdateWalletDto(
         string Name,
        decimal Balance,
        string Currency,
        WalletType WalletType

        ) { }
    public record ChangeOnlyNameAndCurrencyWalletDto(
        string Name,
        string currency
        )
    { }
    public class WalletResponseDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public decimal Balance { get; set; }
        public WalletType WalletType { get; set; }
        public string Currency { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
     }
   
}
