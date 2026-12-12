using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Services;

namespace SparkFinance.Server.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class WalletController(WalletService walletService, ActivityLogger log) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET: api/wallet
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await walletService.GetAllAsync(UserId));
    }

    // GET: api/wallet/{id}
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var wallet = await walletService.GetByIdAsync(id, UserId);

        if (wallet is null)
            return NotFound("Wallet not found.");

        return Ok(wallet);
    }

    // POST: api/wallet
    [HttpPost]
    public async Task<IActionResult> Create(CreateWalletDto dto)
    {
        try
        {
            var wallet = await walletService.CreateAsync(dto, UserId);
            await log.LogAsync(User, "Created wallet");

            return CreatedAtAction(nameof(GetById), new { id = wallet.Id }, wallet);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    // PUT: api/wallet/{id}
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateWalletDto dto)
    {
        try
        {
            var wallet = await walletService.UpdateAsync(id, dto, UserId);

            if (wallet is null)
                return NotFound("Wallet not found.");

            return Ok(wallet);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }
}
