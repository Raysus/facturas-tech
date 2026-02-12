namespace Invoices.Api.Models;

public class CreditNote
{
    public Guid Id { get; set; }

    public Guid InvoiceId { get; set; }
    public Invoice Invoice { get; set; } = default!;

    public int CreditNoteNumber { get; set; }
    public DateTime CreditNoteDate { get; set; }
    public decimal Amount { get; set; }
}
