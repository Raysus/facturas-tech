import { apiFetch } from "./http";
import type { InvoiceDetailDto, InvoiceListDto, OverdueInvoiceDto, SummaryDto } from "../types/invoices";

export function searchInvoices(params: {
    number?: number;
    invoiceStatus?: string;
    paymentStatus?: string;
    includeInconsistent?: boolean;
}) {
    const qs = new URLSearchParams();
    if (params.number !== undefined) qs.set("number", String(params.number));
    if (params.invoiceStatus) qs.set("invoiceStatus", params.invoiceStatus);
    if (params.paymentStatus) qs.set("paymentStatus", params.paymentStatus);
    if (params.includeInconsistent) qs.set("includeInconsistent", "true");
    return apiFetch<InvoiceListDto[]>(`/api/invoices/search?${qs.toString()}`);
}

export function getInvoiceDetail(invoiceNumber: number) {
    return apiFetch<InvoiceDetailDto>(`/api/invoices/${invoiceNumber}`);
}

export function createPayment(invoiceNumber: number, body: { amount: number; method?: string }) {
  return apiFetch(
    `api/invoices/${invoiceNumber}/payments`,
    { method: "POST", body: JSON.stringify(body) },
    { json: true }
  );
}

export function createCreditNote(invoiceNumber: number, body: { amount: number }) {
  return apiFetch(
    `api/invoices/${invoiceNumber}/credit-notes`,
    { method: "POST", body: JSON.stringify(body) },
    { json: true }
  );
}

export function getSummary() {
    return apiFetch<SummaryDto>(`/api/invoices/reports/summary`);
}

export function getOverdue30() {
    return apiFetch<OverdueInvoiceDto[]>(`/api/invoices/reports/overdue-30`);
}
