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
    public class ConfigController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ConfigController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet("installation-types")]
        public async Task<ActionResult<IEnumerable<InstallationType>>> GetInstallationTypes()
        {
            return await _context.InstallationTypes.ToListAsync();
        }

        [HttpPost("installation-types")]
        public async Task<ActionResult<InstallationType>> AddInstallationType([FromBody] InstallationType type)
        {
            if (string.IsNullOrWhiteSpace(type.Name)) 
                return BadRequest("Name is required");

            _context.InstallationTypes.Add(type);
            await _context.SaveChangesAsync();
            return Ok(type);
        }

        [HttpDelete("installation-types/{id}")]
        public async Task<IActionResult> DeleteInstallationType(int id)
        {
            var type = await _context.InstallationTypes.FindAsync(id);
            if (type == null) return NotFound();

            _context.InstallationTypes.Remove(type);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }
}
