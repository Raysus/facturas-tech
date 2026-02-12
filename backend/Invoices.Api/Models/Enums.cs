namespace Invoices.Api.Models;

public enum InvoiceStatus { Issued = 0, Partial = 1, Cancelled = 2 }
public enum PaymentStatus { Pending = 0, Overdue = 1, Paid = 2 }