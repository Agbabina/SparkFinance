import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
    ArrowLeftRight,
    LayoutDashboard,
    LogOut,
    Menu,
    PiggyBank,
    Plus,
    ShieldCheck,
    Trash2,
    X,
    type LucideIcon,
} from "lucide-react";
import Logo from "../components/Logo";
import { ApiError, authFetch, getCurrentUserName, logout } from "../lib/auth";
import { isAdmin } from "../lib/admin";

// Types matching SparkFinance.Server DTOs — works against the real ASP.NET API.
type Wallet = { id: number; name: string; balance: number; walletType: number; currency: string; createdAt: string; };
type Transaction = { id: string; title: string; amount: number; type: 0 | 1; date: string; description: string | null; categoryId: string; categoryName: string; createdAt: string; };
type Category = { id: string; name: string; type: 0 | 1; };

gsap.registerPlugin(useGSAP);

// WalletType comes back as a number (0 Cash, 1 Bank, 2 Savings, 3 Other)
const WALLET_TYPES = [
    { label: "Cash", icon: "💵", color: "#10b981" },
    { label: "Bank", icon: "🏦", color: "#6366f1" },
    { label: "Savings", icon: "🐷", color: "#ec4899" },
    { label: "Other", icon: "✨", color: "#f59e0b" },
];

const NAV: { key: View | "admin"; label: string; icon: LucideIcon; adminOnly?: boolean }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "transactions", label: "Transactions", icon: ArrowLeftRight },
    { key: "budgets", label: "Budgets", icon: PiggyBank },
    { key: "admin", label: "Admin", icon: ShieldCheck, adminOnly: true },
];

const CAT_EMOJI: Record<string, string> = {
    Salary: "💼", Freelance: "💻", Gift: "🎁",
    Groceries: "🛒", Transport: "🚕", "Food & Drink": "🍜", Rent: "🏠",
    Utilities: "💡", Entertainment: "🎬", Health: "💊", Shopping: "🛍️",
};
const catEmoji = (name: string) => CAT_EMOJI[name] ?? "💸";

type View = "overview" | "transactions" | "budgets";
type TxFilter = "all" | "income" | "expense";

function formatMoney(amount: number, currency: string) {
    try {
        return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD" }).format(amount);
    } catch {
        return `${amount.toLocaleString()} ${currency}`;
    }
}

// Counts a money amount up from 0 whenever it changes.
function CountMoney({ value, currency }: { value: number; currency: string }) {
    const [shown, setShown] = useState(0);
    useEffect(() => {
        const state = { v: 0 };
        const tween = gsap.to(state, {
            v: value,
            duration: 1.2,
            ease: "power2.out",
            onUpdate: () => setShown(state.v),
        });
        return () => { tween.kill(); };
    }, [value]);
    return <>{formatMoney(shown, currency)}</>;
}

// Heading split into letters that fall in from above (same idea as the landing hero).
function FallingHeading({ text }: { text: string }) {
    const words = text.split(" ");
    return (
        <h1 aria-label={text} className="tx-heading relative text-4xl sm:text-5xl font-black tracking-tight leading-[1.08]">
            {words.map((word, wi) => (
                <span key={wi} className="inline-block whitespace-nowrap" aria-hidden>
                    {word.split("").map((ch, ci) => (
                        <span key={ci} className="tx-fall-letter inline-block will-change-transform">{ch}</span>
                    ))}
                    {wi < words.length - 1 ? "\u00A0" : ""}
                </span>
            ))}
        </h1>
    );
}

function todayDateOnly(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function greeting() {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
}

export default function Dashboard() {
    const navigate = useNavigate();
    const rootRef = useRef<HTMLDivElement>(null);
    const sidebarRef = useRef<HTMLElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const userName = getCurrentUserName();
    const admin = isAdmin(userName);

    const [wallets, setWallets] = useState<Wallet[] | null>(null);
    const [transactions, setTransactions] = useState<Transaction[] | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: "", balance: "", currency: "NGN", walletType: 1 });
    const [saving, setSaving] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [view, setView] = useState<View>("overview");
    const [chartCurrency, setChartCurrency] = useState<string>("");

    // transactions view state
    const [txFilter, setTxFilter] = useState<TxFilter>("all");
    const [showTxForm, setShowTxForm] = useState(false);
    const [txSaving, setTxSaving] = useState(false);
    const [txForm, setTxForm] = useState({
        title: "",
        amount: "",
        type: 1 as 0 | 1, // Expense by default
        date: todayDateOnly(),
        categoryId: "",
        description: "",
    });

    const handleAuthError = useCallback((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) {
            navigate("/login", { replace: true });
            return;
        }
        setError(err instanceof Error ? err.message : "Something went wrong.");
    }, [navigate]);

    const loadWallets = useCallback(async () => {
        try {
            setWallets(await authFetch<Wallet[]>("/api/wallet"));
        } catch (err) {
            handleAuthError(err);
            setWallets([]);
        }
    }, [handleAuthError]);

    const loadTransactions = useCallback(async () => {
        try {
            setTransactions(await authFetch<Transaction[]>("/api/transaction"));
        } catch (err) {
            handleAuthError(err);
            setTransactions([]);
        }
    }, [handleAuthError]);

    const loadCategories = useCallback(async () => {
        try {
            setCategories(await authFetch<Category[]>("/api/category"));
        } catch {
            /* categories are nice-to-have */
        }
    }, []);

    useEffect(() => {
        loadWallets();
        loadTransactions();
        loadCategories();
    }, [loadWallets, loadTransactions, loadCategories]);

    // keep the transaction form's category in sync with its type
    useEffect(() => {
        const valid = categories.filter((c) => c.type === txForm.type);
        if (!txForm.categoryId || !valid.some((c) => c.id === txForm.categoryId)) {
            setTxForm((f) => ({ ...f, categoryId: valid[0]?.id ?? "" }));
        }
    }, [txForm.type, categories, txForm.categoryId]);

    // page entrance
    useGSAP(
        () => {
            gsap.timeline({ defaults: { ease: "power3.out" } })
                .from(rootRef.current, { opacity: 0, duration: 0.6 })
                .from(".dash-nav", { y: -60, opacity: 0, duration: 0.8 }, 0.1)
                .from(".dash-hello", { x: -80, opacity: 0, duration: 0.9 }, 0.25)
                .from(".dash-sub", { x: 80, opacity: 0, duration: 0.9 }, 0.35);
        },
        { scope: rootRef }
    );

    // sidebar position + overlay are CSS-transition-driven (robust across browsers);
    // GSAP only staggers the nav icons in for extra polish when it opens.
    useGSAP(
        () => {
            if (!sidebarOpen) return;
            gsap.fromTo(".side-item", { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, stagger: 0.07, delay: 0.15, ease: "power2.out" });
            gsap.fromTo(".side-icon", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, stagger: 0.07, delay: 0.2, ease: "back.out(2)" });
        },
        { scope: rootRef, dependencies: [sidebarOpen] }
    );

    // wallet cards rise from the bottom once they've loaded
    useGSAP(
        () => {
            if (!wallets) return;
            gsap.from(".wallet-card", { y: 80, opacity: 0, duration: 0.8, stagger: 0.1, ease: "back.out(1.5)" });
            gsap.from(".dash-total", { scale: 0.9, opacity: 0, duration: 0.8, ease: "back.out(1.7)" });
        },
        { scope: rootRef, dependencies: [wallets], revertOnUpdate: true }
    );

    useGSAP(
        () => {
            if (view !== "overview") return;
            gsap.fromTo(".chart-card", { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "back.out(1.4)", delay: 0.1 });
            gsap.fromTo(".recent-card", { x: -80, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, ease: "power3.out", delay: 0.2 });
        },
        { scope: rootRef, dependencies: [view, wallets] }
    );

    // the wallet form's inputs fall in from the side as it opens
    useGSAP(
        () => {
            if (!showForm) return;
            gsap.fromTo(".form-field", { x: (i) => (i % 2 === 0 ? -120 : 120), opacity: 0, rotate: (i) => (i % 2 === 0 ? -6 : 6) },
                { x: 0, opacity: 1, rotate: 0, duration: 0.7, stagger: 0.08, ease: "back.out(1.4)" });
        },
        { scope: rootRef, dependencies: [showForm] }
    );

    // ---------- transactions view animations ----------
    // heading letters fall; summary chips and the chart slide/glide in
    useGSAP(
        () => {
            if (view !== "transactions") return;
            const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
            tl.from(".tx-fall-letter", {
                y: () => -window.innerHeight * 0.35,
                rotation: "random(-25, 25)",
                opacity: 0,
                duration: 1,
                ease: "bounce.out",
                stagger: 0.035,
            })
                .from(".tx-sub", { y: 20, opacity: 0, duration: 0.5 }, "-=0.5")
                .from(".tx-summary", { y: 40, opacity: 0, duration: 0.6, stagger: 0.1, ease: "back.out(1.5)" }, "-=0.4")
                .from(".tx-filter", { y: 16, opacity: 0, duration: 0.4, stagger: 0.06 }, "-=0.3");
        },
        { scope: rootRef, dependencies: [view] }
    );

    // transaction rows slide in from the left, staggered, whenever the list/filter changes
    useGSAP(
        () => {
            if (view !== "transactions" || !transactions) return;
            gsap.fromTo(".tx-row", { x: -90, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: "power3.out" });
            gsap.fromTo(".tx-spend-chart", { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "back.out(1.3)" });
        },
        { scope: rootRef, dependencies: [view, transactions, txFilter] }
    );

    // the add-transaction form's fields slide in from alternating sides
    useGSAP(
        () => {
            if (!showTxForm) return;
            gsap.fromTo(".tx-field", { x: (i) => (i % 2 === 0 ? -140 : 140), opacity: 0, rotate: (i) => (i % 2 === 0 ? -5 : 5) },
                { x: 0, opacity: 1, rotate: 0, duration: 0.7, stagger: 0.09, ease: "back.out(1.4)" });
        },
        { scope: rootRef, dependencies: [showTxForm] }
    );

    // background blobs drift forever; errors shake in
    useGSAP(() => { gsap.to(".blob", { x: 40, y: 30, duration: 7, repeat: -1, yoyo: true, ease: "sine.inOut", stagger: 1.5 }); }, { scope: rootRef });
    useGSAP(
        () => { if (!error) return; gsap.fromTo(".error-box", { x: -12 }, { x: 0, duration: 0.7, ease: "elastic.out(1, 0.3)" }); },
        { scope: rootRef, dependencies: [error] }
    );

    const onLogout = () => {
        gsap.to(rootRef.current, {
            opacity: 0, duration: 0.5, ease: "sine.inOut",
            onComplete: () => { logout(); navigate("/login", { replace: true }); },
        });
    };

    const onNav = (key: View | "admin") => {
        if (key === "admin") { navigate("/admin"); return; }
        setView(key);
        setSidebarOpen(false);
    };

    /* ----------------------------- wallet form ----------------------------- */
    const createWallet = async (e: FormEvent) => {
        e.preventDefault();
        if (!form.name.trim()) { setError("Give your wallet a name."); return; }
        setSaving(true); setError("");
        try {
            await authFetch<Wallet>("/api/wallet", {
                method: "POST",
                body: JSON.stringify({
                    name: form.name.trim(),
                    balance: Number(form.balance) || 0,
                    currency: form.currency.trim().toUpperCase() || "NGN",
                    walletType: form.walletType,
                }),
            });
            setForm({ name: "", balance: "", currency: form.currency, walletType: 1 });
            setShowForm(false);
            await loadWallets();
        } catch (err) { handleAuthError(err); }
        finally { setSaving(false); }
    };

    /* -------------------------- transaction form --------------------------- */
    const createTransaction = async (e: FormEvent) => {
        e.preventDefault();
        if (!txForm.title.trim()) { setError("Give your transaction a title."); return; }
        if (!txForm.amount || Number(txForm.amount) <= 0) { setError("Enter an amount greater than zero."); return; }
        if (!txForm.categoryId) { setError("Pick a category."); return; }
        setTxSaving(true); setError("");
        try {
            await authFetch<Transaction>("/api/transaction", {
                method: "POST",
                body: JSON.stringify({
                    title: txForm.title.trim(),
                    amount: Number(txForm.amount),
                    type: txForm.type,
                    date: txForm.date,
                    description: txForm.description.trim() || null,
                    categoryId: txForm.categoryId,
                }),
            });
            setTxForm({ title: "", amount: "", type: 1, date: todayDateOnly(), categoryId: "", description: "" });
            setShowTxForm(false);
            await loadTransactions();
        } catch (err) { handleAuthError(err); }
        finally { setTxSaving(false); }
    };

    const deleteTransaction = async (id: string) => {
        try {
            await authFetch(`/api/transaction/${id}`, { method: "DELETE" });
            await loadTransactions();
        } catch (err) { handleAuthError(err); }
    };

    /* ------------------------------- derived ------------------------------- */
    const totals = useMemo(
        () => (wallets ?? []).reduce<Record<string, number>>((acc, w) => {
            acc[w.currency] = (acc[w.currency] ?? 0) + w.balance; return acc;
        }, {}),
        [wallets]
    );
    const currencies = Object.keys(totals);
    const activeCurrency = currencies.includes(chartCurrency) ? chartCurrency : currencies[0] ?? "";

    const chartWallets = useMemo(
        () => (wallets ?? [])
            .filter((w) => w.currency === activeCurrency && w.balance > 0)
            .map((w) => ({ name: w.name, balance: w.balance, color: WALLET_TYPES[w.walletType]?.color ?? WALLET_TYPES[3].color })),
        [wallets, activeCurrency]
    );

    const txSummary = useMemo(() => {
        const list = transactions ?? [];
        const income = list.filter((t) => t.type === 0).reduce((s, t) => s + t.amount, 0);
        const expense = list.filter((t) => t.type === 1).reduce((s, t) => s + t.amount, 0);
        return { income, expense, net: income - expense, count: list.length };
    }, [transactions]);

    const filteredTx = useMemo(() => {
        const list = transactions ?? [];
        if (txFilter === "income") return list.filter((t) => t.type === 0);
        if (txFilter === "expense") return list.filter((t) => t.type === 1);
        return list;
    }, [transactions, txFilter]);

    const spendingByCategory = useMemo(() => {
        const colors = ["#ef4444", "#f59e0b", "#8b5cf6", "#ec4899", "#0ea5e9", "#10b981", "#6366f1", "#f97316"];
        const sums: Record<string, number> = {};
        (transactions ?? []).filter((t) => t.type === 1).forEach((t) => {
            sums[t.categoryName] = (sums[t.categoryName] ?? 0) + t.amount;
        });
        return Object.entries(sums)
            .map(([name, value], i) => ({ name, value, color: colors[i % colors.length] }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 8);
    }, [transactions]);

    const recentTx = useMemo(() => (transactions ?? []).slice(0, 6), [transactions]);
    const txCurrency = activeCurrency || "NGN";

    const txCategoryOptions = categories.filter((c) => c.type === txForm.type);

    return (
        <div ref={rootRef} className="relative min-h-screen bg-white text-slate-900 overflow-hidden text-left">
            <div className="fixed inset-0 pointer-events-none">
                <div className="blob absolute -top-40 -right-32 w-[520px] h-[520px] rounded-full blur-3xl opacity-30" style={{ background: "#a5b4fc" }} />
                <div className="blob absolute bottom-[-160px] -left-24 w-[460px] h-[460px] rounded-full blur-3xl opacity-25" style={{ background: "#f9a8d4" }} />
                <div className="absolute inset-0 opacity-[0.3]" style={{ backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
            </div>

            {/* sidebar overlay */}
            <div ref={overlayRef} onClick={() => setSidebarOpen(false)}
                className={`fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-sm transition-opacity duration-300 ${sidebarOpen ? "opacity-100 visible" : "opacity-0 invisible"}`} />

            {/* sidebar */}
            <aside ref={sidebarRef}
                className="fixed left-0 top-0 bottom-0 z-40 w-72 max-w-[85vw] flex flex-col p-5 bg-white/90 backdrop-blur-xl border-r border-white shadow-2xl shadow-slate-300/50"
                style={{ transform: sidebarOpen ? "translateX(0%)" : "translateX(-100%)", visibility: sidebarOpen ? "visible" : "hidden", transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }}
                aria-hidden={!sidebarOpen}>
                <div className="flex items-center justify-between">
                    <Logo size={34} />
                    <button onClick={() => setSidebarOpen(false)} className="p-2 rounded-xl hover:bg-slate-100" aria-label="Close menu"><X size={18} /></button>
                </div>
                <nav className="mt-10 flex flex-col gap-2">
                    {NAV.filter((n) => !n.adminOnly || admin).map(({ key, label, icon: Icon }) => (
                        <button key={key} onClick={() => onNav(key)}
                            className={`side-item flex items-center gap-3 px-4 py-3 rounded-2xl text-left font-semibold transition-colors ${view === key ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"}`}>
                            <span className="side-icon grid place-items-center w-6"><Icon size={20} strokeWidth={2} /></span>
                            {label}
                        </button>
                    ))}
                </nav>
                <button onClick={onLogout}
                    className="side-item mt-auto flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors">
                    <span className="side-icon grid place-items-center w-6"><LogOut size={20} /></span>
                    Log out
                </button>
            </aside>

            <div className="relative z-10 max-w-6xl mx-auto px-6 pb-20">
                <nav className="dash-nav sticky top-4 z-20 mt-4 flex items-center justify-between px-5 py-3 rounded-2xl bg-white/75 backdrop-blur-xl border border-white shadow-lg shadow-slate-200/60">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-xl hover:bg-slate-100 transition-colors" aria-label="Open menu"><Menu size={20} /></button>
                        <Logo size={34} />
                    </div>
                    <div className="flex items-center gap-3">
                        {admin && (
                            <button onClick={() => onNav("admin")} className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                                <ShieldCheck size={13} /> Admin
                            </button>
                        )}
                        <span className="hidden sm:block text-sm font-semibold text-slate-500">{userName}</span>
                    </div>
                </nav>

                {/* ================= OVERVIEW ================= */}
                {view === "overview" && (
                    <>
                        <header className="mt-14">
                            <h1 className="dash-hello text-4xl md:text-6xl font-black tracking-tight">
                                {greeting()},{" "}
                                <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg,#6366f1,#8b5cf6,#ec4899)" }}>
                                    {userName || "friend"}
                                </span>
                                .
                            </h1>
                            <p className="dash-sub mt-3 text-lg text-slate-500">Here's where your money stands today. Let's keep it growing. ✨</p>
                        </header>

                        {error && (
                            <div role="alert" className="error-box mt-6 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
                        )}

                        {/* totals */}
                        <section className="mt-10">
                            <div className="dash-total relative overflow-hidden rounded-[2rem] p-8 text-white shadow-2xl shadow-indigo-300/50"
                                style={{ background: "linear-gradient(135deg,#6366f1 0%,#8b5cf6 45%,#ec4899 100%)" }}>
                                <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/20 blur-3xl" />
                                <p className="relative text-white/80 font-medium">Total balance</p>
                                {wallets === null ? (
                                    <div className="relative mt-3 h-12 w-56 rounded-xl bg-white/20 animate-pulse" />
                                ) : currencies.length === 0 ? (
                                    <p className="relative mt-2 text-4xl md:text-5xl font-black">—</p>
                                ) : (
                                    <div className="relative mt-2 flex flex-wrap gap-x-8 gap-y-2">
                                        {Object.entries(totals).map(([cur, amt]) => (
                                            <p key={cur} className="text-4xl md:text-5xl font-black"><CountMoney value={amt} currency={cur} /></p>
                                        ))}
                                    </div>
                                )}
                                <p className="relative mt-3 text-sm text-white/75">Across {wallets?.length ?? 0} wallet{wallets?.length === 1 ? "" : "s"}</p>
                            </div>
                        </section>

                        {/* income / expense / net quick stats */}
                        <section className="mt-5 grid sm:grid-cols-3 gap-5">
                            {[
                                { label: "Total income", value: txSummary.income, color: "#10b981", icon: "📈" },
                                { label: "Total expenses", value: txSummary.expense, color: "#ef4444", icon: "📉" },
                                { label: "Net", value: txSummary.net, color: txSummary.net >= 0 ? "#6366f1" : "#f59e0b", icon: "🧮" },
                            ].map((s) => (
                                <div key={s.label} className="recent-card p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm text-slate-500">{s.label}</p>
                                        <span className="text-xl">{s.icon}</span>
                                    </div>
                                    <p className="mt-3 text-3xl font-black" style={{ color: s.color }}>
                                        <CountMoney value={s.value} currency={txCurrency} />
                                    </p>
                                </div>
                            ))}
                        </section>

                        {/* charts */}
                        {wallets && chartWallets.length > 0 && (
                            <section className="chart-card mt-10 grid md:grid-cols-2 gap-5">
                                <div className="p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                    <div className="flex items-center justify-between gap-3">
                                        <h3 className="font-black text-lg">Share of balance</h3>
                                        {currencies.length > 1 && (
                                            <select value={activeCurrency} onChange={(e) => setChartCurrency(e.target.value)}
                                                className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm bg-white outline-none">
                                                {currencies.map((c) => <option key={c}>{c}</option>)}
                                            </select>
                                        )}
                                    </div>
                                    <div className="h-64 mt-4">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie data={chartWallets} dataKey="balance" nameKey="name" innerRadius="55%" outerRadius="90%" paddingAngle={3}
                                                    isAnimationActive animationBegin={250} animationDuration={1400} stroke="none">
                                                    {chartWallets.map((w) => <Cell key={w.name} fill={w.color} />)}
                                                </Pie>
                                                <Tooltip formatter={(v) => formatMoney(Number(v), activeCurrency)} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                                <div className="p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                    <h3 className="font-black text-lg">Balance per wallet</h3>
                                    <div className="h-64 mt-4">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={chartWallets} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                                                <YAxis hide />
                                                <Tooltip formatter={(v) => formatMoney(Number(v), activeCurrency)} cursor={{ fill: "#f1f5f9" }} />
                                                <Bar dataKey="balance" radius={[10, 10, 0, 0]} isAnimationActive animationBegin={300} animationDuration={1300}>
                                                    {chartWallets.map((w) => <Cell key={w.name} fill={w.color} />)}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* recent transactions strip */}
                        <section className="recent-card mt-10 p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                            <div className="flex items-center justify-between">
                                <h3 className="font-black text-lg">Recent transactions</h3>
                                <button onClick={() => setView("transactions")} className="text-sm font-semibold text-indigo-600 hover:text-pink-500 transition-colors">
                                    View all →
                                </button>
                            </div>
                            <ul className="mt-4 divide-y divide-slate-100">
                                {recentTx.length === 0 && transactions !== null && (
                                    <li className="py-6 text-center text-slate-400">No transactions yet. Add your first one!</li>
                                )}
                                {recentTx.map((t) => (
                                    <li key={t.id} className="flex items-center gap-3 py-3">
                                        <span className="w-9 h-9 grid place-items-center rounded-xl bg-slate-100 text-lg">{catEmoji(t.categoryName)}</span>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold truncate">{t.title}</p>
                                            <p className="text-xs text-slate-500">{t.categoryName} · {t.date}</p>
                                        </div>
                                        <span className={`font-bold ${t.type === 0 ? "text-emerald-600" : "text-slate-700"}`}>
                                            {t.type === 0 ? "+" : "−"}{formatMoney(t.amount, txCurrency)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        {/* wallets */}
                        <section className="mt-12">
                            <div className="flex items-center justify-between">
                                <h2 className="text-2xl font-black tracking-tight">Your wallets</h2>
                                <button onClick={() => setShowForm((s) => !s)}
                                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold shadow-lg hover:-translate-y-0.5 transition-transform">
                                    <Plus size={16} /> {showForm ? "Close" : "Add wallet"}
                                </button>
                            </div>

                            {showForm && (
                                <form onSubmit={createWallet} className="mt-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 p-5 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                    <input placeholder="Wallet name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                                        className="form-field lg:col-span-2 px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400" />
                                    <input placeholder="Starting balance" type="number" step="0.01" value={form.balance}
                                        onChange={(e) => setForm({ ...form, balance: e.target.value })}
                                        className="form-field px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400" />
                                    <div className="form-field flex gap-3">
                                        <input placeholder="NGN" maxLength={3} value={form.currency}
                                            onChange={(e) => setForm({ ...form, currency: e.target.value })}
                                            className="w-20 px-3 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400 uppercase" />
                                        <select value={form.walletType} onChange={(e) => setForm({ ...form, walletType: Number(e.target.value) })}
                                            className="flex-1 px-3 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400 bg-white">
                                            {WALLET_TYPES.map((t, i) => (<option key={t.label} value={i}>{t.label}</option>))}
                                        </select>
                                    </div>
                                    <button disabled={saving} className="form-field px-4 py-3 rounded-xl text-white font-bold disabled:opacity-60"
                                        style={{ background: "linear-gradient(135deg,#6366f1,#ec4899)" }}>
                                        {saving ? "Saving…" : "Save wallet"}
                                    </button>
                                </form>
                            )}

                            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                {wallets === null && [0, 1, 2].map((i) => (<div key={i} className="h-40 rounded-3xl bg-slate-100 animate-pulse" />))}

                                {wallets?.length === 0 && !showForm && (
                                    <div className="wallet-card sm:col-span-2 lg:col-span-3 p-10 rounded-3xl border-2 border-dashed border-indigo-200 bg-white/70 text-center">
                                        <p className="text-4xl">👛</p>
                                        <p className="mt-3 text-xl font-bold">No wallets yet</p>
                                        <p className="mt-1 text-slate-500">Add your first wallet to start tracking your money.</p>
                                        <button onClick={() => setShowForm(true)}
                                            className="mt-5 px-6 py-3 rounded-2xl text-white font-bold shadow-lg shadow-indigo-500/30"
                                            style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6,#ec4899)" }}>
                                            Add a wallet
                                        </button>
                                    </div>
                                )}

                                {wallets?.map((w) => {
                                    const type = WALLET_TYPES[w.walletType] ?? WALLET_TYPES[3];
                                    return (
                                        <div key={w.id}
                                            className="wallet-card group relative overflow-hidden p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60 hover:-translate-y-1 transition-transform duration-300">
                                            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"
                                                style={{ background: type.color }} />
                                            <div className="flex items-center gap-3">
                                                <span className="w-11 h-11 grid place-items-center rounded-2xl text-xl" style={{ background: `${type.color}1a` }}>{type.icon}</span>
                                                <div>
                                                    <p className="font-bold">{w.name}</p>
                                                    <p className="text-xs text-slate-500">{type.label}</p>
                                                </div>
                                            </div>
                                            <p className="mt-6 text-3xl font-black">{formatMoney(w.balance, w.currency)}</p>
                                            <div className="mt-4 h-1 w-12 rounded-full group-hover:w-24 transition-all duration-500" style={{ background: type.color }} />
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    </>
                )}

                {/* ================= TRANSACTIONS ================= */}
                {view === "transactions" && (
                    <>
                        <header className="mt-14">
                            <FallingHeading text="Your transactions" />
                            <p className="tx-sub mt-5 text-lg text-slate-500">Every naira in and out, in one place. Add one and watch it land.</p>
                        </header>

                        {error && (
                            <div role="alert" className="error-box mt-6 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
                        )}

                        {/* summary chips */}
                        <section className="mt-8 grid sm:grid-cols-3 gap-5">
                            <div className="tx-summary p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                <p className="text-sm text-slate-500">Income</p>
                                <p className="mt-2 text-3xl font-black text-emerald-600"><CountMoney value={txSummary.income} currency={txCurrency} /></p>
                            </div>
                            <div className="tx-summary p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                <p className="text-sm text-slate-500">Expenses</p>
                                <p className="mt-2 text-3xl font-black text-rose-500"><CountMoney value={txSummary.expense} currency={txCurrency} /></p>
                            </div>
                            <div className="tx-summary p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                <p className="text-sm text-slate-500">Net</p>
                                <p className="mt-2 text-3xl font-black" style={{ color: txSummary.net >= 0 ? "#6366f1" : "#f59e0b" }}>
                                    <CountMoney value={txSummary.net} currency={txCurrency} />
                                </p>
                            </div>
                        </section>

                        {/* toolbar: add button + filters */}
                        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex gap-2 p-1 rounded-2xl bg-slate-100">
                                {(["all", "income", "expense"] as TxFilter[]).map((f) => (
                                    <button key={f} onClick={() => setTxFilter(f)}
                                        className={`tx-filter px-4 py-2 rounded-xl text-sm font-semibold capitalize transition-colors ${txFilter === f ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
                                        {f}
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setShowTxForm((s) => !s)}
                                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold shadow-lg hover:-translate-y-0.5 transition-transform">
                                <Plus size={16} /> {showTxForm ? "Close" : "Add transaction"}
                            </button>
                        </div>

                        {/* add-transaction form: fields slide in from alternating sides */}
                        {showTxForm && (
                            <form onSubmit={createTransaction} className="mt-5 grid sm:grid-cols-2 lg:grid-cols-6 gap-3 p-5 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                <input placeholder="Title (e.g. Lunch)" value={txForm.title}
                                    onChange={(e) => setTxForm({ ...txForm, title: e.target.value })}
                                    className="tx-field lg:col-span-2 px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400" />
                                <input placeholder="Amount" type="number" step="0.01" value={txForm.amount}
                                    onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                                    className="tx-field px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400" />
                                <select value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: Number(e.target.value) as 0 | 1 })}
                                    className="tx-field px-3 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400 bg-white">
                                    <option value={1}>Expense</option>
                                    <option value={0}>Income</option>
                                </select>
                                <input type="date" value={txForm.date} onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                                    className="tx-field px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400" />
                                <select value={txForm.categoryId} onChange={(e) => setTxForm({ ...txForm, categoryId: e.target.value })}
                                    className="tx-field px-3 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400 bg-white">
                                    {txCategoryOptions.length === 0 && <option value="">No categories</option>}
                                    {txCategoryOptions.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                                </select>
                                <input placeholder="Description (optional)" value={txForm.description}
                                    onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
                                    className="tx-field lg:col-span-4 px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400" />
                                <button disabled={txSaving}
                                    className="tx-field lg:col-span-2 px-4 py-3 rounded-xl text-white font-bold disabled:opacity-60"
                                    style={{ background: "linear-gradient(135deg,#6366f1,#ec4899)" }}>
                                    {txSaving ? "Saving…" : "Save transaction"}
                                </button>
                            </form>
                        )}

                        {/* spending by category chart */}
                        {spendingByCategory.length > 0 && (
                            <div className="tx-spend-chart mt-6 p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                <h3 className="font-black text-lg">Spending by category</h3>
                                <div className="h-64 mt-4">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={spendingByCategory} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                                            <XAxis type="number" hide />
                                            <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} fontSize={12} width={110} />
                                            <Tooltip formatter={(v) => formatMoney(Number(v), txCurrency)} cursor={{ fill: "#f1f5f9" }} />
                                            <Bar dataKey="value" radius={[0, 10, 10, 0]} isAnimationActive animationBegin={300} animationDuration={1200}>
                                                {spendingByCategory.map((c) => <Cell key={c.name} fill={c.color} />)}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}

                        {/* transaction list */}
                        <section className="mt-6 p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                            <div className="flex items-center justify-between">
                                <h3 className="font-black text-lg">{filteredTx.length} transaction{filteredTx.length === 1 ? "" : "s"}</h3>
                                <span className="text-xs text-slate-400">{txFilter === "all" ? "All" : txFilter}</span>
                            </div>
                            <ul className="mt-4 divide-y divide-slate-100">
                                {transactions === null && [0, 1, 2, 3].map((i) => (
                                    <li key={i} className="flex items-center gap-3 py-4">
                                        <div className="w-9 h-9 rounded-xl bg-slate-100 animate-pulse" />
                                        <div className="flex-1 space-y-2">
                                            <div className="h-3 w-32 rounded bg-slate-100 animate-pulse" />
                                            <div className="h-2.5 w-20 rounded bg-slate-100 animate-pulse" />
                                        </div>
                                        <div className="h-4 w-20 rounded bg-slate-100 animate-pulse" />
                                    </li>
                                ))}
                                {filteredTx.length === 0 && transactions !== null && (
                                    <li className="py-10 text-center">
                                        <p className="text-4xl">🧾</p>
                                        <p className="mt-3 text-lg font-bold">No transactions here yet</p>
                                        <p className="mt-1 text-slate-500">Tap “Add transaction” to log your first one.</p>
                                    </li>
                                )}
                                {filteredTx.map((t) => (
                                    <li key={t.id} className="tx-row group flex items-center gap-3 py-4">
                                        <span className="w-10 h-10 grid place-items-center rounded-xl bg-slate-100 text-lg">{catEmoji(t.categoryName)}</span>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold truncate">{t.title}</p>
                                            <p className="text-xs text-slate-500">
                                                {t.categoryName} · {t.date}
                                                {t.description ? ` · ${t.description}` : ""}
                                            </p>
                                        </div>
                                        <span className={`font-bold whitespace-nowrap ${t.type === 0 ? "text-emerald-600" : "text-slate-700"}`}>
                                            {t.type === 0 ? "+" : "−"}{formatMoney(t.amount, txCurrency)}
                                        </span>
                                        <button onClick={() => deleteTransaction(t.id)}
                                            className="opacity-0 group-hover:opacity-100 p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                                            aria-label="Delete transaction">
                                            <Trash2 size={16} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    </>
                )}

                {/* ================= BUDGETS (placeholder) ================= */}
                {view === "budgets" && (
                    <div className="mt-14 p-10 rounded-3xl border-2 border-dashed border-indigo-200 bg-white/70 text-center">
                        <p className="text-4xl">🎯</p>
                        <p className="mt-3 text-xl font-bold">Budgets are coming soon</p>
                        <p className="mt-1 text-slate-500">Set monthly limits per category and watch them fill up. On the roadmap.</p>
                        <button onClick={() => setView("overview")} className="mt-5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold">
                            Back to overview
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
