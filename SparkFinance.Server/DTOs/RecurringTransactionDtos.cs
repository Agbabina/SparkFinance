using SparkFinance.Server.Models;

namespace SparkFinance.Server.DTOs;

/// <summary>Payload for creating a recurring transaction. It starts active, and its first run is on <paramref name="StartDate"/>.</summary>
public record CreateRecurringTransactionDto(
    string Title,
    decimal Amount,
    string? Description,
    TransactionType Type,
    RecurrenceFrequency Frequency,
    DateTime StartDate,
    DateTime? EndDate,
    Guid CategoryId,
    int WalletId);

/// <summary>Payload for updating a recurring transaction. Also lets the user pause/resume it via <paramref name="IsActive"/>.</summary>
public record UpdateRecurringTransactionDto(
    string Title,
    decimal Amount,
    string? Description,
    TransactionType Type,
    RecurrenceFrequency Frequency,
    DateTime StartDate,
    DateTime? EndDate,
    bool IsActive,
    Guid CategoryId,
    int WalletId);

/// <summary>What the API returns for a recurring transaction.</summary>
public record RecurringTransactionResponseDto(
    int Id,
    string Title,
    decimal Amount,
    string? Description,
    TransactionType Type,
    RecurrenceFrequency Frequency,
    DateTime StartDate,
    DateTime NextOccurrence,
    DateTime? EndDate,
    bool IsActive,
    Guid CategoryId,
    int WalletId,
    DateTime CreatedAt);
