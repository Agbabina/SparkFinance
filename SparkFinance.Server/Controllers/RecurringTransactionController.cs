using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;
namespace SparkFinance.Server.Controllers;
[Authorize,ApiController,Route("api/[controller]")]
public class RecurringTransactionController(RecurringTransactionService service):ControllerBase
{
 private Guid UserId=>Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
 [HttpGet] public async Task<IActionResult> GetAll()=>Ok(await service.GetAllAsync(UserId));
 [HttpGet("{id:int}")] public async Task<IActionResult> GetById(int id){var x=await service.GetByIdAsync(id,UserId);return x is null?NotFound():Ok(x);}
 [HttpPost] public async Task<IActionResult> Create(CreateRecurringTransactionDto dto){try{var x=await service.CreateAsync(dto,UserId);return CreatedAtAction(nameof(GetById),new{id=x.Id},x);}catch(ArgumentException e){return BadRequest(new{message=e.Message});}}
 [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id,UpdateRecurringTransactionDto dto){try{var x=await service.UpdateAsync(id,dto,UserId);return x is null?NotFound():Ok(x);}catch(ArgumentException e){return BadRequest(new{message=e.Message});}}
 [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id)=>await service.DeleteAsync(id,UserId)?NoContent():NotFound();
}