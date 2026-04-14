using Microsoft.EntityFrameworkCore;
using HopeFinishing.Backend.Models;

namespace HopeFinishing.Backend.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<ContactSubmission> ContactSubmissions { get; set; }
        public DbSet<ProjectUnit> ProjectUnits { get; set; }
        public DbSet<FinishingStep> FinishingSteps { get; set; }
        public DbSet<FinancialTransaction> FinancialTransactions { get; set; }
        public DbSet<InstallationType> InstallationTypes { get; set; }
    }
}
