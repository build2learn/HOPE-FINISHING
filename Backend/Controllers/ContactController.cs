using Microsoft.AspNetCore.Mvc;
using HopeFinishing.Backend.Data;
using HopeFinishing.Backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace HopeFinishing.Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ContactController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ContactController(AppDbContext context)
        {
            _context = context;
        }

        [HttpPost]
        public async Task<IActionResult> Post([FromBody] ContactSubmission submission)
        {
            Console.WriteLine($"Received submission from: {submission.Name}");

            if (!ModelState.IsValid)
            {
                var errors = string.Join(", ", ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage));
                Console.WriteLine($"Validation failed: {errors}");
                return BadRequest(ModelState);
            }

            try
            {
                submission.SubmittedAt = DateTime.UtcNow;
                submission.IsRead = false;
                _context.ContactSubmissions.Add(submission);
                await _context.SaveChangesAsync();
                
                return Ok(new { message = "Your message has been received. Thank you!" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while processing your request.", error = ex.Message });
            }
        }

        [HttpGet]
        [Authorize]
        public async Task<ActionResult<IEnumerable<ContactSubmission>>> Get()
        {
            return await _context.ContactSubmissions.OrderByDescending(s => s.SubmittedAt).ToListAsync();
        }

        [HttpPatch("{id}/read")]
        [Authorize]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            var submission = await _context.ContactSubmissions.FindAsync(id);
            if (submission == null) return NotFound();

            submission.IsRead = true;
            await _context.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> Delete(int id)
        {
            var submission = await _context.ContactSubmissions.FindAsync(id);
            if (submission == null) return NotFound();

            _context.ContactSubmissions.Remove(submission);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }
}
