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
    public class ProjectController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProjectController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/Project
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ProjectUnit>>> GetProjects()
        {
            return await _context.ProjectUnits
                .Include(p => p.FinishingSteps)
                .Include(p => p.Transactions)
                .OrderByDescending(p => p.CreatedAt)
                .ToListAsync();
        }

        // GET: api/Project/5
        [HttpGet("{id}")]
        public async Task<ActionResult<ProjectUnit>> GetProject(int id)
        {
            var project = await _context.ProjectUnits
                .Include(p => p.FinishingSteps)
                .Include(p => p.Transactions)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (project == null) return NotFound();
            return project;
        }

        // POST: api/Project
        [HttpPost]
        public async Task<ActionResult<ProjectUnit>> CreateProject(ProjectUnit project)
        {
            _context.ProjectUnits.Add(project);
            await _context.SaveChangesAsync();

            // Fetch dynamic steps from configuration
            var defaultSteps = await _context.InstallationTypes.ToListAsync();
            
            // If no types are configured, fallback to basic defaults or alert admin
            if (defaultSteps.Count == 0)
            {
                // Optional: Seed some basic defaults if empty
                var fallbackSteps = new[] { 
                    "Painting Works", 
                    "Gypsum Board", 
                    "Flooring", 
                    "Doors & Windows", 
                    "Electric & Lighting" 
                };
                foreach (var stepName in fallbackSteps)
                {
                    _context.FinishingSteps.Add(new FinishingStep
                    {
                        ProjectUnitId = project.Id,
                        Name = stepName,
                        Status = "Not Started",
                        TotalCost = 0,
                        AmountPaid = 0
                    });
                }
            }
            else
            {
                foreach (var type in defaultSteps)
                {
                    _context.FinishingSteps.Add(new FinishingStep
                    {
                        ProjectUnitId = project.Id,
                        Name = type.Name,
                        Status = "Not Started",
                        TotalCost = 0,
                        AmountPaid = 0
                    });
                }
            }

            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetProject), new { id = project.Id }, project);
        }

        // PATCH: api/Project/step/{stepId}/financials
        [HttpPatch("step/{stepId}/financials")]
        public async Task<IActionResult> UpdateStepFinancials(int stepId, [FromBody] StepFinancialUpdate update)
        {
            var step = await _context.FinishingSteps.FindAsync(stepId);
            if (step == null) return NotFound();

            step.TotalCost = update.TotalCost;
            step.AmountPaid = update.AmountPaid;
            step.Status = update.Status;
            step.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return NoContent();
        }

        // PATCH: api/Project/{id}/status
        [HttpPatch("{id}/status")]
        public async Task<IActionResult> UpdateProjectStatus(int id, [FromBody] string status)
        {
            var project = await _context.ProjectUnits.FindAsync(id);
            if (project == null) return NotFound();

            project.Status = status;
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }

    public class StepFinancialUpdate
    {
        public decimal TotalCost { get; set; }
        public decimal AmountPaid { get; set; }
        public string Status { get; set; } = "Not Started";
    }
}
