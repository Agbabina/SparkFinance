using SparkFinance.Server.Models;

namespace SparkFinance.Server.DTOs
{
    public record CreateCategoryDto(string Name, TransactionType Type);
}
