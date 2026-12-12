# SparkFinance update

Do steps 1 and 2 before merging or deploying.

## 1. Database (required)
The new backend code needs new tables. In SparkFinance.Server
(if `dotnet ef` is missing: `dotnet tool install --global dotnet-ef`):

    dotnet ef migrations add UserData --context AppDbContext
    dotnet ef migrations add ActivityLog --context UserDbContext -o Migrations/Users
    dotnet ef database update --context AppDbContext
    dotnet ef database update --context UserDbContext
    dotnet ef database update --context WalletDbContext

Transactions saved before this have no owner, so they will not show.

## 2. Commit the migrations
Commit the files that `migrations add` created.

## Deployed frontend
- On the frontend host: `VITE_API_URL=https://your-backend-address`, then rebuild.
- On the backend host: `Cors__AllowedOrigins__0=https://your-frontend-address`.

Locally you need neither: Vite forwards /api to the backend.

## Admin account
Register "Agbabina" yourself before anyone else can.

## Signing key (do this before going live)
Your key is public on GitHub. Make a new long random one (64+ characters):

    dotnet user-secrets init
    dotnet user-secrets set "AppSettings:Token" "<new key>"

On your host, set the environment variable AppSettings__Token.
Then delete the old value from appsettings.json.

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
