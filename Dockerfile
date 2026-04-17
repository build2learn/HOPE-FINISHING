# Stage 1: Build
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY Backend/HopeFinishing.Backend.csproj ./Backend/
RUN dotnet restore ./Backend/HopeFinishing.Backend.csproj

COPY Backend/ ./Backend/
COPY Frontend/ ./Frontend/

WORKDIR /src/Backend
RUN dotnet publish HopeFinishing.Backend.csproj -c Release -o /app/publish

# Stage 2: Runtime
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish .
COPY --from=build /src/Frontend /app/Frontend

EXPOSE 8080

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

ENTRYPOINT ["dotnet", "HopeFinishing.Backend.dll"]
