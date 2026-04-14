using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HopeFinishing.Backend.Models
{
    public class FinancialTransaction
    {
        public int Id { get; set; }

        [Required]
        public int ProjectUnitId { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal Amount { get; set; }

        [Required]
        public string Type { get; set; } = "Income"; // Income (from Client), Expense (Material/Labor)

        public DateTime Date { get; set; } = DateTime.UtcNow;

        [StringLength(200)]
        public string Description { get; set; } = string.Empty;
    }
}
