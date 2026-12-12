import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
    BookOpen, Briefcase, Bus, Check, ChevronDown, Gamepad2, Gift, HeartPulse, House, PiggyBank,
    ReceiptText, ShoppingBag, Sparkles, Store, Target, Utensils, Wallet as WalletIcon, Zap, type LucideIcon,
} from "lucide-react";
import Segmented from "./Segmented";
import { authFetch } from "../lib/auth";
import {
    CATEGORIES, EXPENSE, INCOME, WALLET_KINDS, isoDay, money, parseLine,
    type Category, type Draft, type TxType,
} from "../lib/finance";

gsap.registerPlugin(useGSAP);

const ICONS: Record<string, LucideIcon> = {
    Food: Utensils, Transport: Bus, Bills: Zap, Rent: House, Shopping: ShoppingBag, Health: HeartPulse,
    Fun: Gamepad2, Education: BookOpen, Salary: Briefcase, Freelance: Sparkles, Sales: Store, Gifts: Gift,
    "Other income": PiggyBank,
};

const EXAMPLES = ["spent 4500 on lunch yesterday", "salary 350k", "budget food 60000", "wallet GTBank 50000"];

type Edit = Partial<{ amount: number; type: TxType; category: string; date: string }>;
type Row = { key: string; line: string; draft: Draft };

export default function QuickEntry({
    categories,
    currency,
    onSaved,
    onError,
}: {
    categories: Category[];
    currency: string;
    onSaved: () => Promise<void>;
    onError: (error: unknown) => void;
}) {
    const rootRef = useRef<HTMLElement>(null);
    const [text, setText] = useState("");
    const [edits, setEdits] = useState<Record<string, Edit>>({});
    const [open, setOpen] = useState("");
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(0);

    // one preview card per non-empty line; your adjustments stick to that line
    const rows: Row[] = text.split("\n").flatMap((line, i) => {
        const draft = parseLine(line, currency);
        return draft ? [{ key: `${i}:${line}`, line, draft }] : [];
    });
    const final = (row: Row): Draft => ({ ...row.draft, ...edits[row.key] }) as Draft;
    const ready = rows.filter((r) => r.draft.kind === "wallet" || final(r).amount > 0);

    const edit = (key: string, change: Edit) => setEdits((e) => ({ ...e, [key]: { ...e[key], ...change } }));

    useGSAP(
        () => {
            gsap.fromTo(".draft-new", { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: "back.out(1.4)" });
        },
        { scope: rootRef, dependencies: [rows.length] }
    );

    const save = async () => {
        if (saving || !ready.length) return;
        setSaving(true);
        const known = [...categories];

        // reuse a category, or create it the first time it's needed
        const categoryId = async (name: string, type: TxType) => {
            let found = known.find((c) => c.type === type && c.name.toLowerCase() === name.toLowerCase());
            if (!found) {
                found = await authFetch<Category>("/api/category", { method: "POST", body: JSON.stringify({ name, type }) });
                known.push(found);
            }
            return found.id;
        };

        const done: string[] = [];
        try {
            for (const row of ready) {
                const d = final(row);
                if (d.kind === "wallet") {
                    await authFetch("/api/wallet", {
                        method: "POST",
                        body: JSON.stringify({ name: d.name, balance: d.amount, currency: d.currency, walletType: d.walletType }),
                    });
                } else if (d.kind === "budget") {
                    await authFetch("/api/budget", {
                        method: "PUT",
                        body: JSON.stringify({ categoryId: await categoryId(d.category, EXPENSE), limit: d.amount }),
                    });
                } else {
                    await authFetch("/api/transaction", {
                        method: "POST",
                        body: JSON.stringify({
                            title: d.title,
                            amount: d.amount,
                            type: d.type,
                            date: d.date,
                            description: row.line.trim(),
                            categoryId: await categoryId(d.category, d.type),
                        }),
                    });
                }
                done.push(row.line);
            }
        } catch (error) {
            onError(error);
        } finally {
            // lines that saved leave the box; anything that failed stays for another try
            setText((t) => {
                const left = [...done];
                return t.split("\n").filter((l) => {
                    const i = left.indexOf(l);
                    if (i === -1) return true;
                    left.splice(i, 1);
                    return false;
                }).join("\n");
            });
            setEdits({});
            setOpen("");
            setSaved(done.length);
            await onSaved();
            setSaving(false);
        }
    };

    return (
        <section ref={rootRef} className="p-5 sm:p-6 rounded-3xl bg-[var(--sf-surface)] border border-[var(--sf-line)] shadow-xl shadow-black/5">
            <label htmlFor="quick-entry" className="flex items-center gap-2 font-black text-lg">
                <Sparkles size={18} className="text-[var(--accent)]" /> What happened with your money?
            </label>
            <textarea
                id="quick-entry"
                value={text}
                onChange={(e) => {
                    setText(e.target.value);
                    setSaved(0);
                }}
                onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void save();
                }}
                rows={Math.min(8, Math.max(3, text.split("\n").length))}
                placeholder={`One per line, e.g.\n${EXAMPLES[0]}\n${EXAMPLES[1]}`}
                disabled={saving}
                className="mt-3 w-full resize-none rounded-2xl p-4 bg-[var(--sf-surface-2)] border border-transparent outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-soft)] placeholder:text-[var(--sf-muted)]"
            />
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                {EXAMPLES.map((x) => (
                    <button
                        key={x}
                        type="button"
                        onClick={() => setText((t) => (t.trim() ? `${t}\n${x}` : x))}
                        className="shrink-0 px-3 py-1 rounded-full text-xs font-semibold border border-[var(--sf-line)] text-[var(--sf-muted)] cursor-pointer transition hover:-translate-y-0.5 hover:text-[var(--accent)] hover:border-[var(--accent)]"
                    >
                        + {x}
                    </button>
                ))}
            </div>

            <ul className="mt-3 space-y-2">
                {rows.map((row, i) => {
                    const d = final(row);
                    const Icon = d.kind === "wallet" ? WalletIcon : d.kind === "budget" ? Target : (ICONS[d.category] ?? ReceiptText);
                    const title = d.kind === "wallet" ? d.name : d.kind === "budget" ? `${d.category} budget` : d.title;
                    const sub =
                        d.kind === "wallet" ? `New ${WALLET_KINDS[d.walletType]} wallet`
                        : d.kind === "budget" ? "Monthly limit"
                        : `${d.category} · ${d.date === isoDay() ? "Today" : d.date === isoDay(1) ? "Yesterday" : d.date}`;
                    const income = d.kind === "transaction" && d.type === INCOME;
                    const base = row.draft.amount;
                    const max = Math.max(1000, Math.ceil((base * 3) / 1000) * 1000);
                    const expanded = open === row.key;

                    return (
                        <li key={i} className="draft-new rounded-2xl border border-[var(--sf-line)] overflow-hidden">
                            <button
                                type="button"
                                aria-expanded={expanded}
                                onClick={() => setOpen(expanded ? "" : row.key)}
                                className="group w-full flex items-center gap-3 p-3 text-left cursor-pointer"
                            >
                                <span className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110">
                                    <Icon size={18} />
                                </span>
                                <span className="flex-1 min-w-0">
                                    <span className="block font-bold truncate">{title}</span>
                                    <span className="block text-xs text-[var(--sf-muted)]">{sub}</span>
                                </span>
                                <span className={`font-black ${income ? "text-[var(--accent)]" : ""}`}>
                                    {d.amount > 0 || d.kind === "wallet"
                                        ? `${income ? "+" : ""}${money(d.amount, d.kind === "wallet" ? d.currency : currency)}`
                                        : "Add an amount"}
                                </span>
                                <ChevronDown size={16} className={`text-[var(--sf-muted)] transition-transform ${expanded ? "rotate-180" : ""}`} />
                            </button>

                            <div className={`grid transition-[grid-template-rows] duration-300 ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                                <div className="overflow-hidden" inert={!expanded}>
                                    <div className="px-3 pb-3 space-y-3">
                                        <input
                                            type="range"
                                            aria-label="Amount"
                                            min={0}
                                            max={max}
                                            step={max > 100000 ? 500 : max > 10000 ? 100 : 10}
                                            value={d.amount}
                                            onChange={(e) => edit(row.key, { amount: Number(e.target.value) })}
                                            className="w-full accent-[var(--accent)]"
                                        />
                                        {d.kind === "transaction" && (
                                            <>
                                                <div className="flex flex-wrap gap-2">
                                                    <Segmented
                                                        label="Type"
                                                        value={d.type}
                                                        onChange={(type) => edit(row.key, { type, category: CATEGORIES[type][0].name })}
                                                        options={[{ value: EXPENSE, label: "Expense" }, { value: INCOME, label: "Income" }]}
                                                    />
                                                    <Segmented
                                                        label="Date"
                                                        value={d.date === isoDay(1) ? 1 : d.date === isoDay() ? 0 : -1}
                                                        onChange={(n) => n >= 0 && edit(row.key, { date: isoDay(n) })}
                                                        options={[{ value: 0, label: "Today" }, { value: 1, label: "Yesterday" }]}
                                                    />
                                                </div>
                                                <div className="flex gap-2 overflow-x-auto pb-1">
                                                    {CATEGORIES[d.type].map((c) => (
                                                        <button
                                                            key={c.name}
                                                            type="button"
                                                            aria-pressed={c.name === d.category}
                                                            onClick={() => edit(row.key, { category: c.name })}
                                                            className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition ${
                                                                c.name === d.category
                                                                    ? "bg-[var(--accent)] border-[var(--accent)] text-white scale-105"
                                                                    : "border-[var(--sf-line)] text-[var(--sf-muted)]"
                                                            }`}
                                                        >
                                                            {c.name}
                                                        </button>
                                                    ))}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>

            <div className="mt-4 flex items-center justify-between gap-3">
                <p role="status" className="text-sm text-[var(--sf-muted)]">
                    {saved > 0 ? (
                        <span className="flex items-center gap-1.5 font-semibold text-[var(--accent)]">
                            <Check size={16} /> Saved {saved}
                        </span>
                    ) : (
                        "Ctrl + Enter to save"
                    )}
                </p>
                <button
                    type="button"
                    onClick={() => void save()}
                    disabled={saving || !ready.length}
                    className="px-6 py-3 rounded-2xl text-white font-bold cursor-pointer shadow-lg transition hover:-translate-y-0.5 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                    style={{ background: "var(--theme-gradient)" }}
                >
                    {saving ? "Saving…" : `Save ${ready.length || ""}`}
                </button>
            </div>
        </section>
    );
}
