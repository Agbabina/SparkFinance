import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowDownRight, ArrowUpRight, Check, Plus, X } from "lucide-react";
import { ApiError, authFetch } from "../lib/auth";
import { isoDate, money, type Category, type Tx } from "../lib/finance";

gsap.registerPlugin(useGSAP);

type Props = {
    categories: Category[];
    currency: string;
    onCategoryCreated: (category: Category) => void;
    onCreated: (transaction: Tx) => void;
    onClose: () => void;
};

const INPUT = "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent-soft)]";
const yesterday = () => isoDate(new Date(Date.now() - 86_400_000));

export default function TransactionModal({ categories, currency, onCategoryCreated, onCreated, onClose }: Props) {
    const rootRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLFormElement>(null);
    const [form, setForm] = useState({
        type: 1 as 0 | 1,
        title: "",
        amount: "",
        categoryId: "",
        date: isoDate(),
        description: "",
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [serverError, setServerError] = useState("");
    const [saving, setSaving] = useState(false);
    const [newCategory, setNewCategory] = useState<string | null>(null);
    const visibleCategories = categories.filter((category) => category.type === form.type);
    const income = form.type === 0;
    const amount = Number(form.amount) || 0;

    useGSAP(() => {
        gsap.timeline({ defaults: { ease: "power3.out" } })
            .from(".tx-backdrop", { opacity: 0, duration: 0.25 })
            .from(panelRef.current, { y: 48, scale: 0.94, opacity: 0, duration: 0.55, ease: "back.out(1.6)" }, 0)
            .from(".tx-field", { x: 28, opacity: 0, duration: 0.4, stagger: 0.05 }, 0.15);
    }, { scope: rootRef });

    const close = () => {
        if (saving) return;
        gsap.timeline({ onComplete: onClose })
            .to(panelRef.current, { y: 24, scale: 0.97, opacity: 0, duration: 0.25 })
            .to(".tx-backdrop", { opacity: 0, duration: 0.2 }, 0);
    };

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    });

    const addCategory = async () => {
        const name = newCategory?.trim();
        if (!name) return;
        try {
            const category = await authFetch<Category>("/api/category", {
                method: "POST",
                body: JSON.stringify({ name, type: form.type }),
            });
            onCategoryCreated(category);
            setForm((current) => ({ ...current, categoryId: category.id }));
            setNewCategory(null);
            setErrors((current) => ({ ...current, category: "" }));
        } catch (error) {
            setErrors((current) => ({
                ...current,
                category: error instanceof Error ? error.message : "Couldn't add that category.",
            }));
        }
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const nextErrors: Record<string, string> = {};
        if (!form.title.trim()) nextErrors.title = "Add a short description.";
        if (amount <= 0) nextErrors.amount = "Enter an amount above zero.";
        if (!form.categoryId) nextErrors.category = "Choose a category.";
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) {
            gsap.fromTo(panelRef.current, { x: 0 }, { keyframes: { x: [-8, 8, -5, 5, 0] }, duration: 0.35 });
            return;
        }

        setSaving(true);
        setServerError("");
        try {
            const transaction = await authFetch<Tx>("/api/transaction", {
                method: "POST",
                body: JSON.stringify({
                    title: form.title.trim(),
                    amount,
                    type: form.type,
                    date: form.date,
                    description: form.description.trim() || null,
                    categoryId: form.categoryId,
                }),
            });
            onCreated(transaction);
            close();
        } catch (error) {
            setSaving(false);
            setServerError(error instanceof ApiError ? error.message : "Couldn't save the transaction. Please try again.");
            gsap.fromTo(panelRef.current, { x: 0 }, { keyframes: { x: [-8, 8, -5, 5, 0] }, duration: 0.35 });
        }
    };

    return (
        <div ref={rootRef} className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="transaction-title">
            <button type="button" className="tx-backdrop absolute inset-0 cursor-default bg-slate-950/45 backdrop-blur-sm" onClick={close} aria-label="Close transaction form" />
            <form
                ref={panelRef}
                onSubmit={submit}
                noValidate
                className="relative max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-[2rem] bg-white p-6 text-left shadow-2xl sm:p-8"
                style={{ "--accent": "var(--accent)", "--accent-soft": "color-mix(in srgb, var(--accent) 15%, transparent)" } as CSSProperties}
            >
                <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[var(--accent)] opacity-10 blur-3xl" />
                <header className="tx-field relative flex items-center justify-between">
                    <div>
                        <p className="text-sm font-bold uppercase tracking-[.18em] text-[var(--accent)]">Money in motion</p>
                        <h2 id="transaction-title" className="mt-1 text-2xl font-black tracking-tight">New transaction</h2>
                    </div>
                    <button type="button" onClick={close} aria-label="Close" className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
                        <X size={20} />
                    </button>
                </header>

                <div className="tx-field relative mt-6 grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
                    {([1, 0] as const).map((type) => (
                        <button
                            key={type}
                            type="button"
                            onClick={() => setForm((current) => ({ ...current, type, categoryId: "" }))}
                            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 font-bold transition ${form.type === type ? "bg-[var(--accent)] text-white shadow" : "text-slate-500 hover:text-slate-800"}`}
                        >
                            {type === 1 ? <ArrowDownRight size={18} /> : <ArrowUpRight size={18} />}
                            {type === 1 ? "Expense" : "Income"}
                        </button>
                    ))}
                </div>

                <div className="tx-field relative mt-6 text-center">
                    <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{income ? "You received" : "You spent"}</p>
                    <div className="mt-1 flex items-center justify-center gap-1">
                        <span className={`text-4xl font-black ${income ? "text-emerald-500" : "text-[var(--accent)]"}`}>{income ? "+" : "−"}</span>
                        <input
                            autoFocus
                            inputMode="decimal"
                            aria-label="Amount"
                            aria-invalid={!!errors.amount}
                            placeholder="0.00"
                            value={form.amount}
                            onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1") }))}
                            className="w-full max-w-[16rem] bg-transparent text-center text-5xl font-black tracking-tight outline-none placeholder:text-slate-200"
                        />
                    </div>
                    <p className={`mt-1 text-sm ${errors.amount ? "text-rose-500" : "text-slate-400"}`}>
                        {errors.amount || (amount ? money(amount, currency) : `Amount in ${currency}`)}
                    </p>
                </div>

                <label className="tx-field relative mt-5 block text-sm font-semibold text-slate-700" htmlFor="tx-title">
                    What was it for?
                    <input id="tx-title" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Groceries" className={`${INPUT} mt-2 font-normal`} />
                    {errors.title && <span className="mt-1 block text-xs font-normal text-rose-500">{errors.title}</span>}
                </label>

                <div className="tx-field relative mt-5">
                    <p className="mb-2 text-sm font-semibold text-slate-700">Pick a category</p>
                    <div className="flex flex-wrap gap-2">
                        {visibleCategories.map((category) => (
                            <button
                                key={category.id}
                                type="button"
                                onClick={() => setForm((current) => ({ ...current, categoryId: category.id }))}
                                className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${category.id === form.categoryId ? "border-transparent bg-[var(--accent)] text-white shadow" : "border-slate-200 text-slate-600 hover:border-[var(--accent)]"}`}
                            >
                                {category.id === form.categoryId && <Check size={14} className="mr-1 inline" />}
                                {category.name}
                            </button>
                        ))}
                        {newCategory === null ? (
                            <button type="button" onClick={() => setNewCategory("")} className="rounded-xl border border-dashed border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-500 hover:border-[var(--accent)] hover:text-[var(--accent)]">
                                <Plus size={14} className="mr-1 inline" /> New
                            </button>
                        ) : (
                            <div className="flex gap-2">
                                <input autoFocus value={newCategory} onChange={(event) => setNewCategory(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void addCategory(); } }} placeholder="Category name" className="w-36 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[var(--accent)]" />
                                <button type="button" onClick={() => void addCategory()} className="rounded-xl bg-[var(--accent)] px-3 py-2 text-sm font-bold text-white">Add</button>
                            </div>
                        )}
                    </div>
                    {errors.category && <p className="mt-1.5 text-sm text-rose-500">{errors.category}</p>}
                </div>

                <div className="tx-field relative mt-5">
                    <p className="mb-2 text-sm font-semibold text-slate-700">Date</p>
                    <div className="flex flex-wrap items-center gap-2">
                        {[{ label: "Today", value: isoDate() }, { label: "Yesterday", value: yesterday() }].map((date) => (
                            <button key={date.label} type="button" onClick={() => setForm((current) => ({ ...current, date: date.value }))} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${form.date === date.value ? "border-transparent bg-[var(--accent)] text-white" : "border-slate-200 text-slate-600"}`}>
                                {date.label}
                            </button>
                        ))}
                        <input type="date" max={isoDate()} value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value || isoDate() }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[var(--accent)]" />
                    </div>
                </div>

                <label htmlFor="tx-note" className="tx-field relative mt-5 block text-sm font-semibold text-slate-700">
                    Note <span className="font-normal text-slate-400">(optional)</span>
                    <textarea id="tx-note" rows={2} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className={`${INPUT} mt-2 resize-none font-normal`} />
                </label>

                {serverError && <p role="alert" className="relative mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{serverError}</p>}
                <button type="submit" disabled={saving} className="tx-field relative mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-6 py-4 text-lg font-bold text-white shadow-xl transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60">
                    {saving ? <><span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Saving…</> : <>Save {income ? "income" : "expense"} <Check size={19} /></>}
                </button>
            </form>
        </div>
    );
}
