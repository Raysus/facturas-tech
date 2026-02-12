namespace Invoices.Api.Models;

public class Payment
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid InvoiceId { get; set; }
    public Invoice Invoice { get; set; } = default!;

    public string? Method { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
    public decimal Amount { get; set; }
}
