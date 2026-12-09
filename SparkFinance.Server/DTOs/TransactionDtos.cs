using SparkFinance.Server.Models;

public record CreateTransactionDto(
    string Title,
    decimal Amount,
    TransactionType Type,
    DateOnly Date,
    string? Description,
    Guid CategoryId)
{
    private DateOnly dateOnly;
    private Guid id;
    
    

}

public record UpdateTransactionDto(
    string Title,
    decimal Amount,
    TransactionType Type,
    DateOnly Date,
    string? Description,
    Guid CategoryId);

public record TransactionResponseDto(
    Guid Id,
    string Title,
    decimal Amount,
    TransactionType Type,
    DateOnly Date,
    string? Description,
    Guid CategoryId,
    string CategoryName);