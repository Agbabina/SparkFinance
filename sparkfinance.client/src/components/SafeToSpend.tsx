// Safe to spend: what's left after unpaid bills and savings goals are held back.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { authFetch } from "../lib/auth";
import { isoDay, money } from "../lib/finance";
import useResource from "./useResource";
import { DeleteButton, Note, button, card, input } from "./ui";

// matches SafeToSpendResponseDto and SafeToSpendSummaryDto
type Bill = { id: string; merchant: string; amount: number; date: string; isPaid: boolean };
type Summary = { currency: string; balance: number; billsDue: number; setAside: number; safeToSpend: number; perDay: number; until: string };

export default function SafeToSpend({ currency, onError, onPaid }: {
    currency: string;
    onError: (err: unknown) => void;
    onPaid: () => Promise<void>;
}) {
    const { items, missing, busy, change } = useResource<Bill>("/api/safetospend", onError);
    const [summary, setSummary] = useState<Summary | null>(null);
    const [paying, setPaying] = useState("");
    const [editing, setEditing] = useState("");
    const [merchant, setMerchant] = useState("");
    const [amount, setAmount] = useState("");
    const [date, setDate] = useState(isoDay());

    // recalculate whenever the bills change
    useEffect(() => {
        if (!items || missing) return;
        authFetch<Summary>(`/api/safetospend/summary?today=${isoDay()}`).then(setSummary).catch(onError);
    }, [items, missing, onError]);

    const reset = () => {
        setEditing("");
        setMerchant("");
        setAmount("");
        setDate(isoDay());
    };

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const body = { merchant: merchant.trim(), amount: Number(amount), date };
        if (await change(editing ? "PUT" : "POST", body, editing || undefined)) reset();
    };

    // paying also records the expense on the server, so reload both lists
    const pay = useCallback(
        async (id: string) => {
            setPaying(id);
            if (await change("POST", undefined, `${id}/pay?today=${isoDay()}`)) await onPaid();
            setPaying("");
        },
        [change, onPaid]
    );

    if (!items) return <div className="h-32 rounded-3xl bg-[var(--sf-surface-2)] animate-pulse" />;
    if (missing) return <Note>Safe to spend isn’t switched on yet. Please check back soon.</Note>;

    const short = summary && summary.safeToSpend < 0;

    return (
        <div className="space-y-6">
            {summary && (
                <div className={card}>
                    <p className="text-sm text-[var(--sf-muted)]">{short ? "You’re short by" : "Safe to spend"}</p>
                    <p className={`mt-1 text-4xl font-black ${short ? "text-rose-500" : "text-[var(--accent)]"}`}>
                        {money(Math.abs(summary.safeToSpend), summary.currency)}
                    </p>
                    <p className="mt-1 text-sm text-[var(--sf-muted)]">
                        {short
                            ? "Your money doesn’t cover your upcoming bills and savings."
                            : `About ${money(summary.perDay, summary.currency)} a day for the next 30 days.`}
                    </p>
                    <dl className="mt-4 space-y-1 text-sm">
                        {([
                            ["Balance", summary.balance],
                            ["Unpaid bills due by " + summary.until, -summary.billsDue],
                            ["Saved for goals", -summary.setAside],
                        ] as const).map(([label, value]) => (
                            <div key={label} className="flex justify-between gap-3">
                                <dt className="text-[var(--sf-muted)]">{label}</dt>
                                <dd className="font-bold whitespace-nowrap">{money(value, summary.currency)}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            )}
            <form onSubmit={submit} className={`${card} grid sm:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-end`}>
                <label className="text-sm font-semibold">Bill<input className={input} required maxLength={100} placeholder="Rent" value={merchant} onChange={(e) => setMerchant(e.target.value)} /></label>
                <label className="text-sm font-semibold">Amount<input className={input} type="number" min="0.01" step="0.01" required placeholder="45000" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
                <label className="text-sm font-semibold">Due<input className={input} type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
                <div className="flex gap-2">
                    <button className={`${button} flex-1`} disabled={busy}>{editing ? "Save" : "Add bill"}</button>
                    {editing && <button type="button" onClick={reset} className="px-3 font-semibold cursor-pointer">Cancel</button>}
                </div>
            </form>
            <ul className="space-y-2">
                {items.map((b) => {
                    const overdue = !b.isPaid && b.date < isoDay();
                    return (
                        <li key={b.id} className={`flex items-center gap-2 p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-line)] ${b.isPaid ? "opacity-60" : ""}`}>
                            <div className="flex-1 min-w-0">
                                <p className="font-bold truncate">{b.merchant}</p>
                                <p className={`text-xs ${overdue ? "text-rose-500" : "text-[var(--sf-muted)]"}`}>
                                    {b.isPaid ? "Paid" : overdue ? "Overdue" : "Due"} · {b.date}
                                </p>
                            </div>
                            <p className="font-black">{money(b.amount, currency)}</p>
                            {!b.isPaid && (
                                <>
                                    <button type="button" disabled={busy || paying === b.id} onClick={() => void pay(b.id)} className="px-3 py-1.5 rounded-xl text-sm font-bold cursor-pointer bg-[var(--accent-soft)] text-[var(--accent)] disabled:opacity-50">
                                        Pay
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Edit ${b.merchant}`}
                                        onClick={() => {
                                            setEditing(b.id);
                                            setMerchant(b.merchant);
                                            setAmount(String(b.amount));
                                            setDate(b.date);
                                        }}
                                        className="p-2 rounded-xl cursor-pointer text-[var(--sf-muted)] hover:text-[var(--accent)]"
                                    >
                                        <Pencil size={16} />
                                    </button>
                                </>
                            )}
                            <DeleteButton name={b.merchant} onDelete={() => void change("DELETE", undefined, b.id)} />
                        </li>
                    );
                })}
            </ul>
            {!items.length && <Note>No bills yet. Add the ones coming up so they’re held back.</Note>}
        </div>
    );
}
