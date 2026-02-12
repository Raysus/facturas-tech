using System.Text.Json.Serialization;

namespace Invoices.Api.Seed;

public sealed class SeedInvoicesRootDto
{
    [JsonPropertyName("invoices")]
    public List<SeedInvoiceDto> Invoices { get; set; } = new();

}

public sealed class SeedInvoiceDto
{
    [JsonPropertyName("invoice_number")]
    public int InvoiceNumber { get; set; }

    [JsonPropertyName("invoice_date")]
    public DateTime InvoiceDate { get; set; }

    [JsonPropertyName("invoice_status")]
    public string? InvoiceStatus { get; set; }

    [JsonPropertyName("total_amount")]
    public decimal TotalAmount { get; set; }

    [JsonPropertyName("days_to_due")]
    public int DaysToDue { get; set; }

    [JsonPropertyName("payment_due_date")]
    public DateTime PaymentDueDate { get; set; }

    [JsonPropertyName("payment_status")]
    public string? PaymentStatus { get; set; }

    [JsonPropertyName("invoice_detail")]
    public List<SeedInvoiceItemDto> InvoiceDetail { get; set; } = new();

    [JsonPropertyName("invoice_payment")]
    public SeedPaymentDto? InvoicePayment { get; set; }

    [JsonPropertyName("invoice_credit_note")]
    public List<SeedCreditNoteDto> InvoiceCreditNote { get; set; } = new();

    [JsonPropertyName("customer")]
    public SeedCustomerDto Customer { get; set; } = new();
}

public sealed class SeedInvoiceItemDto
{
    [JsonPropertyName("product_name")]
    public string ProductName { get; set; } = default!;

    [JsonPropertyName("unit_price")]
    public decimal UnitPrice { get; set; }

    [JsonPropertyName("quantity")]
    public int Quantity { get; set; }

    [JsonPropertyName("subtotal")]
    public decimal Subtotal { get; set; }
}

public sealed class SeedPaymentDto
{
    [JsonPropertyName("payment_method")]
    public string? PaymentMethod { get; set; }

    [JsonPropertyName("payment_date")]
    public DateTime? PaymentDate { get; set; }
}

public sealed class SeedCreditNoteDto
{
    [JsonPropertyName("credit_note_number")]
    public int CreditNoteNumber { get; set; }

    [JsonPropertyName("credit_note_date")]
    public DateTime CreditNoteDate { get; set; }

    [JsonPropertyName("credit_note_amount")]
    public decimal CreditNoteAmount { get; set; }
}

public sealed class SeedCustomerDto
{
    [JsonPropertyName("customer_run")]
    public string CustomerRun { get; set; } = default!;

    [JsonPropertyName("customer_name")]
    public string CustomerName { get; set; } = default!;

    [JsonPropertyName("customer_email")]
    public string CustomerEmail { get; set; } = default!;
}
