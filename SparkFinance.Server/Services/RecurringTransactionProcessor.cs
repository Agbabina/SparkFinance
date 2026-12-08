using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
namespace SparkFinance.Server.Services;
public class RecurringTransactionProcessor(IServiceScopeFactory scopeFactory,ILogger<RecurringTransactionProcessor> logger):BackgroundService
{
 protected override async Task ExecuteAsync(CancellationToken stoppingToken){while(!stoppingToken.IsCancellationRequested){try{using var scope=scopeFactory.CreateScope();var service=scope.ServiceProvider.GetRequiredService<RecurringTransactionService>();var count=await service.ProcessDueAsync(DateTime.UtcNow,stoppingToken);if(count>0)logger.LogInformation("Processed {Count} recurring transactions.",count);}catch(Exception ex){logger.LogError(ex,"Recurring transaction processing failed.");}await Task.Delay(TimeSpan.FromMinutes(1),stoppingToken);}}
}