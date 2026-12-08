# Backend additions on `testing`

## Apply database migrations

Run from the repository root after pulling this branch:

```powershell
dotnet ef migrations add AddSavingsRecurringAnalytics -c AppDbContext -o Migrations
dotnet ef database update -c AppDbContext

dotnet ef migrations add AddUserRole -c UserDbContext -o Migrations/Users
dotnet ef database update -c UserDbContext
```

The application uses separate EF Core contexts for application data and users. Run both migration sets before starting the API.

## Configure the admin account

1. Register normally using the account you want to administer.
2. Set the environment variable to that exact username (never accept a role from public registration):

```powershell
$env:Admin__UserName = "your-admin-username"
dotnet run --project .\SparkFinance.Server
```

3. Restart the API, then log in again to receive a JWT containing the Admin role claim.

Admin endpoints require that role:
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `GET /api/admin/events?take=100`
- `GET /api/admin/analytics/pages`
- `GET /api/admin/analytics/actions`

## Savings goals

All routes require authentication:
- `GET /api/savingsgoal`
- `GET /api/savingsgoal/{id}`
- `POST /api/savingsgoal`
- `PUT /api/savingsgoal/{id}`
- `DELETE /api/savingsgoal/{id}`

## Recurring transactions

All routes require authentication:
- `GET /api/recurringtransaction`
- `GET /api/recurringtransaction/{id}`
- `POST /api/recurringtransaction`
- `PUT /api/recurringtransaction/{id}`
- `DELETE /api/recurringtransaction/{id}`

A hosted background processor checks every minute and materializes due occurrences as transactions, updates the linked wallet balance, advances the next occurrence, and deactivates schedules after their end date.

## Usage analytics

The backend exposes `POST /api/analytics/events` for `page_view` and `click` events. Example body:

```json
{
  "visitorId": "stable-random-browser-id",
  "eventType": "page_view",
  "page": "/dashboard",
  "action": null
}
```

The analytics endpoint is intentionally public so anonymous visitors can be counted; authenticated requests are associated with their user ID. The frontend must send these events for real page views and clicks to be collected. No frontend files were changed in this branch.

## Authorization

Transactions, wallets, categories, savings goals, and recurring transactions are authenticated. Each transaction, goal, recurring schedule, and wallet operation is scoped to the authenticated user's ID. Admin monitoring endpoints are Admin-only. Registration always creates a regular User; only the configured username is promoted by the server at startup.
