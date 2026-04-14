using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HopeFinishing.Backend.Models
{
    public class FinishingStep
    {
        public int Id { get; set; }

        [Required]
        public int ProjectUnitId { get; set; }

        [Required]
        [StringLength(100)]
        public string Name { get; set; } = string.Empty; // Painting, Gypsum, etc.

        [Required]
        public string Status { get; set; } = "Not Started"; // Not Started, In Progress, Done

        [Column(TypeName = "decimal(18,2)")]
        public decimal TotalCost { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal AmountPaid { get; set; }

        public string? Notes { get; set; }

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
