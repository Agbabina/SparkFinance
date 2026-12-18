// Savings goals: set a target, add money to it, watch it fill.
import { useState, type FormEvent } from "react";
import { isoDay, money } from "../lib/finance";
import useResource from "./useResource";
import { DeleteButton, Note, button, card, input } from "./ui";

// matches SavingsGoalResponseDto
type Goal = {
    id: string;
    name: string;
    description?: string | null;
    currentAmount: number;
    targetAmount: number;
    startDate: string;
    targetDate: string;
    isCompleted: boolean;
};

function GoalCard({ goal, currency, busy, onSave, onDelete }: {
    goal: Goal;
    currency: string;
    busy: boolean;
    onSave: (goal: Goal) => Promise<boolean>;
    onDelete: () => void;
}) {
    const [add, setAdd] = useState("");
    const done = goal.currentAmount >= goal.targetAmount;
    const percent = goal.targetAmount ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const currentAmount = goal.currentAmount + Number(add);
        if (await onSave({ ...goal, currentAmount, isCompleted: currentAmount >= goal.targetAmount })) setAdd("");
    };

    return (
        <li className={card}>
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <h3 className="font-black truncate">{goal.name}</h3>
                    <p className="text-xs text-[var(--sf-muted)]">By {goal.targetDate}</p>
                </div>
                <DeleteButton name={goal.name} onDelete={onDelete} />
            </div>
            {goal.description && <p className="mt-2 text-sm text-[var(--sf-muted)]">{goal.description}</p>}
            <div
                role="progressbar"
                aria-label={`${goal.name} progress`}
                aria-valuenow={Math.round(percent)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-4 h-2.5 rounded-full bg-[var(--sf-surface-2)] overflow-hidden"
            >
                <div className="h-full rounded-full transition-[width] duration-700 [background:var(--theme-gradient)]" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-3 text-sm text-[var(--sf-muted)]">
                {money(goal.currentAmount, currency)} of {money(goal.targetAmount, currency)}
            </p>
            {done ? (
                <p className="mt-3 font-bold text-[var(--accent)]">Goal reached 🎉</p>
            ) : (
                <form onSubmit={submit} className="mt-3 flex gap-2">
                    <input className={input} type="number" min="0.01" step="0.01" required placeholder="Amount" aria-label={`Add to ${goal.name}`} value={add} onChange={(e) => setAdd(e.target.value)} />
                    <button className={button} disabled={busy}>Add</button>
                </form>
            )}
        </li>
    );
}

export default function SavingsGoals({ currency, onError }: { currency: string; onError: (err: unknown) => void }) {
    const { items, missing, busy, change } = useResource<Goal>("/api/savingsgoal", onError);
    const [name, setName] = useState("");
    const [target, setTarget] = useState("");
    const [date, setDate] = useState("");

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const saved = await change("POST", {
            name: name.trim(),
            description: null,
            currentAmount: 0,
            targetAmount: Number(target),
            startDate: isoDay(),
            targetDate: date,
            isCompleted: false,
        });
        if (saved) {
            setName("");
            setTarget("");
            setDate("");
        }
    };

    if (!items) return <div className="h-32 rounded-3xl bg-[var(--sf-surface-2)] animate-pulse" />;
    if (missing) return <Note>Savings goals aren’t switched on yet. Please check back soon.</Note>;

    return (
        <div className="space-y-6">
            <form onSubmit={submit} className={`${card} grid sm:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-end`}>
                <label className="text-sm font-semibold">Goal<input className={input} required placeholder="New laptop" value={name} onChange={(e) => setName(e.target.value)} /></label>
                <label className="text-sm font-semibold">Target<input className={input} type="number" min="0.01" step="0.01" required placeholder="500000" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
                <label className="text-sm font-semibold">By<input className={input} type="date" min={isoDay()} required value={date} onChange={(e) => setDate(e.target.value)} /></label>
                <button className={button} disabled={busy}>Create goal</button>
            </form>
            {items.length ? (
                <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {items.map((g) => (
                        <GoalCard key={g.id} goal={g} currency={currency} busy={busy} onSave={(next) => change("PUT", next, g.id)} onDelete={() => void change("DELETE", undefined, g.id)} />
                    ))}
                </ul>
            ) : (
                <Note>No goals yet. Create your first one above.</Note>
            )}
        </div>
    );
}
