import { useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CalendarDays, Check, Plus, Sparkles, Target, Trash2 } from "lucide-react";
import { authFetch } from "../lib/auth";
import { GRADIENT, money, type SavingsGoal } from "../lib/finance";

gsap.registerPlugin(useGSAP);

type Props = { goals: SavingsGoal[]; currency: string; onChanged: () => void };

export default function SavingsGoalsPanel({ goals, currency, onChanged }: Props) {
    const ref = useRef<HTMLDivElement>(null);
    const [adding, setAdding] = useState(false);
    const [contributingId, setContributingId] = useState<string | null>(null);
    const [form, setForm] = useState({ name: "", targetAmount: "", targetDate: "" });
    const [contribution, setContribution] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useGSAP(() => {
        gsap.fromTo(".goal-fill", { width: "0%" }, {
            width: (_index, element) => `${Math.min(Number((element as HTMLElement).dataset.pct), 100)}%`,
            duration: 1.1,
            stagger: 0.1,
            ease: "power3.out",
        });
        gsap.from(".goal-card", { y: 18, opacity: 0, duration: 0.45, stagger: 0.08, ease: "back.out(1.7)" });
    }, { scope: ref, dependencies: [goals], revertOnUpdate: true });

    const createGoal = async (event: FormEvent) => {
        event.preventDefault();
        if (!form.name.trim() || !(Number(form.targetAmount) > 0)) {
            setError("Add a goal name and a target above zero.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            await authFetch("/api/savings-goals", {
                method: "POST",
                body: JSON.stringify({
                    name: form.name.trim(),
                    targetAmount: Number(form.targetAmount),
                    targetDate: form.targetDate || null,
                }),
            });
            setForm({ name: "", targetAmount: "", targetDate: "" });
            setAdding(false);
            onChanged();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Couldn't create that savings goal.");
        } finally {
            setBusy(false);
        }
    };

    const addContribution = async (event: FormEvent, id: string) => {
        event.preventDefault();
        if (!(Number(contribution) > 0)) {
            setError("Enter a contribution above zero.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            await authFetch(`/api/savings-goals/${id}/contributions`, {
                method: "POST",
                body: JSON.stringify({ amount: Number(contribution) }),
            });
            setContribution("");
            setContributingId(null);
            onChanged();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Couldn't add that contribution.");
        } finally {
            setBusy(false);
        }
    };

    const removeGoal = async (id: string) => {
        try {
            await authFetch(`/api/savings-goals/${id}`, { method: "DELETE" });
            onChanged();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Couldn't delete that goal.");
        }
    };

    return (
        <div ref={ref}>
            {goals.length === 0 && !adding && (
                <div className="rounded-2xl border-2 border-dashed border-orange-200 p-7 text-center">
                    <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"><Target size={23} /></div>
                    <p className="mt-3 font-bold">Give a good idea a finish line.</p>
                    <p className="mt-1 text-sm text-slate-500">Set a target and watch your progress grow.</p>
                </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
                {goals.map((goal) => {
                    const complete = goal.currentAmount >= goal.targetAmount;
                    return (
                        <article key={goal.id} className="goal-card group rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                                        {complete ? <Sparkles size={19} /> : <Target size={19} />}
                                    </span>
                                    <div className="min-w-0">
                                        <h4 className="truncate font-bold">{goal.name}</h4>
                                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                                            {goal.targetDate ? <><CalendarDays size={12} /> Target {new Date(`${goal.targetDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</> : "No target date"}
                                        </p>
                                    </div>
                                </div>
                                <button type="button" onClick={() => void removeGoal(goal.id)} aria-label={`Delete ${goal.name} savings goal`} className="rounded-lg p-1.5 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100 focus:opacity-100">
                                    <Trash2 size={15} />
                                </button>
                            </div>
                            <div className="mt-5 flex items-baseline justify-between gap-2">
                                <p className="text-lg font-black">{money(goal.currentAmount, currency)}</p>
                                <p className="text-xs font-medium text-slate-500">of {money(goal.targetAmount, currency)}</p>
                            </div>
                            <div className="mt-2 h-3 overflow-hidden rounded-full bg-white">
                                <div className="goal-fill h-full rounded-full" data-pct={goal.percentComplete} style={{ width: "0%", background: GRADIENT }} />
                            </div>
                            <div className="mt-2 flex items-center justify-between text-xs">
                                <span className={complete ? "font-bold text-emerald-600" : "text-slate-500"}>{complete ? <><Check size={13} className="mr-1 inline" /> Goal reached!</> : `${goal.percentComplete}% there`}</span>
                                {!complete && <span className="text-slate-400">{money(Math.max(goal.targetAmount - goal.currentAmount, 0), currency)} to go</span>}
                            </div>
                            {contributingId === goal.id ? (
                                <form onSubmit={(event) => void addContribution(event, goal.id)} className="mt-4 flex gap-2">
                                    <input autoFocus aria-label={`Contribution to ${goal.name}`} inputMode="decimal" placeholder={`Amount (${currency})`} value={contribution} onChange={(event) => setContribution(event.target.value.replace(/[^\d.]/g, ""))} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[var(--accent)]" />
                                    <button disabled={busy} className="rounded-xl px-3 py-2 text-sm font-bold text-white disabled:opacity-60" style={{ background: GRADIENT }}>Add</button>
                                    <button type="button" onClick={() => { setContributingId(null); setError(""); }} className="rounded-xl px-3 py-2 text-sm text-slate-500 hover:bg-white">Cancel</button>
                                </form>
                            ) : !complete ? (
                                <button type="button" onClick={() => { setContributingId(goal.id); setError(""); }} className="mt-4 flex items-center gap-1.5 text-sm font-bold text-[var(--accent)] transition hover:gap-2.5">
                                    <Plus size={15} /> Add to goal
                                </button>
                            ) : null}
                        </article>
                    );
                })}
            </div>

            {adding ? (
                <form onSubmit={createGoal} className="goal-form mt-5 grid gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
                    <input aria-label="Goal name" placeholder="What are you saving for?" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[var(--accent)] sm:col-span-2" />
                    <input aria-label="Target amount" inputMode="decimal" placeholder={`Target amount (${currency})`} value={form.targetAmount} onChange={(event) => setForm((current) => ({ ...current, targetAmount: event.target.value.replace(/[^\d.]/g, "") }))} className="rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[var(--accent)]" />
                    <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-500">
                        <CalendarDays size={16} />
                        <input aria-label="Target date" type="date" value={form.targetDate} onChange={(event) => setForm((current) => ({ ...current, targetDate: event.target.value }))} className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" />
                    </label>
                    <button disabled={busy} className="rounded-xl px-4 py-3 font-bold text-white disabled:opacity-60" style={{ background: GRADIENT }}>{busy ? "Creating…" : "Create goal"}</button>
                    <button type="button" onClick={() => { setAdding(false); setError(""); }} className="rounded-xl px-4 py-3 font-semibold text-slate-500 hover:bg-white">Cancel</button>
                </form>
            ) : (
                <button type="button" onClick={() => setAdding(true)} className="mt-5 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5">
                    <Plus size={16} /> New savings goal
                </button>
            )}
            {error && <p role="alert" className="mt-3 text-sm text-rose-500">{error}</p>}
        </div>
    );
}
