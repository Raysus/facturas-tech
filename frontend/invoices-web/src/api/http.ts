import { getToken, logoutToLogin } from "../auth";

const BASE_URL = 'http://localhost:5149';

async function readApiError(res: Response) {
    const text = await res.text().catch(() => "");
    if (text) return text;

    try {
        const data = await res.json();
        return (
            data?.detail ||
            data?.title ||
            data?.message ||
            (data?.errors ? JSON.stringify(data.errors) : "") ||
            `Error ${res.status}`
        );
    } catch {
        return `Error ${res.status}`;
    }
}

export async function apiFetch<T>(
    path: string,
    init?: RequestInit,
    opts?: { json?: boolean }
): Promise<T> {
    const token = getToken();

    const headers: Record<string, string> = {
        ...(opts?.json ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers as any),
    };

    const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });

    if (res.status === 401) {
        logoutToLogin();
        throw new Error("No autorizado.");
    }

    if (!res.ok) {
        throw new Error(await readApiError(res));
    }

    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
        return (await res.text()) as any;
    }

    return res.json();
}
