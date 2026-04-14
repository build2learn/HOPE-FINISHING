using Microsoft.AspNetCore.Mvc;
using HopeFinishing.Backend.Data;
using HopeFinishing.Backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace HopeFinishing.Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class FinanceController : ControllerBase
    {
        private readonly AppDbContext _context;

        public FinanceController(AppDbContext context)
        {
            _context = context;
        }

        // POST: api/Finance
        [HttpPost]
        public async Task<ActionResult<FinancialTransaction>> PostTransaction(FinancialTransaction transaction)
        {
            _context.FinancialTransactions.Add(transaction);
            await _context.SaveChangesAsync();
            return Ok(transaction);
        }

        // GET: api/Finance/Project/5
        [HttpGet("Project/{projectId}")]
        public async Task<ActionResult<object>> GetProjectSummary(int projectId)
        {
            var transactions = await _context.FinancialTransactions
                .Where(t => t.ProjectUnitId == projectId)
                .ToListAsync();

            var project = await _context.ProjectUnits.FindAsync(projectId);
            if (project == null) return NotFound();

            var income = transactions.Where(t => t.Type == "Income").Sum(t => t.Amount);
            var expenses = transactions.Where(t => t.Type == "Expense").Sum(t => t.Amount);

            return new
            {
                ProjectId = projectId,
                TotalValue = project.TotalContractValue,
                TotalIncome = income,
                TotalExpenses = expenses,
                Balance = income - expenses,
                Profit = income - expenses // Simple calc
            };
        }
    }
}
