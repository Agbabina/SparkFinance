using Microsoft.EntityFrameworkCore;
using SparkFinance.Server.Data;
using SparkFinance.Server.DTOs;
using SparkFinance.Server.Models;
namespace SparkFinance.Server.Services;
public class AnalyticsService(AppDbContext db,UserDbContext users)
{
 public async Task TrackAsync(TrackEventDto dto,Guid? userId){if(string.IsNullOrWhiteSpace(dto.VisitorId)||dto.VisitorId.Length>100||string.IsNullOrWhiteSpace(dto.EventType)||dto.EventType.Length>40)throw new ArgumentException("Invalid analytics event.");db.AnalyticsEvents.Add(new AnalyticsEvent{VisitorId=dto.VisitorId.Trim(),EventType=dto.EventType.Trim().ToLowerInvariant(),Page=Clean(dto.Page,200),Action=Clean(dto.Action,100),UserId=userId});await db.SaveChangesAsync();}
 public async Task<object> DashboardAsync(){var day=DateTime.UtcNow.Date;return new{totalUsers=await users.Users.CountAsync(),newUsersToday=await users.Users.CountAsync(u=>u.CreatedAt>=day),totalEvents=await db.AnalyticsEvents.CountAsync(),visitorsToday=await db.AnalyticsEvents.Where(e=>e.CreatedAt>=day).Select(e=>e.VisitorId).Distinct().CountAsync(),pageViews=await db.AnalyticsEvents.CountAsync(e=>e.EventType=="page_view"),clicks=await db.AnalyticsEvents.CountAsync(e=>e.EventType=="click")};}
 public async Task<object> UsersAsync()=>await users.Users.AsNoTracking().OrderByDescending(u=>u.CreatedAt).Select(u=>new{u.Id,u.UserName,u.Email,u.Role,u.CreatedAt}).ToListAsync();
 public async Task<object> EventsAsync(int take=100)=>await db.AnalyticsEvents.AsNoTracking().OrderByDescending(e=>e.CreatedAt).Take(Math.Clamp(take,1,500)).Select(e=>new{e.Id,e.UserId,e.VisitorId,e.EventType,e.Page,e.Action,e.CreatedAt}).ToListAsync();
 public async Task<object> PopularPagesAsync()=>await db.AnalyticsEvents.Where(e=>e.EventType=="page_view"&&e.Page!=null).GroupBy(e=>e.Page).Select(g=>new{page=g.Key,views=g.Count(),visitors=g.Select(e=>e.VisitorId).Distinct().Count()}).OrderByDescending(x=>x.views).Take(20).ToListAsync();
 public async Task<object> PopularActionsAsync()=>await db.AnalyticsEvents.Where(e=>e.EventType=="click"&&e.Action!=null).GroupBy(e=>e.Action).Select(g=>new{action=g.Key,clicks=g.Count()}).OrderByDescending(x=>x.clicks).Take(20).ToListAsync();
 private static string? Clean(string? value,int max)=>string.IsNullOrWhiteSpace(value)?null:value.Trim()[..Math.Min(value.Trim().Length,max)];
}