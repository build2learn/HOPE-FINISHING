using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HopeFinishing.Backend.Models
{
    public class ProjectUnit
    {
        public int Id { get; set; }

        [Required]
        [StringLength(100)]
        public string ClientName { get; set; } = string.Empty;

        [Required]
        [StringLength(20)]
        public string PhoneNumber { get; set; } = string.Empty;

        [Required]
        [StringLength(200)]
        public string Address { get; set; } = string.Empty;

        [Required]
        public string Status { get; set; } = "Lead"; // Lead, Active, Completed, Hold

        [Column(TypeName = "decimal(18,2)")]
        public decimal TotalContractValue { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? OriginalStartDate { get; set; }

        // Navigation properties
        public ICollection<FinishingStep> FinishingSteps { get; set; } = new List<FinishingStep>();
        public ICollection<FinancialTransaction> Transactions { get; set; } = new List<FinancialTransaction>();
    }
}
