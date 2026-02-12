using System.ComponentModel.DataAnnotations;

namespace Invoices.Api.Models;

public class Invoice
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public int InvoiceNumber { get; set; }

    public DateTime InvoiceDate { get; set; }
    public InvoiceStatus InvoiceStatus { get; set; }

    public decimal TotalAmount { get; set; }
    public int DaysToDue { get; set; }
    public DateTime PaymentDueDate { get; set; }

    public PaymentStatus PaymentStatus { get; set; }

    public bool IsInconsistent { get; set; }

    public Guid CustomerId { get; set; }
    public Customer Customer { get; set; } = default!;

    // Relacionados
    public List<InvoiceItem> Items { get; set; } = new();
    public List<CreditNote> CreditNotes { get; set; } = new();

    public List<Payment> Payments { get; set; } = new();

    public DateTime ImportedAt { get; set; } = DateTime.UtcNow;
}
