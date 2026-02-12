using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Invoices.Api.Data;

public class AppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();

        var baseDir = Directory.GetCurrentDirectory(); // cuando corres dotnet ef, esto es la carpeta del csproj
        var dbPath = Path.Combine(baseDir, "invoices.db");

        Console.WriteLine($"[DB-MIGRATIONS] Using SQLite at: {dbPath}");
        optionsBuilder.UseSqlite($"Data Source={dbPath}");

        return new AppDbContext(optionsBuilder.Options);
    }
}
