# SparkFinance setup

The server now uses Postgres (Neon).

## 1. Secrets (your computer)
Visual Studio: right-click SparkFinance.Server > Manage User Secrets.

    {
      "ConnectionStrings": {
        "DefaultConnection": "Host=<pooler host>;Database=neondb;Username=neondb_owner;Password=<password>;SSL Mode=Require",
        "DirectConnection": "Host=<direct host>;Database=neondb;Username=neondb_owner;Password=<password>;SSL Mode=Require"
      },
      "AppSettings": { "Token": "<new random key, 64+ characters>" }
    }

The strings must start with `Host=`, not `postgresql://` (in Neon's Connect
window, choose .NET). The direct host is the one without `-pooler`.

A new key, in PowerShell:

    $b = New-Object byte[] 64
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
    [Convert]::ToBase64String($b)

## 2. Create the tables
In the SparkFinance.Server folder
(if `dotnet ef` is missing: `dotnet tool install --global dotnet-ef`):

    dotnet ef migrations add InitialApp --context AppDbContext
    dotnet ef migrations add InitialUsers --context UserDbContext -o Migrations/Users
    dotnet ef migrations add InitialWallets --context WalletDbContext -o Migrations/Wallets
    dotnet ef database update --context AppDbContext
    dotnet ef database update --context UserDbContext
    dotnet ef database update --context WalletDbContext

Then commit the new Migrations folder. Data in the old SQLite file is not copied.

## 3. Deploy
Render (backend, Docker) environment variables:

    ConnectionStrings__DefaultConnection   the pooler string
    AppSettings__Token                     your new key
    Cors__AllowedOrigins__0                https://your-frontend-address

Vercel (frontend): root directory `sparkfinance.client`, and
`VITE_API_URL=https://your-backend-address`, then redeploy.

Locally you need neither of the last two: Vite forwards /api to the backend.

## Admin account
Register "Agbabina" yourself before anyone else can.

## Typing entries
    spent 4500 on lunch yesterday
    salary 350k
    budget food 60000
    wallet GTBank 50000

## Good to know
- Transactions have no currency of their own; the dashboard uses your first wallet's currency (NGN if none).
- Estimated balance = wallet starting balances + all income - all expenses.
- If your tests call TransactionService, GetAllAsync, GetByIdAsync, CreateAsync,
  UpdateAsync and DeleteAsync now take a user id.

## Safe to spend
    balance (wallet starting balances + income - expenses)
  - unpaid bills due within 30 days (overdue ones included)
  - money already saved towards goals
  = safe to spend

"Pay" on a bill marks it paid and records the expense. If a goal's money sits in a
wallet you haven't added to SparkFinance, it is still subtracted.
