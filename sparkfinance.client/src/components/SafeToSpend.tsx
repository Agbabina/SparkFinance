// Safe to spend: log what you spend at each merchant and see this month's total.
import { useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { isoDay, money } from "../lib/finance";
import useResource from "./useResource";
import { DeleteButton, Note, button, card, input } from "./ui";

// matches SafeToSpendResponseDto
type Spend = { id: string; merchant: string; amount: number; date: string };

export default function SafeToSpend({ currency, onError }: { currency: string; onError: (err: unknown) => void }) {
    const { items, missing, busy, change } = useResource<Spend>("/api/safetospend", onError);
    const [editing, setEditing] = useState("");
    const [merchant, setMerchant] = useState("");
    const [amount, setAmount] = useState("");
    const [date, setDate] = useState(isoDay());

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

    if (!items) return <div className="h-32 rounded-3xl bg-[var(--sf-surface-2)] animate-pulse" />;
    if (missing) return <Note>Safe to spend isn’t switched on yet. Please check back soon.</Note>;

    const month = isoDay().slice(0, 7);
    const spent = items.filter((s) => s.date.startsWith(month)).reduce((sum, s) => sum + s.amount, 0);

    return (
        <div className="space-y-6">
            <div className={card}>
                <p className="text-sm text-[var(--sf-muted)]">Logged this month</p>
                <p className="mt-1 text-3xl font-black">{money(spent, currency)}</p>
            </div>
            <form onSubmit={submit} className={`${card} grid sm:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-end`}>
                <label className="text-sm font-semibold">Merchant<input className={input} required placeholder="Shoprite" value={merchant} onChange={(e) => setMerchant(e.target.value)} /></label>
                <label className="text-sm font-semibold">Amount<input className={input} type="number" min="0.01" step="0.01" required placeholder="4500" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
                <label className="text-sm font-semibold">Date<input className={input} type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
                <div className="flex gap-2">
                    <button className={`${button} flex-1`} disabled={busy}>{editing ? "Save" : "Add"}</button>
                    {editing && <button type="button" onClick={reset} className="px-3 font-semibold cursor-pointer">Cancel</button>}
                </div>
            </form>
            <ul className="space-y-2">
                {items.map((s) => (
                    <li key={s.id} className="flex items-center gap-3 p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-line)]">
                        <div className="flex-1 min-w-0">
                            <p className="font-bold truncate">{s.merchant}</p>
                            <p className="text-xs text-[var(--sf-muted)]">{s.date}</p>
                        </div>
                        <p className="font-black">{money(s.amount, currency)}</p>
                        <button
                            type="button"
                            aria-label={`Edit ${s.merchant}`}
                            onClick={() => {
                                setEditing(s.id);
                                setMerchant(s.merchant);
                                setAmount(String(s.amount));
                                setDate(s.date);
                            }}
                            className="p-2 rounded-xl cursor-pointer text-[var(--sf-muted)] hover:text-[var(--accent)]"
                        >
                            <Pencil size={16} />
                        </button>
                        <DeleteButton name={s.merchant} onDelete={() => void change("DELETE", undefined, s.id)} />
                    </li>
                ))}
            </ul>
            {!items.length && <Note>Nothing logged yet.</Note>}
        </div>
    );
}
