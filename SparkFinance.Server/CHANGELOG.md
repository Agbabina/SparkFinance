## Dashboard finance features

The dashboard now stores transactions, budgets, and savings goals per authenticated user. Before running the updated server against an existing database, apply the AppDbContext migration from the repository root:

```sh
dotnet ef database update --project SparkFinance.Server --context SparkFinance.Server.Data.AppDbContext
```

Legacy transactions and categories without an owner remain in the database but are not returned to authenticated users; this avoids exposing older shared records across accounts.

## Project setup

This file explains how Visual Studio created the project.

The following steps were used to generate this project:
- Create new ASP\.NET Core Web API project.
- Update project file to add a reference to the frontend project and set SPA properties.
- Update `launchSettings.json` to register the SPA proxy as a startup assembly.
- Add project to the startup projects list.
- Write this file.
