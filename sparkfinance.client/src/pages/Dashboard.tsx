import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, LayoutDashboard, LogOut, Menu, PiggyBank, Target, Wallet as WalletIcon, ShieldCheck, Trash2, X } from "lucide-react";
import Logo from "../components/Logo";
import ThemeSwitch from "../components/ThemeSwitch";
import QuickEntry from "../components/QuickEntry";
import Analytics, { Budgets } from "../components/Analytics";
import Segmented from "../components/Segmented";
import SavingsGoals from "../components/SavingsGoals";
import SafeToSpend from "../components/SafeToSpend";
import { ApiError, authFetch, getCurrentUserName, logout } from "../lib/auth";
import { isAdmin } from "../lib/admin";
import { INCOME, WALLET_KINDS, money, type Budget, type Category, type Transaction, type Wallet } from "../lib/finance";

gsap.registerPlugin(useGSAP);

type View = "overview" | "transactions" | "budgets" | "goals" | "spend";
type Data = { wallets: Wallet[]; transactions: Transaction[]; categories: Category[]; budgets: Budget[] };

const NAV = [
    { key: "overview" as View, label: "Overview", icon: LayoutDashboard },
    { key: "transactions" as View, label: "Transactions", icon: ArrowLeftRight },
    { key: "budgets" as View, label: "Budgets", icon: PiggyBank },
    { key: "goals" as View, label: "Goals", icon: Target },
    { key: "spend" as View, label: "Spend", icon: WalletIcon },
];

function greeting() {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function History({ items, currency, onDelete }: { items: Transaction[]; currency: string; onDelete: (id: string) => void }) {
    const [filter, setFilter] = useState(-1);
    const [confirm, setConfirm] = useState("");
    const list = items.filter((t) => filter === -1 || t.type === filter);

    return (
        <div>
            <Segmented
                label="Show"
                value={filter}
                onChange={setFilter}
                options={[{ value: -1, label: "All" }, { value: 0, label: "Income" }, { value: 1, label: "Expenses" }]}
            />
            <ul className="mt-4 space-y-2">
                {list.map((t) => {
                    const income = t.type === INCOME;
                    const Arrow = income ? ArrowDownLeft : ArrowUpRight;
                    return (
                        <li key={t.id} className="group flex items-center gap-3 p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-line)] transition-transform hover:translate-x-1">
                            <span className={`grid place-items-center w-10 h-10 rounded-xl ${income ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--sf-surface-2)] text-[var(--accent)]"}`}>
                                <Arrow size={18} className="transition-transform group-hover:scale-125" />
                            </span>
                            <div className="flex-1 min-w-0">
                                <p className="font-bold truncate">{t.title}</p>
                                <p className="text-xs text-[var(--sf-muted)]">{t.category?.name} · {t.date}</p>
                            </div>
                            <p className={`font-black ${income ? "text-[var(--accent)]" : ""}`}>
                                {income ? "+" : "−"}{money(t.amount, currency)}
                            </p>
                            <button
                                type="button"
                                aria-label={confirm === t.id ? `Confirm delete ${t.title}` : `Delete ${t.title}`}
                                onClick={() => (confirm === t.id ? onDelete(t.id) : setConfirm(t.id))}
                                onBlur={() => setConfirm("")}
                                className={`p-2 rounded-xl cursor-pointer text-sm font-bold transition-colors ${confirm === t.id ? "bg-rose-500 text-white" : "text-[var(--sf-muted)] hover:text-rose-500"}`}
                            >
                                {confirm === t.id ? "Sure?" : <Trash2 size={16} />}
                            </button>
                        </li>
                    );
                })}
                {!list.length && <li className="p-8 text-center text-[var(--sf-muted)]">Nothing here yet.</li>}
            </ul>
        </div>
    );
}

export default function Dashboard() {
    const navigate = useNavigate();
    const rootRef = useRef<HTMLDivElement>(null);
    const userName = getCurrentUserName();

    const [data, setData] = useState<Data | null>(null);
    const [error, setError] = useState("");
    const [open, setOpen] = useState(false);
    const [view, setView] = useState<View>("overview");

    const onError = useCallback(
        (err: unknown) => {
            if (err instanceof ApiError && err.status === 401) navigate("/login", { replace: true });
            else setError(err instanceof Error ? err.message : "Something went wrong.");
        },
        [navigate]
    );

    const load = useCallback(async () => {
        try {
            const [wallets, transactions, categories, budgets] = await Promise.all([
                authFetch<Wallet[]>("/api/wallet"),
                authFetch<Transaction[]>("/api/transaction"),
                authFetch<Category[]>("/api/category"),
                authFetch<Budget[]>("/api/budget").catch(() => [] as Budget[]),
            ]);
            setData({ wallets, transactions, categories, budgets });
        } catch (err) {
            onError(err);
        }
    }, [onError]);

    useEffect(() => {
        void load();
    }, [load]);

    const change = async (path: string, init: RequestInit) => {
        setError("");
        try {
            await authFetch(path, init);
            await load();
        } catch (err) {
            onError(err);
        }
    };

    useGSAP(
        () => {
            gsap.from(".dash-nav", { y: -60, opacity: 0, duration: 0.8, ease: "power3.out" });
        },
        { scope: rootRef }
    );

    // the sidebar's items slide in and their icons pop each time it opens
    useGSAP(
        () => {
            if (!open) return;
            gsap.fromTo(".side-item", { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, stagger: 0.07, delay: 0.1 });
            gsap.fromTo(".side-item svg", { scale: 0, rotate: -45 }, { scale: 1, rotate: 0, duration: 0.5, stagger: 0.07, delay: 0.15, ease: "back.out(2)" });
        },
        { scope: rootRef, dependencies: [open] }
    );

    // heading letters fall in whenever you change screen
    useGSAP(
        () => {
            gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
                gsap.from(".letter", { y: -80, opacity: 0, rotate: () => gsap.utils.random(-30, 30), stagger: 0.025, duration: 0.7, ease: "bounce.out" });
            });
        },
        { scope: rootRef, dependencies: [view], revertOnUpdate: true }
    );

    const currency = data?.wallets[0]?.currency ?? "NGN";
    const title = view === "overview" ? `${greeting()}, ${userName || "friend"}.` : view === "budgets" ? "Budgets" : view === "goals" ? "Savings goals" : view === "spend" ? "Safe to spend" : "Your transactions";
    const item = "side-item flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold cursor-pointer transition-colors";

    return (
        <div ref={rootRef} className="min-h-screen bg-[var(--sf-bg)] text-[var(--sf-text)] text-left" style={{ colorScheme: "var(--sf-scheme)" }}>
            <div
                onClick={() => setOpen(false)}
                className={`fixed inset-0 z-30 bg-black/40 backdrop-blur-sm transition-all duration-300 ${open ? "" : "invisible opacity-0"}`}
            />
            <aside
                inert={!open}
                className={`fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] flex flex-col p-5 bg-[var(--sf-surface)] border-r border-[var(--sf-line)] shadow-2xl transition-transform duration-500 ease-[cubic-bezier(.3,1,.4,1)] ${open ? "" : "-translate-x-full"}`}
            >
                <div className="flex items-center justify-between">
                    <span className="[&_span_span]:!text-[var(--sf-text)]"><Logo size={34} /></span>
                    <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="p-2 rounded-xl cursor-pointer hover:bg-[var(--sf-surface-2)]">
                        <X size={18} />
                    </button>
                </div>
                <nav className="mt-10 flex flex-col gap-2">
                    {NAV.map(({ key, label, icon: Icon }) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => {
                                setView(key);
                                setOpen(false);
                            }}
                            className={`${item} ${view === key ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "hover:bg-[var(--sf-surface-2)]"}`}
                        >
                            <Icon size={20} className="text-[var(--accent)]" /> {label}
                        </button>
                    ))}
                    {isAdmin(userName) && (
                        <button type="button" onClick={() => navigate("/admin")} className={`${item} hover:bg-[var(--sf-surface-2)]`}>
                            <ShieldCheck size={20} className="text-[var(--accent)]" /> Admin
                        </button>
                    )}
                </nav>
                <button
                    type="button"
                    onClick={() => {
                        logout();
                        navigate("/login", { replace: true });
                    }}
                    className={`${item} mt-auto hover:text-rose-500`}
                >
                    <LogOut size={20} className="text-[var(--accent)]" /> Log out
                </button>
            </aside>

            <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-28 lg:pb-20">
                <nav className="dash-nav sticky top-3 z-20 mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[var(--sf-surface)]/85 backdrop-blur-xl border border-[var(--sf-line)] shadow-lg shadow-black/5">
                    <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="p-2 rounded-xl cursor-pointer hover:bg-[var(--sf-surface-2)]">
                        <Menu size={20} className="text-[var(--accent)]" />
                    </button>
                    <span className="hidden sm:block mr-auto [&_span_span]:!text-[var(--sf-text)]"><Logo size={32} /></span>
                    <span className="hidden lg:block">
                        <Segmented label="Screen" value={view} onChange={setView} options={NAV.map((n) => ({ value: n.key, label: n.label }))} />
                    </span>
                    <ThemeSwitch />
                </nav>

                <header className="mt-10 mb-8">
                    <h1 key={view} aria-label={title} className="text-3xl md:text-5xl font-black tracking-tight">
                        {title.split(" ").map((word, i) => (
                            <span key={i} aria-hidden className="inline-block whitespace-nowrap mr-[.25em]">
                                {[...word].map((c, j) => <span key={j} className="letter inline-block">{c}</span>)}
                            </span>
                        ))}
                    </h1>
                </header>

                {error && (
                    <div role="alert" className="mb-5 px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-500">
                        {error}
                    </div>
                )}

                {!data ? (
                    !error && (
                        <div className="grid sm:grid-cols-3 gap-4">
                            {[0, 1, 2].map((i) => <div key={i} className="h-32 rounded-3xl bg-[var(--sf-surface-2)] animate-pulse" />)}
                        </div>
                    )
                ) : view === "overview" ? (
                    <div className="space-y-8">
                        <QuickEntry categories={data.categories} currency={currency} onSaved={load} onError={onError} />
                        <Analytics transactions={data.transactions} wallets={data.wallets} currency={currency} />
                        {data.wallets.length > 0 && (
                            <section>
                                <h2 className="text-2xl font-black">Your wallets</h2>
                                <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {data.wallets.map((w) => (
                                        <div key={w.id} className="p-5 rounded-3xl bg-[var(--sf-surface)] border border-[var(--sf-line)] transition-transform hover:-translate-y-1">
                                            <p className="font-bold">{w.name}</p>
                                            <p className="text-xs text-[var(--sf-muted)]">{WALLET_KINDS[w.walletType] ?? "Other"} · starting balance</p>
                                            <p className="mt-3 text-2xl font-black">{money(w.balance, w.currency)}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>
                ) : view === "transactions" ? (
                    <div className="space-y-6">
                        <QuickEntry categories={data.categories} currency={currency} onSaved={load} onError={onError} />
                        <History items={data.transactions} currency={currency} onDelete={(id) => void change(`/api/transaction/${id}`, { method: "DELETE" })} />
                    </div>
                ) : view === "goals" ? (
                    <SavingsGoals currency={currency} onError={onError} />
                ) : view === "spend" ? (
                    <SafeToSpend currency={currency} onError={onError} onPaid={load} />
                ) : (
                    <Budgets
                        budgets={data.budgets}
                        transactions={data.transactions}
                        currency={currency}
                        onChange={(categoryId, limit) => void change("/api/budget", { method: "PUT", body: JSON.stringify({ categoryId, limit }) })}
                    />
                )}
            </div>

            <nav aria-label="Screens" className="lg:hidden fixed bottom-3 inset-x-3 z-20 grid grid-cols-5 p-1.5 rounded-2xl bg-[var(--sf-surface)]/90 backdrop-blur-xl border border-[var(--sf-line)] shadow-2xl">
                {NAV.map(({ key, label, icon: Icon }) => (
                    <button
                        key={key}
                        type="button"
                        aria-current={view === key ? "page" : undefined}
                        onClick={() => setView(key)}
                        className={`flex flex-col items-center gap-1 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${view === key ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--sf-muted)]"}`}
                    >
                        <Icon size={20} className={`text-[var(--accent)] transition-transform ${view === key ? "-translate-y-0.5 scale-110" : ""}`} />
                        {label}
                    </button>
                ))}
            </nav>
        </div>
    );
}
