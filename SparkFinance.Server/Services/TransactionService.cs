using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Services;
public class TransactionService(AppDbContext db)
{
 public async Task<List<Transaction>> GetAllAsync(Guid uid,CancellationToken ct=default)=>await db.Transactions.AsNoTracking().Include(x=>x.Category).Where(x=>x.UserId==uid).OrderByDescending(x=>x.Date).ToListAsync(ct);
 public async Task<Transaction?> GetByIdAsync(Guid id,Guid uid,CancellationToken ct=default)=>await db.Transactions.AsNoTracking().Include(x=>x.Category).FirstOrDefaultAsync(x=>x.Id==id&&x.UserId==uid,ct);
 public async Task<Transaction> CreateAsync(CreateTransactionDto dto,Guid uid,CancellationToken ct=default){Validate(dto.Title,dto.Amount);var category=await db.Categories.FirstOrDefaultAsync(x=>x.Id==dto.CategoryId,ct);if(category is null||category.Type!=dto.Type)throw new ArgumentException("A matching category is required.");var x=new Transaction{Title=dto.Title.Trim(),Amount=dto.Amount,Type=dto.Type,Date=dto.Date,Description=dto.Description,CategoryId=dto.CategoryId,UserId=uid};db.Add(x);await db.SaveChangesAsync(ct);x.Category=category;return x;}
 public async Task<Transaction?> UpdateAsync(Guid id,UpdateTransactionDto dto,Guid uid,CancellationToken ct=default){var x=await db.Transactions.FirstOrDefaultAsync(x=>x.Id==id&&x.UserId==uid,ct);if(x is null)return null;Validate(dto.Title,dto.Amount);var c=await db.Categories.FirstOrDefaultAsync(c=>c.Id==dto.CategoryId&&c.Type==dto.Type,ct);if(c is null)throw new ArgumentException("A matching category is required.");x.Title=dto.Title.Trim();x.Amount=dto.Amount;x.Type=dto.Type;x.Date=dto.Date;x.Description=dto.Description;x.CategoryId=dto.CategoryId;await db.SaveChangesAsync(ct);x.Category=c;return x;}
 public async Task<bool> DeleteAsync(Guid id,Guid uid,CancellationToken ct=default){var x=await db.Transactions.FirstOrDefaultAsync(x=>x.Id==id&&x.UserId==uid,ct);if(x is null)return false;db.Remove(x);await db.SaveChangesAsync(ct);return true;}
 private static void Validate(string title,decimal amount){if(string.IsNullOrWhiteSpace(title))throw new ArgumentException("Title is required.");if(amount<=0)throw new ArgumentException("Amount must be greater than zero.");}
}