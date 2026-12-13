// Small pieces shared by the Goals and Spending screens.
import { useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";

export const card = "p-5 rounded-3xl bg-[var(--sf-surface)] border border-[var(--sf-line)]";
export const input =
    "w-full min-w-0 px-4 py-3 rounded-2xl bg-[var(--sf-surface-2)] border border-[var(--sf-line)] outline-none focus:border-[var(--accent)]";
export const button =
    "px-5 py-3 rounded-2xl font-bold text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed [background:var(--theme-gradient)]";

export function Note({ children }: { children: ReactNode }) {
    return <div className={`${card} text-center text-[var(--sf-muted)]`}>{children}</div>;
}

/** Asks "Sure?" before deleting. */
export function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
    const [sure, setSure] = useState(false);
    return (
        <button
            type="button"
            aria-label={sure ? `Confirm delete ${name}` : `Delete ${name}`}
            onClick={() => (sure ? onDelete() : setSure(true))}
            onBlur={() => setSure(false)}
            className={`p-2 rounded-xl cursor-pointer text-sm font-bold ${sure ? "bg-rose-500 text-white" : "text-[var(--sf-muted)] hover:text-rose-500"}`}
        >
            {sure ? "Sure?" : <Trash2 size={16} />}
        </button>
    );
}
