import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../api/auth";
import { setToken } from "../auth";

export default function LoginPage() {
    const nav = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState("");

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErr("");
        setLoading(true);
        try {
            const { token } = await login(email.trim(), password);
            setToken(token);
            nav("/", { replace: true });
        } catch (e: any) {
            setErr(e?.message ?? "No se pudo iniciar sesión.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="container" style={{ maxWidth: 520 }}>
            <div className="card">
                <h1 style={{ marginTop: 0 }}>Iniciar sesión</h1>

                <form onSubmit={onSubmit} className="form">
                    <label className="formRow">
                        Email
                        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="correo@ejemplo.com" />
                    </label>

                    <label className="formRow">
                        Contraseña
                        <input
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            type="password"
                            placeholder="******"
                        />
                    </label>

                    {err && <div className="error">⚠️ {err}</div>}

                    <button className="btn" disabled={loading} style={{ width: "100%" }}>
                        {loading ? "Entrando..." : "Entrar"}
                    </button>
                </form>
            </div>
        </div>
    );
}
