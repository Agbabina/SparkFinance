import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
    ArrowDownRight, ArrowUpRight, LogOut, Moon, Plus, Scale, Settings2,
    Sun, Target, TrendingDown, TrendingUp, Wallet as WalletIcon,
} from "lucide-react";
import {
    Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
    ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import Logo, { LogoMark } from "../components/Logo";
import BudgetsPanel from "../components/BudgetsPanel";
import SavingsGoalsPanel from "../components/SavingsGoalsPanel";
import TransactionModal from "../components/TransactionModal";
import { useTheme } from "../lib/useTheme";
import { ApiError, authFetch, getCurrentUserName, logout } from "../lib/auth";
import { GRADIENT, compact, money, type Budget, type Category, type SavingsGoal, type Summary, type Tx, type Wallet } from "../lib/finance";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const PIE_COLORS = ["#f97316", "#fb7185", "#10b981", "#f59e0b", "#06b6d4", "#8b5cf6", "#64748b"];
const WALLET_TYPES = [
    { label: "Cash", icon: "💵", color: "#10b981" },
    { label: "Bank", icon: "🏦", color: "#f97316" },
    { label: "Savings", icon: "🐷", color: "#8b5cf6" },
    { label: "Other", icon: "✨", color: "#f59e0b" },
];

const STATS = [
    { key: "income", label: "Income", note: "Money in", icon: TrendingUp, color: "#10b981" },
    { key: "expenses", label: "Expenses", note: "Money out", icon: TrendingDown, color: "#fb7185" },
    { key: "estimatedBalance", label: "Net balance", note: "Income minus expenses", icon: Scale, color: "#f97316" },
] as const;

const tooltipStyle = {
    contentStyle: { borderRadius: 14, border: "none", boxShadow: "0 10px 30px -10px rgba(15,23,42,.25)" },
    labelStyle: { fontWeight: 700, color: "#1c1917" },
};

function greeting() {
    const hour = new Date().getHours();
    return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

function AnimatedNumber({ value, currency, delay = 0 }: { value: number; currency: string; delay?: number }) {
    const ref = useRef<HTMLSpanElement>(null);
    const shown = useRef(0);
    const first = useRef(true);
    useEffect(() => {
        const counter = { value: shown.current };
        const tween = gsap.to(counter, {
            value,
            duration: 1.35,
            delay: first.current ? delay : 0,
            ease: "power3.out",
            onStart: () => { first.current = false; },
            onUpdate: () => {
                shown.current = counter.value;
                if (ref.current) ref.current.textContent = money(counter.value, currency);
            },
        });
        return () => { tween.kill(); };
    }, [currency, delay, value]);
    return <span ref={ref}>{money(0, currency)}</span>;
}

function Panel({ title, subtitle, children, className = "" }: {
    title: string; subtitle?: string; children: ReactNode; className?: string;
}) {
    return (
        <section className={`dash-panel rounded-3xl border border-white bg-white/85 p-5 shadow-xl shadow-slate-200/60 backdrop-blur sm:p-6 ${className}`}>
            <header>
                <h2 className="text-lg font-black tracking-tight">{title}</h2>
                {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
            </header>
            <div className="mt-5">{children}</div>
        </section>
    );
}

function EmptyChart() {
    return <div className="grid h-full place-items-center rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">Add a transaction and your dashboard will start to bloom.</div>;
}

export default function Dashboard() {
    const navigate = useNavigate();
    const rootRef = useRef<HTMLDivElement>(null);
    const introDone = useRef(false);
    const userName = getCurrentUserName();
    const { accent, dark, setAccent, setDark } = useTheme();
    const [ready, setReady] = useState(false);
    const [summary, setSummary] = useState<Summary | null>(null);
    const [transactions, setTransactions] = useState<Tx[]>([]);
    const [wallets, setWallets] = useState<Wallet[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [budgets, setBudgets] = useState<Budget[]>([]);
    const [goals, setGoals] = useState<SavingsGoal[]>([]);
    const [error, setError] = useState("");
    const [showTransaction, setShowTransaction] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [showWalletForm, setShowWalletForm] = useState(false);
    const [walletForm, setWalletForm] = useState({ name: "", balance: "", currency: "NGN", walletType: 1 });
    const [savingWallet, setSavingWallet] = useState(false);
    const [freshId, setFreshId] = useState<string | null>(null);

    const handleAuthError = useCallback((reason: unknown) => {
        if (reason instanceof ApiError && reason.status === 401) {
            navigate("/login", { replace: true });
            return;
        }
        setError(reason instanceof Error ? reason.message : "Something went wrong. Please try again.");
    }, [navigate]);

    const refreshData = useCallback(async () => {
        try {
            const [nextSummary, nextTransactions, nextBudgets, nextGoals] = await Promise.all([
                authFetch<Summary>("/api/transaction/summary?months=6"),
                authFetch<Tx[]>("/api/transaction"),
                authFetch<Budget[]>("/api/budget"),
                authFetch<SavingsGoal[]>("/api/savings-goals"),
            ]);
            setSummary(nextSummary);
            setTransactions(nextTransactions);
            setBudgets(nextBudgets);
            setGoals(nextGoals);
        } catch (reason) {
            handleAuthError(reason);
        }
    }, [handleAuthError]);

    const loadAll = useCallback(async () => {
        try {
            const [nextSummary, nextTransactions, nextWallets, nextCategories, nextBudgets, nextGoals] = await Promise.all([
                authFetch<Summary>("/api/transaction/summary?months=6"),
                authFetch<Tx[]>("/api/transaction"),
                authFetch<Wallet[]>("/api/wallet"),
                authFetch<Category[]>("/api/category"),
                authFetch<Budget[]>("/api/budget"),
                authFetch<SavingsGoal[]>("/api/savings-goals"),
            ]);
            setSummary(nextSummary);
            setTransactions(nextTransactions);
            setWallets(nextWallets);
            setCategories(nextCategories);
            setBudgets(nextBudgets);
            setGoals(nextGoals);
        } catch (reason) {
            handleAuthError(reason);
        } finally {
            setReady(true);
        }
    }, [handleAuthError]);

    // The effect starts a network read; its state updates happen after the awaited responses.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { void loadAll(); }, [loadAll]);

    useGSAP((_, contextSafe) => {
        if (!ready) return;
        gsap.utils.toArray<HTMLElement>(".dash-blob").forEach((blob) => {
            gsap.to(blob, {
                x: "random(-110, 110)", y: "random(-90, 90)", scale: "random(.9,1.15)",
                duration: "random(8,12)", ease: "sine.inOut", repeat: -1, yoyo: true, repeatRefresh: true,
            });
        });
        const reveal = contextSafe!((element: HTMLElement, delay = 0) => {
            gsap.fromTo(element, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65, delay, ease: "power3.out" });
        });
        const timeline = gsap.timeline({
            defaults: { ease: "power3.out" },
            onComplete: () => {
                introDone.current = true;
                gsap.utils.toArray<HTMLElement>(".dash-panel").forEach((element, index) => {
                    if (element.getBoundingClientRect().top < window.innerHeight * 0.9) reveal(element, index * 0.08);
                });
            },
        });
        timeline
            .from(rootRef.current, { opacity: 0, duration: 0.35 })
            .from(".dash-nav", { y: -50, opacity: 0, duration: 0.65 }, 0.05)
            .from(".stat-card", { y: -80, rotation: "random(-4,4)", opacity: 0, duration: 0.9, stagger: 0.12, ease: "back.out(1.7)" }, 0.2)
            .from(".dash-hello", { y: 22, opacity: 0, duration: 0.6 }, "-=0.25")
            .from(".dash-sub", { y: 12, opacity: 0, duration: 0.4 }, "-=0.3")
            .from(".dash-add", { scale: 0, rotation: -100, duration: 0.55, ease: "back.out(2)" }, "-=0.2");
        ScrollTrigger.batch(".dash-panel", {
            start: "top 92%",
            once: true,
            onEnter: (elements) => {
                if (introDone.current) gsap.fromTo(elements, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 });
            },
        });
    }, { scope: rootRef, dependencies: [ready] });

    useGSAP(() => {
        if (!freshId) return;
        const row = rootRef.current?.querySelector<HTMLElement>(`[data-tx="${freshId}"]`);
        if (!row) return;
        gsap.fromTo(row, { x: 70, opacity: 0, scale: 0.96 }, { x: 0, opacity: 1, scale: 1, duration: 0.55, ease: "back.out(1.5)" });
        gsap.fromTo(".stat-card", { y: 0 }, { keyframes: { y: [-6, 0] }, duration: 0.45, stagger: 0.07 });
        setFreshId(null);
    }, { scope: rootRef, dependencies: [freshId, transactions] });

    const onLogout = () => {
        gsap.to(rootRef.current, {
            opacity: 0, duration: 0.35,
            onComplete: () => { logout(); navigate("/login", { replace: true }); },
        });
    };

    const createWallet = async (event: FormEvent) => {
        event.preventDefault();
        if (!walletForm.name.trim()) {
            setError("Give your wallet a name.");
            return;
        }
        setSavingWallet(true);
        setError("");
        try {
            await authFetch<Wallet>("/api/wallet", {
                method: "POST",
                body: JSON.stringify({
                    name: walletForm.name.trim(),
                    balance: Number(walletForm.balance) || 0,
                    currency: walletForm.currency.trim().toUpperCase() || "NGN",
                    walletType: walletForm.walletType,
                }),
            });
            setWalletForm((current) => ({ name: "", balance: "", currency: current.currency, walletType: 1 }));
            setShowWalletForm(false);
            setWallets(await authFetch<Wallet[]>("/api/wallet"));
        } catch (reason) {
            handleAuthError(reason);
        } finally {
            setSavingWallet(false);
        }
    };

    const currency = wallets[0]?.currency ?? "NGN";
    const hasTransactions = transactions.length > 0;
    const monthly = (summary?.monthly ?? []).map((month) => ({ ...month, label: month.month.split(" ")[0] }));
    const trend = monthly.reduce<{ label: string; balance: number }[]>((entries, month) => {
        const previous = entries.at(-1)?.balance ?? 0;
        entries.push({ label: month.label, balance: previous + month.income - month.expenses });
        return entries;
    }, []);
    const recent = transactions.slice(0, 6);
    const totals = wallets.reduce<Record<string, number>>((accumulator, wallet) => {
        accumulator[wallet.currency] = (accumulator[wallet.currency] ?? 0) + wallet.balance;
        return accumulator;
    }, {});

    if (!ready) {
        return (
            <div className="grid min-h-screen place-items-center bg-white">
                <div className="text-center">
                    <LogoMark size={68} className="mx-auto animate-bounce" />
                    <p className="mt-4 font-semibold text-slate-500">Getting your money picture ready…</p>
                </div>
            </div>
        );
    }

    return (
        <div ref={rootRef} className="relative min-h-screen overflow-x-clip bg-white text-left text-slate-900">
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="dash-blob absolute -right-36 -top-40 h-[500px] w-[500px] rounded-full bg-[var(--accent)] opacity-[.12] blur-3xl" />
                <div className="dash-blob absolute -bottom-40 -left-32 h-[440px] w-[440px] rounded-full bg-amber-300 opacity-[.12] blur-3xl" />
                <div className="absolute inset-0 opacity-[.18]" style={{ backgroundImage: "radial-gradient(#a8a29e 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
            </div>

            <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 sm:px-6">
                <nav className="dash-nav sticky top-3 z-30 mt-3 flex items-center justify-between rounded-2xl border border-white bg-white/80 px-4 py-3 shadow-lg shadow-slate-200/60 backdrop-blur-xl sm:px-5">
                    <Logo size={34} />
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setShowTransaction(true)} className="hidden items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 sm:flex" style={{ background: GRADIENT }}>
                            <Plus size={16} /> New transaction
                        </button>
                        <div className="relative">
                            <button type="button" onClick={() => setSettingsOpen((open) => !open)} aria-expanded={settingsOpen} aria-label="Appearance settings" className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-[var(--accent)]">
                                <Settings2 size={19} />
                            </button>
                            {settingsOpen && (
                                <div className="absolute right-0 top-12 w-64 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl">
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">App appearance</p>
                                    <p className="mt-3 text-sm font-semibold">Accent color</p>
                                    <div className="mt-2 grid grid-cols-2 gap-2">
                                        {(["orange", "purple"] as const).map((color) => (
                                            <button key={color} type="button" onClick={() => setAccent(color)} aria-pressed={accent === color} className={`rounded-xl border px-3 py-2 text-sm font-semibold capitalize ${accent === color ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-slate-200 text-slate-600"}`}>
                                                <span className={`mr-1.5 inline-block h-2.5 w-2.5 rounded-full ${color === "orange" ? "bg-orange-500" : "bg-violet-500"}`} />{color}
                                            </button>
                                        ))}
                                    </div>
                                    <button type="button" onClick={() => setDark(!dark)} className="mt-3 flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-semibold">
                                        <span className="flex items-center gap-2">{dark ? <Moon size={16} /> : <Sun size={16} />} Dark mode</span>
                                        <span className={`h-5 w-9 rounded-full p-0.5 transition ${dark ? "bg-[var(--accent)]" : "bg-slate-300"}`}><span className={`block h-4 w-4 rounded-full bg-white transition-transform ${dark ? "translate-x-4" : ""}`} /></span>
                                    </button>
                                </div>
                            )}
                        </div>
                        <button type="button" onClick={onLogout} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600">
                            <LogOut size={16} /><span className="hidden sm:inline">Log out</span>
                        </button>
                    </div>
                </nav>

                <section className="mt-8 grid gap-4 md:grid-cols-3">
                    {STATS.map((stat, index) => {
                        const Icon = stat.icon;
                        const featured = stat.key === "estimatedBalance";
                        return (
                            <article key={stat.key} className="stat-card group relative overflow-hidden rounded-3xl p-5 shadow-xl transition duration-300 hover:-translate-y-1 sm:p-6" style={featured ? { background: GRADIENT, color: "white" } : { background: "var(--card-bg)" }}>
                                <span className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-15 blur-2xl" style={{ background: featured ? "white" : stat.color }} />
                                <div className="relative flex items-center justify-between">
                                    <div>
                                        <p className={`font-semibold ${featured ? "text-white/80" : "text-slate-500"}`}>{stat.label}</p>
                                        <p className="mt-3 text-3xl font-black tracking-tight"><AnimatedNumber value={summary?.[stat.key] ?? 0} currency={currency} delay={0.65 + index * 0.12} /></p>
                                    </div>
                                    <span className="stat-icon grid h-11 w-11 place-items-center rounded-2xl" style={{ background: featured ? "rgba(255,255,255,.2)" : `${stat.color}1a`, color: featured ? "white" : stat.color }}>
                                        <Icon size={21} />
                                    </span>
                                </div>
                                <p className={`relative mt-2 text-sm ${featured ? "text-white/70" : "text-slate-400"}`}>{stat.note} · last 6 months</p>
                            </article>
                        );
                    })}
                </section>

                <header className="mt-9 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="dash-hello text-3xl font-black tracking-tight sm:text-5xl">{greeting()}, <span className="bg-gradient-to-r from-[var(--accent)] to-amber-400 bg-clip-text text-transparent">{userName || "friend"}</span>.</h1>
                        <p className="dash-sub mt-2 text-base text-slate-500 sm:text-lg">A little clarity for every dollar, naira, and big dream.</p>
                    </div>
                    <button type="button" onClick={() => setShowTransaction(true)} className="dash-add flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 sm:hidden" style={{ background: GRADIENT }}>
                        <Plus size={17} /> New transaction
                    </button>
                </header>

                {error && <div role="alert" className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

                <section className="mt-8 grid gap-5 lg:grid-cols-3">
                    <Panel title="Income vs expenses" subtitle="Last 6 months" className="lg:col-span-2">
                        <div className="h-64">
                            {!hasTransactions ? <EmptyChart /> : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={monthly} barGap={6}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={dark ? "#44403c" : "#e7e5e4"} />
                                        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: dark ? "#a8a29e" : "#78716c", fontSize: 12 }} />
                                        <YAxis tickFormatter={(value: number) => compact(value)} tickLine={false} axisLine={false} width={48} tick={{ fill: dark ? "#a8a29e" : "#78716c", fontSize: 12 }} />
                                        <Tooltip formatter={(value) => money(Number(value), currency)} {...tooltipStyle} />
                                        <Bar dataKey="income" name="Income" fill="#10b981" radius={[8, 8, 0, 0]} animationDuration={900} />
                                        <Bar dataKey="expenses" name="Expenses" fill="var(--accent)" radius={[8, 8, 0, 0]} animationBegin={180} animationDuration={900} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </Panel>

                    <Panel title="Where it went" subtitle="Expenses by category">
                        {summary?.expensesByCategory.length ? (
                            <>
                                <div className="relative h-52">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={summary.expensesByCategory} dataKey="amount" nameKey="category" innerRadius="60%" outerRadius="88%" paddingAngle={3} cornerRadius={7} animationDuration={1100}>
                                                {summary.expensesByCategory.map((category, index) => <Cell key={category.category} fill={PIE_COLORS[index % PIE_COLORS.length]} stroke="none" />)}
                                            </Pie>
                                            <Tooltip formatter={(value) => money(Number(value), currency)} {...tooltipStyle} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                                        <div><p className="text-xs text-slate-500">Total spend</p><p className="font-black">{money(summary.expenses, currency)}</p></div>
                                    </div>
                                </div>
                                <ul className="mt-3 space-y-2">
                                    {summary.expensesByCategory.slice(0, 5).map((category, index) => (
                                        <li key={category.category} className="flex items-center justify-between gap-3 text-sm">
                                            <span className="flex min-w-0 items-center gap-2 truncate"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PIE_COLORS[index % PIE_COLORS.length] }} />{category.category}</span>
                                            <span className="shrink-0 font-semibold">{money(category.amount, currency)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        ) : <div className="h-64"><EmptyChart /></div>}
                    </Panel>

                    <Panel title="Balance trend" subtitle="Running net over 6 months" className="lg:col-span-2">
                        <div className="h-56">
                            {!hasTransactions ? <EmptyChart /> : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={trend}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={dark ? "#44403c" : "#e7e5e4"} />
                                        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: dark ? "#a8a29e" : "#78716c", fontSize: 12 }} />
                                        <YAxis tickFormatter={(value: number) => compact(value)} tickLine={false} axisLine={false} width={48} tick={{ fill: dark ? "#a8a29e" : "#78716c", fontSize: 12 }} />
                                        <Tooltip formatter={(value) => money(Number(value), currency)} {...tooltipStyle} />
                                        <Line type="monotone" dataKey="balance" name="Balance" stroke="var(--accent)" strokeWidth={4} strokeLinecap="round" dot={{ r: 4, fill: dark ? "#1c1917" : "#fff", stroke: "var(--accent)", strokeWidth: 2 }} activeDot={{ r: 7, fill: "var(--accent)", stroke: "#fff", strokeWidth: 3 }} animationDuration={1300} />
                                    </LineChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </Panel>

                    <Panel title="Recent transactions" subtitle="Your latest activity">
                        {recent.length === 0 ? (
                            <div className="grid h-56 place-items-center rounded-2xl border-2 border-dashed border-slate-200 p-5 text-center">
                                <div><p className="text-sm text-slate-500">Nothing here yet.</p><button type="button" onClick={() => setShowTransaction(true)} className="mt-3 font-bold text-[var(--accent)]">Add your first one</button></div>
                            </div>
                        ) : (
                            <ul className="space-y-2">
                                {recent.map((transaction) => {
                                    const isIncome = transaction.type === 0;
                                    return (
                                        <li key={transaction.id} data-tx={transaction.id} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50/80 p-3 transition hover:bg-[var(--accent-soft)]">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${isIncome ? "bg-emerald-100 text-emerald-600" : "bg-orange-100 text-orange-600"}`}>{isIncome ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}</span>
                                                <div className="min-w-0"><p className="truncate text-sm font-semibold">{transaction.title}</p><p className="truncate text-xs text-slate-500">{transaction.category?.name ?? "Uncategorized"} · {new Date(transaction.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p></div>
                                            </div>
                                            <span className={`shrink-0 text-sm font-bold ${isIncome ? "text-emerald-600" : "text-slate-700"}`}>{isIncome ? "+" : "−"}{money(transaction.amount, currency)}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Panel>
                </section>

                <section className="dash-panel mt-5 rounded-3xl border border-white bg-white/85 p-5 shadow-xl shadow-slate-200/60 backdrop-blur sm:p-6">
                    <header className="mb-5">
                        <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Scale size={18} /></span><h2 className="text-lg font-black tracking-tight">Monthly budgets</h2></div>
                        <p className="mt-1 text-sm text-slate-500">Friendly guardrails for this month’s spending.</p>
                    </header>
                    <BudgetsPanel budgets={budgets} categories={categories} currency={currency} active={ready} onChanged={() => { void refreshData(); }} />
                </section>

                <section className="dash-panel mt-5 rounded-3xl border border-white bg-white/85 p-5 shadow-xl shadow-slate-200/60 backdrop-blur sm:p-6">
                    <header className="mb-5">
                        <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Target size={18} /></span><h2 className="text-lg font-black tracking-tight">Savings goals</h2></div>
                        <p className="mt-1 text-sm text-slate-500">Small steps. Future-you says thanks.</p>
                    </header>
                    <SavingsGoalsPanel goals={goals} currency={currency} onChanged={() => { void refreshData(); }} />
                </section>

                <section className="mt-12">
                    <div className="flex items-center justify-between gap-3">
                        <div><h2 className="text-2xl font-black tracking-tight">Your wallets</h2><p className="mt-1 text-sm text-slate-500">Everyday money, all in one place.</p></div>
                        <button type="button" onClick={() => setShowWalletForm((show) => !show)} className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5">
                            <Plus size={16} />{showWalletForm ? "Close" : "Add wallet"}
                        </button>
                    </div>
                    {Object.keys(totals).length > 0 && <div className="mt-4 flex flex-wrap gap-3">{Object.entries(totals).map(([code, amount]) => <div key={code} className="rounded-2xl bg-[var(--accent-soft)] px-4 py-2 text-sm font-bold text-[var(--accent-dark)]">All wallets · {money(amount, code)}</div>)}</div>}

                    {showWalletForm && (
                        <form onSubmit={createWallet} className="mt-5 grid gap-3 rounded-3xl border border-white bg-white/85 p-5 shadow-xl shadow-slate-200/60 backdrop-blur sm:grid-cols-2 lg:grid-cols-5">
                            <input aria-label="Wallet name" placeholder="Wallet name" value={walletForm.name} onChange={(event) => setWalletForm({ ...walletForm, name: event.target.value })} className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[var(--accent)] lg:col-span-2" />
                            <input aria-label="Starting balance" placeholder="Starting balance" type="number" step="0.01" value={walletForm.balance} onChange={(event) => setWalletForm({ ...walletForm, balance: event.target.value })} className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[var(--accent)]" />
                            <div className="flex gap-2">
                                <input aria-label="Currency" maxLength={3} value={walletForm.currency} onChange={(event) => setWalletForm({ ...walletForm, currency: event.target.value })} className="w-20 rounded-xl border border-slate-200 px-3 py-3 uppercase outline-none focus:border-[var(--accent)]" />
                                <select aria-label="Wallet type" value={walletForm.walletType} onChange={(event) => setWalletForm({ ...walletForm, walletType: Number(event.target.value) })} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[var(--accent)]">{WALLET_TYPES.map((walletType, index) => <option key={walletType.label} value={index}>{walletType.label}</option>)}</select>
                            </div>
                            <button disabled={savingWallet} className="rounded-xl px-4 py-3 font-bold text-white disabled:opacity-60" style={{ background: GRADIENT }}>{savingWallet ? "Saving…" : "Save wallet"}</button>
                        </form>
                    )}

                    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {wallets.length === 0 && !showWalletForm && (
                            <div className="sm:col-span-2 lg:col-span-3 rounded-3xl border-2 border-dashed border-orange-200 bg-white/70 p-9 text-center">
                                <WalletIcon size={34} className="mx-auto text-[var(--accent)]" />
                                <p className="mt-3 text-lg font-bold">Start with a wallet</p>
                                <p className="mt-1 text-sm text-slate-500">Add a cash or bank balance to round out your money picture.</p>
                                <button type="button" onClick={() => setShowWalletForm(true)} className="mt-4 rounded-xl px-5 py-2.5 font-bold text-white" style={{ background: GRADIENT }}>Add a wallet</button>
                            </div>
                        )}
                        {wallets.map((wallet) => {
                            const type = WALLET_TYPES[wallet.walletType] ?? WALLET_TYPES[3];
                            return (
                                <article key={wallet.id} className="group relative overflow-hidden rounded-3xl border border-white bg-white/85 p-5 shadow-xl shadow-slate-200/60 transition hover:-translate-y-1">
                                    <span className="absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-15 blur-2xl" style={{ background: type.color }} />
                                    <div className="relative flex items-center gap-3">
                                        <span className="grid h-11 w-11 place-items-center rounded-2xl text-xl" style={{ background: `${type.color}1a` }}>{type.icon}</span>
                                        <div><p className="font-bold">{wallet.name}</p><p className="text-xs text-slate-500">{type.label}</p></div>
                                    </div>
                                    <p className="relative mt-6 text-2xl font-black">{money(wallet.balance, wallet.currency)}</p>
                                    <div className="mt-4 h-1 w-12 rounded-full transition-all duration-500 group-hover:w-24" style={{ background: type.color }} />
                                </article>
                            );
                        })}
                    </div>
                </section>
            </div>

            <button type="button" onClick={() => setShowTransaction(true)} aria-label="Create transaction" className="dash-add fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full text-white shadow-2xl transition hover:scale-110 active:scale-95 sm:bottom-7 sm:right-7 sm:h-16 sm:w-16" style={{ background: GRADIENT }}>
                <span className="pointer-events-none absolute inset-0 animate-ping rounded-full opacity-20" style={{ background: GRADIENT }} />
                <Plus size={26} className="relative" />
            </button>

            {showTransaction && (
                <TransactionModal
                    categories={categories}
                    currency={currency}
                    onCategoryCreated={(category) => setCategories((current) => [...current, category].sort((a, b) => a.name.localeCompare(b.name)))}
                    onCreated={(transaction) => { setFreshId(transaction.id); void refreshData(); }}
                    onClose={() => setShowTransaction(false)}
                />
            )}
        </div>
    );
}
