
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TransactionController(TransactionService transactionService)
    : ControllerBase
{
    // GET: api/transaction
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var transactions = await transactionService.GetAllAsync();

        return Ok(transactions);
    }

    // GET: api/transaction/{id}
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var transaction = await transactionService.GetByIdAsync(id);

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
                createTransactionDto);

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
                id, updateTransactionDto);

            if (transaction is null)
                return NotFound("Transaction not found.");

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
        var deleted = await transactionService.DeleteAsync(id);

        if (!deleted)
            return NotFound("Transaction not found.");

        return NoContent();
    }
}
