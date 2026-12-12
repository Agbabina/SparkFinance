# Builds SparkFinance.Server only. The React app is deployed separately (Vercel).
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY SparkFinance.Server/ ./SparkFinance.Server/
# the API image doesn't need the frontend project that Visual Studio links in
RUN sed -i '/<ProjectReference Include=.*esproj/,/<\/ProjectReference>/d' SparkFinance.Server/SparkFinance.Server.csproj
RUN dotnet publish SparkFinance.Server/SparkFinance.Server.csproj -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
# Render tells the app which port to use through PORT
CMD ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} exec dotnet SparkFinance.Server.dll"]
