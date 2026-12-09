using Microsoft.AspNetCore.Components;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.Models;
using SparkFinance.Server.Services;
using Xunit;

namespace SparkFinance.Tests;

public class TransactionServiceTests : IDisposable
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");
    private readonly AppDbContext _context;   // use your DbContext name
    private readonly TransactionService _service;
    private async Task<Category> AddCategoryAsync(TransactionType type = TransactionType.Income)
    {
        var category = new Category { Id = Guid.NewGuid(), Name = "Sales", Type = type };
        _context.Add(category);
        await _context.SaveChangesAsync();
        return category;
    }

    private async Task<Transaction> AddTransactionAsync(Guid userId, DateOnly? date = null)
    {
        var category = await AddCategoryAsync();
        var transaction = new Transaction
        {
            Title = "Pillows",
            Amount = 100m,
            Type = TransactionType.Income,
            Date = date ?? new DateOnly(2025, 6, 23),
            CategoryId = category.Id,
            UserId = userId
        };
        _context.Add(transaction);
        await _context.SaveChangesAsync();
        return transaction;
    }
    public TransactionServiceTests()
    {
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new AppDbContext(options);
        _context.Database.EnsureCreated();

        _service = new TransactionService(_context);
    }

    [Fact]
    public async Task GetAllAsync_TransactionExists_ReturnsTransaction()
    {
        // Arrange
        var userId = Guid.NewGuid();

        var category = new Category
        {
            Id = Guid.NewGuid(),
            Name = "Sales",                    // match your Category properties
            Type = TransactionType.Income
        };

        var transaction = new Transaction
        {
            Title = "50 Pillows",
            Amount = 3450m,
            Type = TransactionType.Income,
            Date = new DateOnly(2025, 6, 23),
            CategoryId = category.Id,
            UserId = userId
        };

        _context.AddRange(category, transaction);
        await _context.SaveChangesAsync();

        // Act
        var result = await _service.GetAllAsync(userId);

        // Assert
        var saved = Assert.Single(result);
        Assert.Equal("50 Pillows", saved.Title);
        Assert.Equal(3450m, saved.Amount);
    }
    [Fact]
    public async Task GetAllAsync_ReturnsOnlyUsersTransactions_NewestFirst()
    {
        var userId = Guid.NewGuid();
        var older = await AddTransactionAsync(userId, new DateOnly(2026, 3, 8));
        var newer = await AddTransactionAsync(userId, new DateOnly(2026, 12, 8));
        await AddTransactionAsync(Guid.NewGuid());
        var result = await _service.GetAllAsync(userId);
        Assert.Equal(new[] { newer.Id, older.Id }, result.Select(t => t.Id));
    }

    [Fact]
    public async Task GetByIdAsync_OtherUsersTransactions_ReturnsNull()
    {
        var transaction = await AddTransactionAsync(Guid.NewGuid());
        var result = await _service.GetByIdAsync(transaction.Id, Guid.NewGuid());
        Assert.Null(result);
    }

    [Theory]
    [InlineData("", 100, TransactionType.Income)]
    [InlineData("Pillows", 0, TransactionType.Income)]
    [InlineData("Pillows", -5, TransactionType.Expense)]
    [InlineData("Pillows", 100, TransactionType.Expense)]
    public async Task CreateAsync_InvalidInput_ThrowsError(string title, int amount, TransactionType type)
    {
        var category = await AddCategoryAsync();
        var dto = new CreateTransactionDto(
            title,
            amount,
            type,
            new DateOnly(2025, 6, 23),
            null,          // Description
            category.Id);
        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateAsync(dto, Guid.NewGuid()));
        Assert.Equal(0, await _context.Transactions.CountAsync());
    }

    [Fact]
    public async Task CreateAsync_ValidInput_SavesWithTrimmedTitle()
    {
        var category = await AddCategoryAsync();
        var dto = new CreateTransactionDto(
            "  Pillows  ",
            100m,
            TransactionType.Income,
            new DateOnly(2025, 6, 23),
            null,
            category.Id
            );
        var result = await _service.CreateAsync(dto, Guid.NewGuid());
        Assert.Equal("Pillows", result.Title);
        Assert.Equal(1, await _context.Transactions.CountAsync());
    }

    [Fact]
    public async Task DeleteAsync_OwnTransaction_RemovesIt()
    {
        var userId = Guid.NewGuid();
        var transaction = await AddTransactionAsync(userId);
        Assert.True(await _service.DeleteAsync(transaction.Id, userId));
        Assert.Equal(0, await _context.Transactions.CountAsync());

    }
    [Fact] public async Task DeleteAsync_SomeonesTransaction_Throws()
    {
        var userId = Guid.NewGuid();
        var transaction= await AddTransactionAsync(userId);
        var result = await _service.DeleteAsync(transaction.Id, Guid.NewGuid());
        Assert.False(result);
    }



    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }
}