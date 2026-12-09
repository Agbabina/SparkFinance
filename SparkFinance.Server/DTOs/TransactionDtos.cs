using SparkFinance.Server.Models;

// NOTE: These DTOs are intentionally left in the global namespace (unlike the other DTO files)
// so existing code and tests that reference them without a `using` keep compiling.
// Moving them into SparkFinance.Server.DTOs would be a good follow-up.

/// <summary>Payload for creating a transaction. The category's type must match <paramref name="Type"/>.</summary>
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

/// <summary>Payload for updating a transaction. The category's type must match <paramref name="Type"/>.</summary>
public record UpdateTransactionDto(
    string Title,
    decimal Amount,
    TransactionType Type,
    DateOnly Date,
    string? Description,
    Guid CategoryId);

/// <summary>Flattened transaction returned to the client (includes the category name).</summary>
public record TransactionResponseDto(
    Guid Id,
    string Title,
    decimal Amount,
    TransactionType Type,
    DateOnly Date,
    string? Description,
    Guid CategoryId,
    string CategoryName);
