using Invoices.Api.Models;

namespace Invoices.Api.Dtos;

public sealed record InvoiceItemDto(string ProductName, decimal UnitPrice, int Quantity, decimal Subtotal);

public sealed record CreditNoteDto(int CreditNoteNumber, DateTime CreditNoteDate, decimal Amount);

public sealed record PaymentDto(string? Method, DateTime PaidAt, decimal Amount);

public sealed record InvoiceDetailDto(
    int InvoiceNumber,
    DateTime InvoiceDate,
    InvoiceStatus InvoiceStatus,
    PaymentStatus PaymentStatus,
    decimal TotalAmount,
    decimal CreditNotesTotal,
    decimal PaidTotal,
    decimal Balance,
    DateTime PaymentDueDate,
    int DaysToDue,
    bool IsInconsistent,
    string CustomerRun,
    string CustomerName,
    string CustomerEmail,
    List<InvoiceItemDto> Items,
    List<CreditNoteDto> CreditNotes,
    List<PaymentDto> Payments
);
