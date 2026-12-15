import { useAuth } from "../../app/auth-context";
import { useState, type FormEvent } from "react";
import { api } from "../../services/api";
import { getAuthErrorMessage } from "../../services/auth";
import "./team.css";

export default function Account() {
    const telegram = useAuth().user?.telegram_enabled;
    const [unlink, setUnlink] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setBusy(true);
        try {
            const fields = Object.fromEntries(new FormData(event.currentTarget));
            await api.post(unlink ? "/account/unlink" : "/account/password", fields);
            window.location.replace("/login");
        } catch (e) {
            setError(getAuthErrorMessage(e));
            setBusy(false);
        }
    }
    return <main className="team">
        <small>MY ACCOUNT</small>
        <h1>{unlink ? "Unlink Telegram" : "Change password"}</h1>
        <p>This signs you out on all devices{telegram ? " and removes your Telegram link" : ""}.</p>
        <form onSubmit={submit}>
            <label>Current password<input type="password" name="current" autoComplete="current-password" required /></label>
            {!unlink && <label>New password (12-72 bytes)<input type="password" name="password" autoComplete="new-password" required minLength={12} maxLength={72} /></label>}
            {error && <p role="alert">{error}</p>}
            <div><button className="primary" disabled={busy}>{unlink ? "Unlink and sign out" : "Save and sign out"}</button>
            {telegram && <button type="button" disabled={busy} onClick={() => {setUnlink(!unlink); setError("");}}>
                {unlink ? "Change password instead" : "Only unlink Telegram"}
            </button>}</div>
        </form>
    </main>;
}
