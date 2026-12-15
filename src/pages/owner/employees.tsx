import { useAuth } from "../../app/auth-context";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";
import { getAuthErrorMessage } from "../../services/auth";
import "./team.css";

type Member = {
    id: string; login: string; role: "owner" | "employee";
    active: boolean; linked: boolean; sales: number; revenue: string;
};
type Change = { action: "create" | "reset" | "enable" | "disable" | "unlink"; member?: Member };

export default function EmployeesPage() {
    const telegram = useAuth().user?.telegram_enabled;
    const cache = useQueryClient();
    const [change, setChange] = useState<Change | null>(null);
    const [notice, setNotice] = useState("");
    const team = useQuery({
        queryKey: ["team"],
        queryFn: async () => (await api.get<Member[]>("/employees")).data,
    });
    const update = useMutation({
        gcTime: 0,
        mutationFn: async ({ action, member, fields }: Change & { fields: FormData }) => {
            const data = { action, password: fields.get("password"), login: fields.get("login") };
            if (member) await api.patch("/employees/" + member.id, data);
            else await api.post("/employees", data);
        },
        onSuccess: async () => {
            setChange(null);
            update.reset();
            setNotice("Account saved.");
            await cache.invalidateQueries({ queryKey: ["team"] });
        },
    });
    function edit(next: Change) {
        update.reset();
        setNotice("");
        setChange(next);
        window.scrollTo(0, 0);
    }
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (change) update.mutate({ ...change, fields: new FormData(event.currentTarget) });
    }
    return <main className="team">
        <small>STORE MANAGEMENT</small>
        <h1>Team & sales</h1>
        <p>All-time sales by account, including disabled employees.</p>
        {!change && <button className="primary" onClick={() => edit({ action: "create" })}>+ Add employee</button>}
        {notice && <p role="status">{notice}</p>}
        {change && <form key={change.action} onSubmit={submit}>
            <h2>{change.member ? change.member.login : "New employee"}</h2>
            {!change.member && <label>Login
                <input name="login" required autoComplete="off" autoCapitalize="none"
                    pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]{2,39}" placeholder="e.g. seller01" />
                <small>3-40 characters. Start with a letter or number.</small>
            </label>}
            {["reset", "create"].includes(change.action) && <label>New password
                <input name="password" type="password" minLength={12} maxLength={72} required autoComplete="new-password" />
                <small>12-72 bytes. Share privately with the employee.</small>
            </label>}
            {change.member && change.action !== "enable" && <p>This signs the employee out on all devices{telegram ? " and unlinks Telegram" : ""}.</p>}
            {update.error && <p role="alert">{getAuthErrorMessage(update.error)}</p>}
            <div><button className="primary" disabled={update.isPending}>Confirm {change.action}</button>
            <button type="button" disabled={update.isPending} onClick={() => { update.reset(); setChange(null); }}>Cancel</button></div>
        </form>}
        {team.isPending && <p>Loading team...</p>}
        {team.error && <p role="alert">{getAuthErrorMessage(team.error)}</p>}
        {team.data?.map(member => <article key={member.id}>
            <small>{member.role.toUpperCase()} | {member.active ? "Active" : "Disabled"}{telegram && (member.linked ? " | Telegram linked" : " | Telegram not linked")}</small>
            <h2>{member.login}</h2>
            <div className="totals"><span>Sales <strong>{member.sales}</strong></span>
                <span>Revenue <strong>{Number(member.revenue).toLocaleString("en-US", {maximumFractionDigits: 2})} UZS</strong></span></div>
            {!change && member.role === "employee" && <div>
                <button onClick={() => edit({ action: "reset", member })}>Reset password</button>
                {member.linked && <button onClick={() => edit({ action: "unlink", member })}>Unlink Telegram</button>}
                <button onClick={() => edit({ action: member.active ? "disable" : "enable", member })}>{member.active ? "Disable" : "Enable"}</button>
            </div>}
        </article>)}
    </main>;
}
