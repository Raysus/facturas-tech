using Invoices.Api.Models;

namespace Invoices.Api.Dtos;

public sealed record InvoiceListDto(
    int InvoiceNumber,
    DateTime InvoiceDate,
    string CustomerName,
    decimal TotalAmount,
    decimal CreditNotesTotal,
    decimal PaidTotal,
    decimal Balance,
    InvoiceStatus InvoiceStatus,
    PaymentStatus PaymentStatus,
    DateTime PaymentDueDate,
    bool IsInconsistent
);

public sealed record OverdueInvoiceDto(
    int InvoiceNumber,
    string CustomerName,
    decimal Balance,
    DateTime PaymentDueDate,
    int DaysOverdue
);

public sealed record SummaryDto(
    int TotalActive,
    int TotalInconsistent,
    Dictionary<string, int> ByInvoiceStatus,
    Dictionary<string, int> ByPaymentStatus
);

public sealed record CreateCreditNoteRequest(decimal Amount);
