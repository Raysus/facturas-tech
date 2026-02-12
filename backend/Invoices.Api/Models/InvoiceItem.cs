using System.ComponentModel.DataAnnotations;

namespace Invoices.Api.Models;

public class InvoiceItem
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid InvoiceId { get; set; }
    public Invoice Invoice { get; set; } = default!;

    [MaxLength(255)]
    public string ProductName { get; set; } = default!;

    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    public decimal Subtotal { get; set; }
}
