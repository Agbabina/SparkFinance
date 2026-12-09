using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

/// <summary>Manage the logged-in user's income and expense transactions.</summary>
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class TransactionController(TransactionService service) : ControllerBase
{
    /// <summary>The logged-in user's ID, read from the JWT.</summary>
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET: api/transaction
    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await service.GetAllAsync(UserId));

    // GET: api/transaction/{id}
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var transaction = await service.GetByIdAsync(id, UserId);
        return transaction is null ? NotFound() : Ok(transaction);
    }

    // POST: api/transaction
    [HttpPost]
    public async Task<IActionResult> Create(CreateTransactionDto dto)
    {
        try
        {
            var transaction = await service.CreateAsync(dto, UserId);
            return CreatedAtAction(nameof(GetById), new { id = transaction.Id }, transaction);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // PUT: api/transaction/{id}
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdateTransactionDto dto)
    {
        try
        {
            var transaction = await service.UpdateAsync(id, dto, UserId);
            return transaction is null ? NotFound() : Ok(transaction);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // DELETE: api/transaction/{id}
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id) =>
        await service.DeleteAsync(id, UserId) ? NoContent() : NotFound();
}
