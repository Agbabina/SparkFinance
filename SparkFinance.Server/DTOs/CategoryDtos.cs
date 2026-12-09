using SparkFinance.Server.Models;

namespace SparkFinance.Server.DTOs;

/// <summary>Payload for creating a new category.</summary>
public record CreateCategoryDto(string Name, TransactionType Type);
