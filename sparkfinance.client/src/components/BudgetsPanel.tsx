import { useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Plus, X } from "lucide-react";
import { authFetch } from "../lib/auth";
import { GRADIENT, money, type Budget, type Category } from "../lib/finance";

gsap.registerPlugin(useGSAP);

type Props = {
    budgets: Budget[];
    categories: Category[];
    currency: string;
    active: boolean;
    onChanged: () => void;
};

function barColor(percent: number) {
    if (percent >= 100) return "linear-gradient(90deg,#fb7185,#e11d48)";
    if (percent >= 75) return "linear-gradient(90deg,#fbbf24,#f97316)";
    return GRADIENT;
}

export default function BudgetsPanel({ budgets, categories, currency, active, onChanged }: Props) {
    const ref = useRef<HTMLDivElement>(null);
    const [adding, setAdding] = useState(false);
    const [categoryId, setCategoryId] = useState("");
    const [limit, setLimit] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const freeCategories = categories.filter((category) =>
        category.type === 1 && !budgets.some((budget) => budget.categoryId === category.id));

    useGSAP(() => {
        if (!active) return;
        gsap.fromTo(".budget-fill", { width: "0%" }, {
            width: (_index, element) => `${Math.min(Number((element as HTMLElement).dataset.pct), 100)}%`,
            duration: 1.15,
            stagger: 0.1,
            ease: "power3.out",
        });
        gsap.from(".budget-row", { y: 18, opacity: 0, duration: 0.45, stagger: 0.07, ease: "back.out(1.7)" });
    }, { scope: ref, dependencies: [budgets, active], revertOnUpdate: true });

    useGSAP(() => {
        if (adding) gsap.from(".budget-form", { y: 12, opacity: 0, duration: 0.35, ease: "power2.out" });
    }, { scope: ref, dependencies: [adding] });

    const save = async (event: FormEvent) => {
        event.preventDefault();
        if (!categoryId) return setError("Choose an expense category.");
        if (!(Number(limit) > 0)) return setError("Set a monthly limit above zero.");
        setSaving(true);
        setError("");
        try {
            await authFetch("/api/budget", {
                method: "POST",
                body: JSON.stringify({ categoryId, limit: Number(limit) }),
            });
            setAdding(false);
            setCategoryId("");
            setLimit("");
            onChanged();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Couldn't save the budget.");
        } finally {
            setSaving(false);
        }
    };

    const remove = async (id: string) => {
        try {
            await authFetch(`/api/budget/${id}`, { method: "DELETE" });
            onChanged();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Couldn't delete the budget.");
        }
    };

    return (
        <div ref={ref}>
            {budgets.length === 0 && !adding && (
                <p className="text-sm text-slate-500">
                    {categories.some((category) => category.type === 1)
                        ? "No budgets yet. Set a monthly cap for an expense category and keep an eye on your spending."
                        : "Add an expense category from a transaction to start setting budgets."}
                </p>
            )}

            <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2">
                {budgets.map((budget) => {
                    const over = budget.percentUsed >= 100;
                    return (
                        <li key={budget.id} className="budget-row group">
                            <div className="flex items-center justify-between gap-3 text-sm">
                                <span className="truncate font-semibold">{budget.categoryName}</span>
                                <span className="flex shrink-0 items-center gap-2">
                                    <span className={over ? "font-bold text-rose-500" : "text-slate-500"}>
                                        {money(budget.spent, currency)} / {money(budget.limit, currency)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => void remove(budget.id)}
                                        aria-label={`Delete ${budget.categoryName} budget`}
                                        className="rounded-lg p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100 focus:opacity-100"
                                    >
                                        <X size={14} />
                                    </button>
                                </span>
                            </div>
                            <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                                <div className="budget-fill h-full rounded-full" data-pct={budget.percentUsed} style={{ width: "0%", background: barColor(budget.percentUsed) }} />
                            </div>
                            <p className={`mt-1 text-xs ${over ? "text-rose-500" : "text-slate-400"}`}>
                                {budget.remaining >= 0
                                    ? `${money(budget.remaining, currency)} left · ${budget.percentUsed}%`
                                    : `${money(-budget.remaining, currency)} over budget`}
                            </p>
                        </li>
                    );
                })}
            </ul>

            {adding ? (
                <form onSubmit={save} className="budget-form mt-6 flex flex-wrap gap-3">
                    <select aria-label="Expense category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="min-w-40 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[var(--accent)]">
                        <option value="">Expense category…</option>
                        {freeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                    </select>
                    <input aria-label="Monthly limit" inputMode="decimal" placeholder={`Monthly limit (${currency})`} value={limit} onChange={(event) => setLimit(event.target.value.replace(/[^\d.]/g, ""))} className="min-w-40 flex-1 rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[var(--accent)]" />
                    <button disabled={saving} className="rounded-xl px-5 py-3 font-bold text-white disabled:opacity-60" style={{ background: GRADIENT }}>{saving ? "Saving…" : "Save budget"}</button>
                    <button type="button" onClick={() => { setAdding(false); setError(""); }} className="rounded-xl px-4 py-3 font-semibold text-slate-500 hover:bg-slate-100">Cancel</button>
                </form>
            ) : freeCategories.length > 0 ? (
                <button type="button" onClick={() => setAdding(true)} className="mt-6 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5">
                    <Plus size={16} /> Add budget
                </button>
            ) : null}
            {error && <p role="alert" className="mt-3 text-sm text-rose-500">{error}</p>}
        </div>
    );
}
