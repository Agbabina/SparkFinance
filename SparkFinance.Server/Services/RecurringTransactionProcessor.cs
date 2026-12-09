using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace SparkFinance.Server.Services;

/// <summary>
/// Background worker that wakes up once a minute and creates the transactions for any
/// recurring schedules that are due.
/// </summary>
public class RecurringTransactionProcessor(
    IServiceScopeFactory scopeFactory,
    ILogger<RecurringTransactionProcessor> logger) : BackgroundService
{
    private static readonly TimeSpan CheckInterval = TimeSpan.FromMinutes(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                // A hosted service lives for the whole app lifetime, but the service and its
                // DbContexts are scoped, so create a fresh scope for every run.
                using var scope = scopeFactory.CreateScope();
                var recurringService = scope.ServiceProvider.GetRequiredService<RecurringTransactionService>();

                var processedCount = await recurringService.ProcessDueAsync(DateTime.UtcNow, stoppingToken);

                if (processedCount > 0)
                    logger.LogInformation("Processed {Count} recurring transactions.", processedCount);
            }
            catch (Exception ex)
            {
                // Log and keep going: one failed run must not stop the worker permanently.
                logger.LogError(ex, "Recurring transaction processing failed.");
            }

            await Task.Delay(CheckInterval, stoppingToken);
        }
    }
}
