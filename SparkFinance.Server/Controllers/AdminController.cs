using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;

namespace SparkFinance.Server.Controllers;

[Authorize(Roles = "Admin")]
[ApiController]
[Route("api/[controller]")]
public class AdminController(
    UserDbContext userDb,
    WalletDbContext walletDb,
    AppDbContext appDb) : ControllerBase
{
    [HttpGet("overview")]
    public async Task<ActionResult<AdminOverviewDto>> GetOverview()
    {
        var overview = new AdminOverviewDto(
            await userDb.Users.CountAsync(),
            await walletDb.Wallets.CountAsync(),
            await appDb.Transactions.CountAsync());

        return Ok(overview);
    }

    public sealed record AdminOverviewDto(int TotalUsers, int TotalWallets, int TotalTransactions);
}
