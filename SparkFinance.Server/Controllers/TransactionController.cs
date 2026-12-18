
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class TransactionController(TransactionService transactionService, ActivityLogger log)
    : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET: api/transaction
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var transactions = await transactionService.GetAllAsync(UserId);

        return Ok(transactions);
    }

    // GET: api/transaction/{id}
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var transaction = await transactionService.GetByIdAsync(id, UserId);

        if (transaction is null)
            return NotFound("Transaction cannot be found.");

        return Ok(transaction);
    }

    // POST: api/transaction
    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] CreateTransactionDto createTransactionDto)
    {
        try
        {
            var transaction = await transactionService.CreateAsync(
                createTransactionDto, UserId);

            await log.LogAsync(User, "Created transaction");

            return CreatedAtAction(
                nameof(GetById),
                new { id = transaction.Id },
                transaction);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    // PUT: api/transaction/{id}
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(
        Guid id,
        [FromBody] UpdateTransactionDto updateTransactionDto)
    {
        try
        {
            var transaction = await transactionService.UpdateAsync(
                id, updateTransactionDto, UserId);

            if (transaction is null)
                return NotFound("Transaction not found.");

            await log.LogAsync(User, "Updated transaction");
            return Ok(transaction);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    // DELETE: api/transaction/{id}
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var deleted = await transactionService.DeleteAsync(id, UserId);

        if (!deleted)
            return NotFound("Transaction not found.");

        await log.LogAsync(User, "Deleted transaction");
        return NoContent();
    }
}
