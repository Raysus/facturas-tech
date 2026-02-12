export function fmtDate(value?: string | Date | null) {
    if (!value) return "-";
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return "-";

    return new Intl.DateTimeFormat("es-CL", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(d);
}

export function fmtMoney(value?: number | string | null) {
    if (value == null) return "$0";
    const n = typeof value === "string" ? Number(value) : value;
    if (!Number.isFinite(n)) return "$0";

    return new Intl.NumberFormat("es-CL", {
        style: "currency",
        currency: "CLP",
        maximumFractionDigits: 0,
    }).format(n);
}
