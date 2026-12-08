using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.Services;
namespace SparkFinance.Server.Controllers;
[Authorize,ApiController,Route("api/[controller]")]
public class TransactionController(TransactionService service):ControllerBase
{
 private Guid UserId=>Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
 [HttpGet] public async Task<IActionResult> GetAll()=>Ok(await service.GetAllAsync(UserId));
 [HttpGet("{id:guid}")] public async Task<IActionResult> GetById(Guid id){var x=await service.GetByIdAsync(id,UserId);return x is null?NotFound():Ok(x);}
 [HttpPost] public async Task<IActionResult> Create(CreateTransactionDto dto){try{var x=await service.CreateAsync(dto,UserId);return CreatedAtAction(nameof(GetById),new{id=x.Id},x);}catch(ArgumentException e){return BadRequest(new{message=e.Message});}}
 [HttpPut("{id:guid}")] public async Task<IActionResult> Update(Guid id,UpdateTransactionDto dto){try{var x=await service.UpdateAsync(id,dto,UserId);return x is null?NotFound():Ok(x);}catch(ArgumentException e){return BadRequest(new{message=e.Message});}}
 [HttpDelete("{id:guid}")] public async Task<IActionResult> Delete(Guid id)=>await service.DeleteAsync(id,UserId)?NoContent():NotFound();
}