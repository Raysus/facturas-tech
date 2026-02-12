export type InvoiceStatus = "Issued" | "Partial" | "Cancelled";
export type PaymentStatus = "Pending" | "Overdue" | "Paid";

export type InvoiceListDto = {
    invoiceNumber: number;
    invoiceDate: string;
    customerName: string;
    totalAmount: number;
    creditNotesTotal: number;
    paidTotal: number;
    balance: number;
    invoiceStatus: InvoiceStatus;
    paymentStatus: PaymentStatus;
    paymentDueDate: string;
    isInconsistent: boolean;
};

export type InvoiceItemDto = {
    productName: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
};

export type CreditNoteDto = {
    creditNoteNumber: number;
    creditNoteDate: string;
    amount: number;
};

export type PaymentDto = {
    method: string | null;
    paidAt: string;
    amount: number;
};

export type InvoiceDetailDto = {
    invoiceNumber: number;
    invoiceDate: string;
    invoiceStatus: InvoiceStatus;
    paymentStatus: PaymentStatus;
    totalAmount: number;
    creditNotesTotal: number;
    paidTotal: number;
    balance: number;
    paymentDueDate: string;
    daysToDue: number;
    isInconsistent: boolean;

    customerRun: string;
    customerName: string;
    customerEmail: string;

    items: InvoiceItemDto[];
    creditNotes: CreditNoteDto[];
    payments: PaymentDto[];
};

export type SummaryDto = {
    totalActive: number;
    totalInconsistent: number;
    byInvoiceStatus: Record<string, number>;
    byPaymentStatus: Record<string, number>;
};

export type OverdueInvoiceDto = {
    invoiceNumber: number;
    customerName: string;
    balance: number;
    paymentDueDate: string;
    daysOverdue: number;
};
