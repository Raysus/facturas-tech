import { useEffect, useMemo, useState } from "react";
import type {
    InvoiceDetailDto,
    InvoiceListDto,
    InvoiceStatus,
    PaymentStatus,
    SummaryDto,
    OverdueInvoiceDto,
} from "../types/invoices";
import {
    createCreditNote,
    createPayment,
    getInvoiceDetail,
    getOverdue30,
    getSummary,
    searchInvoices,
} from "../api/invoices";
import { fmtDate, fmtMoney } from "../components/Format";
import Modal from "../components/Modal";
import { clearToken } from "../auth";
import { useNavigate } from "react-router-dom";

const INVOICE_STATUSES: InvoiceStatus[] = ["Issued", "Partial", "Cancelled"];
const PAYMENT_STATUSES: PaymentStatus[] = ["Pending", "Overdue", "Paid"];

type Theme = "system" | "light" | "dark";

export default function InvoicesPage() {
    const [number, setNumber] = useState("");
    const [invoiceStatus, setInvoiceStatus] = useState("");
    const [paymentStatus, setPaymentStatus] = useState("");
    const [includeInconsistent, setIncludeInconsistent] = useState(false);

    const [rows, setRows] = useState<InvoiceListDto[]>([]);
    const [selected, setSelected] = useState<number | null>(null);
    const [detail, setDetail] = useState<InvoiceDetailDto | null>(null);

    const [summary, setSummary] = useState<SummaryDto | null>(null);
    const [overdue30, setOverdue30] = useState<OverdueInvoiceDto[]>([]);

    const [loading, setLoading] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [error, setError] = useState("");

    const [payOpen, setPayOpen] = useState(false);
    const [payAmount, setPayAmount] = useState("");
    const [payMethod, setPayMethod] = useState("");
    const [paySubmitting, setPaySubmitting] = useState(false);

    const [cnOpen, setCnOpen] = useState(false);
    const [cnAmount, setCnAmount] = useState("");
    const [cnSubmitting, setCnSubmitting] = useState(false);

    const [payFeedback, setPayFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
    const [cnFeedback, setCnFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

    const nav = useNavigate();

    function onLogout() {
        clearToken();
        nav("/login", { replace: true });
    }

    function parsePositiveNumber(value: string) {
        const n = Number(value);
        if (!Number.isFinite(n) || n <= 0) return null;
        return n;
    }

    function resetFilters() {
        setNumber("");
        setInvoiceStatus("");
        setPaymentStatus("");
        setIncludeInconsistent(false);
    }


    const parsedNumber = useMemo(() => {
        const n = Number(number);
        return Number.isFinite(n) && n > 0 ? n : undefined;
    }, [number]);

    async function runSearch(preserveSelection = false) {
        setError("");
        setLoading(true);

        if (!preserveSelection) {
            setSelected(null);
            setDetail(null);
        }

        try {
            const data = await searchInvoices({
                number: parsedNumber,
                invoiceStatus: invoiceStatus || undefined,
                paymentStatus: paymentStatus || undefined,
                includeInconsistent,
            });
            setRows(data);
        } catch (e: any) {
            setError(e?.message ?? "Ocurrió un error al buscar.");
        } finally {
            setLoading(false);
        }
    }

    async function loadDetail(invoiceNumber: number) {
        setSelected(invoiceNumber);
        setDetail(null);
        setError("");
        setDetailLoading(true);
        try {
            const d = await getInvoiceDetail(invoiceNumber);
            setDetail(d);
        } catch (e: any) {
            setError(e?.message ?? "Error");
        } finally {
            setDetailLoading(false);
        }
    }

    async function refreshReports() {
        try {
            const [s, o] = await Promise.all([getSummary(), getOverdue30()]);
            setSummary(s);
            setOverdue30(o);
        } catch {

        }
    }

    useEffect(() => {
        runSearch(false);
        refreshReports();
    }, []);

    function openPaymentModal() {
        if (!detail) return;
        setPayAmount("");
        setPayMethod("");
        setPayFeedback(null);
        setPayOpen(true);

    }

    function openCreditNoteModal() {
        if (!detail) return;
        setCnAmount("");
        setCnFeedback(null);
        setCnOpen(true);
    }

    function normalize(value: unknown) {
        if (value == null) return "";
        return String(value).trim().toLowerCase();
    }


    function paymentBadgeClass(status: unknown) {
        const s = normalize(status);
        if (s === "paid") return "paid";
        if (s === "pending") return "pending";
        if (s === "overdue") return "overdue";
        return "";
    }

    function invoiceBadgeClass(status: unknown) {
        const s = normalize(status);
        if (s === "issued") return "issued";
        if (s === "partial") return "partial";
        if (s === "cancelled") return "cancelled";
        return "";
    }

    function toEsPayment(status: unknown) {
        const s = normalize(status);
        if (s === "paid") return "Pagada";
        if (s === "pending") return "Pendiente";
        if (s === "overdue") return "Vencida";
        return status == null ? "-" : String(status);
    }

    function toEsInvoice(status: unknown) {
        const s = normalize(status);
        if (s === "issued") return "Emitida";
        if (s === "partial") return "Parcial";
        if (s === "cancelled") return "Anulada";
        return status == null ? "-" : String(status);
    }

    async function submitPayment() {
        if (!detail) return;

        setPayFeedback(null);

        const amount = parsePositiveNumber(payAmount);
        if (!amount) {
            return setPayFeedback({ type: "err", msg: "El monto del pago debe ser un número mayor a 0." });
        }

        setPaySubmitting(true);
        try {
            await createPayment(detail.invoiceNumber, {
                amount,
                method: payMethod.trim() ? payMethod.trim() : undefined,
            });

            // ✅ refresca datos sin perder selección
            await loadDetail(detail.invoiceNumber);
            await runSearch(true);
            await refreshReports();

            setPayAmount("");
            setPayMethod("");
            setPayFeedback({ type: "ok", msg: "✅ Pago registrado correctamente." });
        } catch (e: any) {

            setPayFeedback({ type: "err", msg: e?.message ?? "No se pudo registrar el pago." });
        } finally {
            setPaySubmitting(false);
        }
    }

    async function submitCreditNote() {
        if (!detail) return;

        setCnFeedback(null);

        const amount = parsePositiveNumber(cnAmount);
        if (!amount) {
            return setCnFeedback({ type: "err", msg: "El monto de la nota de crédito debe ser un número mayor a 0." });
        }

        setCnSubmitting(true);
        try {
            await createCreditNote(detail.invoiceNumber, { amount });

            await loadDetail(detail.invoiceNumber);
            await runSearch(true);
            await refreshReports();

            setCnAmount("");
            setCnFeedback({ type: "ok", msg: "✅ Nota de crédito creada correctamente." });
        } catch (e: any) {
            setCnFeedback({ type: "err", msg: e?.message ?? "No se pudo crear la nota de crédito." });
        } finally {
            setCnSubmitting(false);
        }
    }

    const [theme, setTheme] = useState<Theme>(() => {
        return (localStorage.getItem("theme") as Theme) || "system";
    });

    useEffect(() => {
        const root = document.documentElement;

        if (theme === "system") {
            root.removeAttribute("data-theme");
            localStorage.setItem("theme", "system");
            return;
        }

        root.setAttribute("data-theme", theme);
        localStorage.setItem("theme", theme);
    }, [theme]);

    return (
        <div className="container">
            <header className="header">
                <div>
                    <h1>Gestión de Facturas</h1>
                </div>

                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <span className="muted">
                        {summary ? (
                            <>
                                Activas: <b>{summary.totalActive}</b> · Inconsistentes: <b>{summary.totalInconsistent}</b> · Atrasadas +30:{" "}
                                <b>{overdue30.length}</b>
                            </>
                        ) : (
                            "Cargando reportes..."
                        )}
                    </span>

                    <select
                        value={theme}
                        onChange={(e) => setTheme(e.target.value as Theme)}
                        style={{ maxWidth: 150 }}
                        aria-label="Theme"
                        title="Tema"
                    >
                        <option value="system">Sistema</option>
                        <option value="light">Claro</option>
                        <option value="dark">Oscuro</option>
                    </select>
                    <button className="btn secondary" onClick={onLogout}>
                        Cerrar sesión
                    </button>

                </div>

            </header>

            <section className="card">
                <h2>Filtros</h2>
                <div className="grid">
                    <label>
                        Número
                        <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Ej: 31" />
                    </label>

                    <label>
                        Estado factura
                        <select value={invoiceStatus} onChange={(e) => setInvoiceStatus(e.target.value)}>
                            <option value="">(cualquiera)</option>
                            {INVOICE_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                    {toEsInvoice(s)}
                                </option>
                            ))}

                        </select>
                    </label>

                    <label>
                        Estado pago
                        <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                            <option value="">(cualquiera)</option>
                            {PAYMENT_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                    {toEsPayment(s)}
                                </option>
                            ))}

                        </select>
                    </label>

                    <label className="checkbox">
                        <input type="checkbox" checked={includeInconsistent} onChange={(e) => setIncludeInconsistent(e.target.checked)} />
                        Incluir inconsistentes
                    </label>

                    <div className="filterActions">
                        <button className="btn" onClick={() => runSearch(false)} disabled={loading}>
                            {loading ? "Buscando..." : "Buscar"}
                        </button>
                        <button
                            className="btn secondary"
                            onClick={async () => {
                                resetFilters();
                                await Promise.resolve();
                                runSearch(false);
                            }}
                            disabled={loading}
                        >
                            Limpiar
                        </button>

                    </div>

                </div>

                {error && <div className="error">⚠️ {error}</div>}
            </section>

            <section className="twoCols">
                <div className="card">
                    <h2>Resultados ({rows.length})</h2>
                    <div className="tableWrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>N°</th>
                                    <th>Cliente</th>
                                    <th>Fecha</th>
                                    <th>Total</th>
                                    <th>Saldo</th>
                                    <th>Factura</th>
                                    <th>Pago</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan={7} className="muted">
                                            Buscando facturas...
                                        </td>
                                    </tr>
                                ) : rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="muted">
                                            No hay resultados con esos filtros.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((r) => (
                                        <tr
                                            key={r.invoiceNumber}
                                            className={selected === r.invoiceNumber ? "activeRow" : ""}
                                            onClick={() => {
                                                if (detailLoading) return; // 🔒 evita clicks mientras carga detalle
                                                loadDetail(r.invoiceNumber);
                                            }}
                                            style={{
                                                cursor: detailLoading ? "not-allowed" : "pointer",
                                                opacity: detailLoading ? 0.7 : 1,
                                            }}
                                            title={detailLoading ? "Cargando detalle..." : "Click para ver detalle"}
                                        >
                                            <td>{r.invoiceNumber}</td>
                                            <td>{r.customerName}</td>
                                            <td>{fmtDate(r.invoiceDate)}</td>
                                            <td>{fmtMoney(r.totalAmount)}</td>
                                            <td>{fmtMoney(r.balance)}</td>
                                            <td className="statusCell">
                                                <span className={`badge ${invoiceBadgeClass(r.invoiceStatus)}`}>
                                                    {toEsInvoice(r.invoiceStatus)}
                                                </span>
                                            </td>

                                            <td className="statusCell">
                                                <span className={`badge ${paymentBadgeClass(r.paymentStatus)}`}>
                                                    {toEsPayment(r.paymentStatus)}
                                                </span>
                                            </td>

                                        </tr>
                                    ))
                                )}
                            </tbody>

                        </table>
                    </div>
                </div>

                <div className="card">
                    <h2>Detalle</h2>

                    {!selected && <p className="muted">Seleccione una factura.</p>}
                    {detailLoading && <p className="muted">Cargando detalle de la factura...</p>}

                    {detail && (
                        <>
                            <div className="detailTop">
                                <div>
                                    <div className="kpi">
                                        <span className="muted">Factura</span>
                                        <strong>#{detail.invoiceNumber}</strong>
                                    </div>
                                    <div className="muted">
                                        {detail.customerName} · {detail.customerEmail}
                                    </div>
                                    <div className="kpi">
                                        <div className="muted">Estado factura</div>
                                        <span className={`badge ${invoiceBadgeClass(detail.invoiceStatus)}`}>
                                            {toEsInvoice(detail.invoiceStatus)}
                                        </span>
                                    </div>

                                    <div className="kpi">
                                        <div className="muted">Estado pago</div>
                                        <span className={`badge ${paymentBadgeClass(detail.paymentStatus)}`}>
                                            {toEsPayment(detail.paymentStatus)}
                                        </span>
                                    </div>

                                </div>

                                <div className="right">
                                    <div className="kpi">
                                        <span className="muted">Total</span>
                                        <strong>{fmtMoney(detail.totalAmount)}</strong>
                                    </div>
                                    <div className="kpi">
                                        <span className="muted">NC</span>
                                        <strong>{fmtMoney(detail.creditNotesTotal)}</strong>
                                    </div>
                                    <div className="kpi">
                                        <span className="muted">Pagado</span>
                                        <strong>{fmtMoney(detail.paidTotal)}</strong>
                                    </div>
                                    <div className="kpi">
                                        <span className="muted">Saldo</span>
                                        <strong>{fmtMoney(detail.balance)}</strong>
                                    </div>

                                    <div className="actions">
                                        <button
                                            className="btn"
                                            onClick={openPaymentModal}
                                            disabled={detail.isInconsistent || detailLoading || detail.balance <= 0}
                                        >
                                            {detail.isInconsistent
                                                ? "No disponible (inconsistente)"
                                                : detail.balance <= 0
                                                    ? "Sin saldo"
                                                    : "Registrar pago"}
                                        </button>


                                        <button
                                            className="btn secondary"
                                            onClick={openCreditNoteModal}
                                            disabled={detailLoading || detail.balance <= 0}
                                        >
                                            {detail.balance <= 0 ? "Sin saldo" : "Crear nota de crédito"}
                                        </button>



                                    </div>
                                </div>
                            </div>

                            <h3>Items</h3>
                            <div className="tableWrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Producto</th>
                                            <th>Unit</th>
                                            <th>Cant</th>
                                            <th>Subtotal</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {detail.items.map((it, idx) => (
                                            <tr key={idx}>
                                                <td>{it.productName}</td>
                                                <td>{fmtMoney(it.unitPrice)}</td>
                                                <td>{it.quantity}</td>
                                                <td>{fmtMoney(it.subtotal)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="threeCols">
                                <div>
                                    <h3>Notas de crédito</h3>
                                    {detail.creditNotes.length === 0 ? (
                                        <p className="muted">Sin notas</p>
                                    ) : (
                                        <ul>
                                            {detail.creditNotes.map((cn) => (
                                                <li key={cn.creditNoteNumber}>
                                                    #{cn.creditNoteNumber} · {fmtDate(cn.creditNoteDate)} · <b>{fmtMoney(cn.amount)}</b>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>

                                <div>
                                    <h3>Pagos</h3>
                                    {detail.payments.length === 0 ? (
                                        <p className="muted">Sin pagos</p>
                                    ) : (
                                        <ul>
                                            {detail.payments.map((p, idx) => (
                                                <li key={idx}>
                                                    {fmtDate(p.paidAt)} · {p.method ?? "N/A"} · <b>{fmtMoney(p.amount)}</b>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>

                                <div>
                                    <h3>Atrasadas +30</h3>
                                    {overdue30.length === 0 ? (
                                        <p className="muted">Sin facturas</p>
                                    ) : (
                                        <ul>
                                            {overdue30.slice(0, 6).map((o) => (
                                                <li key={o.invoiceNumber}>
                                                    #{o.invoiceNumber} · {o.customerName} · <b>{fmtMoney(o.balance)}</b>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </section>

            <Modal
                open={payOpen}
                title={detail ? `Registrar pago · Factura #${detail.invoiceNumber}` : "Registrar pago"}
                onClose={() => (paySubmitting ? null : setPayOpen(false))}
                footer={
                    <>
                        <button className="btn secondary" onClick={() => setPayOpen(false)} disabled={paySubmitting}>
                            Cancelar
                        </button>
                        <button className="btn" onClick={submitPayment} disabled={paySubmitting}>
                            {paySubmitting ? "Guardando..." : "Registrar pago"}
                        </button>
                    </>
                }
            >
                {payFeedback && <div className={`toast ${payFeedback.type}`}>{payFeedback.msg}</div>}

                {detail && (
                    <div className="toast" style={{ marginTop: 0 }}>
                        <div><b>Saldo actual:</b> {fmtMoney(detail.balance)}</div>
                        <div className="helper">Máximo permitido: {fmtMoney(detail.balance)}</div>
                    </div>
                )}

                <label className="formRow">
                    Monto del pago
                    <input
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        placeholder={`Ej: 15000 (máx ${detail ? fmtMoney(detail.balance) : ""})`}
                        inputMode="decimal"
                        autoFocus
                    />
                    <span className="helper">Debe ser mayor a 0 y no puede exceder el saldo.</span>
                </label>

                <label className="formRow">
                    Método (opcional)
                    <input
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value)}
                        placeholder="Ej: Transferencia, Efectivo..."
                    />
                </label>
            </Modal>

            <Modal
                open={cnOpen}
                title={detail ? `Crear nota de crédito · Factura #${detail.invoiceNumber}` : "Crear nota de crédito"}
                onClose={() => (cnSubmitting ? null : setCnOpen(false))}
                footer={
                    <>
                        <button className="btn secondary" onClick={() => setCnOpen(false)} disabled={cnSubmitting}>
                            Cancelar
                        </button>
                        <button className="btn" onClick={submitCreditNote} disabled={cnSubmitting}>
                            {cnSubmitting ? "Guardando..." : "Crear nota de crédito"}
                        </button>
                    </>
                }
            >
                {cnFeedback && <div className={`toast ${cnFeedback.type}`}>{cnFeedback.msg}</div>}

                {detail && (
                    <div className="toast" style={{ marginTop: 0 }}>
                        <div><b>Saldo actual:</b> {fmtMoney(detail.balance)}</div>
                        <div className="helper">Máximo recomendado: {fmtMoney(detail.balance)}</div>
                    </div>
                )}

                <label className="formRow">
                    Monto de la nota de crédito
                    <input
                        value={cnAmount}
                        onChange={(e) => setCnAmount(e.target.value)}
                        placeholder={`Ej: 5000 (máx ${detail ? fmtMoney(detail.balance) : ""})`}
                        inputMode="decimal"
                        autoFocus
                    />
                    <span className="helper">Debe ser mayor a 0.</span>
                </label>
            </Modal>


        </div>
    );
}
