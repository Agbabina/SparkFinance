import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
    ArrowLeftRight,
    LayoutDashboard,
    LogOut,
    Menu,
    PiggyBank,
    Plus,
    ShieldCheck,
    X,
    type LucideIcon,
} from "lucide-react";
import Logo from "../components/Logo";
import { ApiError, authFetch, getCurrentUserName, logout } from "../lib/auth";
import { isAdmin } from "../lib/admin";

gsap.registerPlugin(useGSAP, DrawSVGPlugin);

// Matches SparkFinance.Server WalletResponseDto. WalletType comes back as a number.
type Wallet = {
    id: number;
    name: string;
    balance: number;
    walletType: number;
    currency: string;
    createdAt: string;
};

type View = "overview" | "transactions" | "budgets";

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

// SVG shapes that get drawn on screen when the sidebar opens.
const DRAWABLE = "svg path, svg line, svg polyline, svg circle, svg rect";

function formatMoney(amount: number, currency: string) {
    try {
        return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD" }).format(amount);
    } catch {
        return `${amount.toLocaleString()} ${currency}`; // unknown currency code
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
        return () => {
            tween.kill();
        };
    }, [value]);
    return <>{formatMoney(shown, currency)}</>;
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
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: "", balance: "", currency: "NGN", walletType: 1 });
    const [saving, setSaving] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [view, setView] = useState<View>("overview");
    const [chartCurrency, setChartCurrency] = useState<string>("");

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

    useEffect(() => {
        loadWallets();
    }, [loadWallets]);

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

    // sidebar: slides in, its icons draw themselves, the overlay fades
    useGSAP(
        () => {
            if (!sidebarRef.current || !overlayRef.current) return;
            if (sidebarOpen) {
                gsap.to(overlayRef.current, { autoAlpha: 1, duration: 0.35 });
                gsap.fromTo(sidebarRef.current, { xPercent: -100 }, { xPercent: 0, duration: 0.6, ease: "power3.out" });
                gsap.fromTo(
                    ".side-item",
                    { x: -40, opacity: 0 },
                    { x: 0, opacity: 1, duration: 0.5, stagger: 0.07, delay: 0.2, ease: "power2.out" }
                );
                gsap.fromTo(
                    `.side-icon ${DRAWABLE}`,
                    { drawSVG: "0% 0%" },
                    { drawSVG: "0% 100%", duration: 0.9, stagger: 0.05, delay: 0.25, ease: "power2.inOut" }
                );
            } else {
                gsap.to(overlayRef.current, { autoAlpha: 0, duration: 0.3 });
                gsap.to(sidebarRef.current, { xPercent: -100, duration: 0.45, ease: "power3.in" });
            }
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

    // the chart card draws itself in when the overview is shown
    useGSAP(
        () => {
            if (view !== "overview") return;
            gsap.fromTo(
                ".chart-card",
                { y: 60, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.9, ease: "back.out(1.4)", delay: 0.1 }
            );
        },
        { scope: rootRef, dependencies: [view, wallets] }
    );

    // the form's inputs fall in from the side as it opens
    useGSAP(
        () => {
            if (!showForm) return;
            gsap.fromTo(
                ".form-field",
                { x: (i) => (i % 2 === 0 ? -120 : 120), opacity: 0, rotate: (i) => (i % 2 === 0 ? -6 : 6) },
                { x: 0, opacity: 1, rotate: 0, duration: 0.7, stagger: 0.08, ease: "back.out(1.4)" }
            );
        },
        { scope: rootRef, dependencies: [showForm] }
    );

    // background blobs drift forever; errors shake in
    useGSAP(
        () => {
            gsap.to(".blob", { x: 40, y: 30, duration: 7, repeat: -1, yoyo: true, ease: "sine.inOut", stagger: 1.5 });
        },
        { scope: rootRef }
    );

    useGSAP(
        () => {
            if (!error) return;
            gsap.fromTo(".error-box", { x: -12 }, { x: 0, duration: 0.7, ease: "elastic.out(1, 0.3)" });
        },
        { scope: rootRef, dependencies: [error] }
    );

    const onLogout = () => {
        gsap.to(rootRef.current, {
            opacity: 0,
            duration: 0.5,
            ease: "sine.inOut",
            onComplete: () => {
                logout();
                navigate("/login", { replace: true });
            },
        });
    };

    const onNav = (key: View | "admin") => {
        if (key === "admin") {
            navigate("/admin");
            return;
        }
        setView(key);
        setSidebarOpen(false);
    };

    const createWallet = async (e: FormEvent) => {
        e.preventDefault();
        if (!form.name.trim()) {
            setError("Give your wallet a name.");
            return;
        }
        setSaving(true);
        setError("");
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
        } catch (err) {
            handleAuthError(err);
        } finally {
            setSaving(false);
        }
    };

    // totals per currency (wallets can be in different currencies)
    const totals = useMemo(
        () =>
            (wallets ?? []).reduce<Record<string, number>>((acc, w) => {
                acc[w.currency] = (acc[w.currency] ?? 0) + w.balance;
                return acc;
            }, {}),
        [wallets]
    );

    const currencies = Object.keys(totals);
    // charts only compare wallets in one currency at a time
    const activeCurrency = currencies.includes(chartCurrency) ? chartCurrency : currencies[0] ?? "";

    const chartWallets = useMemo(
        () =>
            (wallets ?? [])
                .filter((w) => w.currency === activeCurrency && w.balance > 0)
                .map((w) => ({
                    name: w.name,
                    balance: w.balance,
                    color: WALLET_TYPES[w.walletType]?.color ?? WALLET_TYPES[3].color,
                })),
        [wallets, activeCurrency]
    );

    return (
        <div ref={rootRef} className="relative min-h-screen bg-white text-slate-900 overflow-hidden text-left">
            <div className="fixed inset-0 pointer-events-none">
                <div className="blob absolute -top-40 -right-32 w-[520px] h-[520px] rounded-full blur-3xl opacity-30" style={{ background: "#a5b4fc" }} />
                <div className="blob absolute bottom-[-160px] -left-24 w-[460px] h-[460px] rounded-full blur-3xl opacity-25" style={{ background: "#f9a8d4" }} />
                <div className="absolute inset-0 opacity-[0.3]" style={{ backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
            </div>

            {/* sidebar overlay */}
            <div
                ref={overlayRef}
                onClick={() => setSidebarOpen(false)}
                className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-sm invisible opacity-0"
                style={{ visibility: "hidden" }}
            />

            {/* sidebar */}
            <aside
                ref={sidebarRef}
                className="fixed left-0 top-0 bottom-0 z-40 w-72 max-w-[85vw] flex flex-col p-5 bg-white/90 backdrop-blur-xl border-r border-white shadow-2xl shadow-slate-300/50"
                style={{ transform: "translateX(-100%)", visibility: sidebarOpen ? "visible" : "hidden" }}
                aria-hidden={!sidebarOpen}
            >
                <div className="flex items-center justify-between">
                    <Logo size={34} />
                    <button onClick={() => setSidebarOpen(false)} className="p-2 rounded-xl hover:bg-slate-100" aria-label="Close menu">
                        <X size={18} />
                    </button>
                </div>

                <nav className="mt-10 flex flex-col gap-2">
                    {NAV.filter((n) => !n.adminOnly || admin).map(({ key, label, icon: Icon }) => (
                        <button
                            key={key}
                            onClick={() => onNav(key)}
                            className={`side-item flex items-center gap-3 px-4 py-3 rounded-2xl text-left font-semibold transition-colors ${
                                view === key ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
                            }`}
                        >
                            <span className="side-icon grid place-items-center w-6">
                                <Icon size={20} strokeWidth={2} />
                            </span>
                            {label}
                        </button>
                    ))}
                </nav>

                <button
                    onClick={onLogout}
                    className="side-item mt-auto flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                    <span className="side-icon grid place-items-center w-6">
                        <LogOut size={20} />
                    </span>
                    Log out
                </button>
            </aside>

            <div className="relative z-10 max-w-6xl mx-auto px-6 pb-20">
                <nav className="dash-nav sticky top-4 z-20 mt-4 flex items-center justify-between px-5 py-3 rounded-2xl bg-white/75 backdrop-blur-xl border border-white shadow-lg shadow-slate-200/60">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="p-2 rounded-xl hover:bg-slate-100 transition-colors"
                            aria-label="Open menu"
                        >
                            <Menu size={20} />
                        </button>
                        <Logo size={34} />
                    </div>
                    <span className="hidden sm:block text-sm font-semibold text-slate-500">{userName}</span>
                </nav>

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
                            <div role="alert" className="error-box mt-6 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                                {error}
                            </div>
                        )}

                        {/* totals */}
                        <section className="mt-10">
                            <div
                                className="dash-total relative overflow-hidden rounded-[2rem] p-8 text-white shadow-2xl shadow-indigo-300/50"
                                style={{ background: "linear-gradient(135deg,#6366f1 0%,#8b5cf6 45%,#ec4899 100%)" }}
                            >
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
                                <p className="relative mt-3 text-sm text-white/75">
                                    Across {wallets?.length ?? 0} wallet{wallets?.length === 1 ? "" : "s"}
                                </p>
                            </div>
                        </section>

                        {/* charts */}
                        {wallets && chartWallets.length > 0 && (
                            <section className="chart-card mt-10 grid md:grid-cols-2 gap-5">
                                <div className="p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                    <div className="flex items-center justify-between gap-3">
                                        <h3 className="font-black text-lg">Share of balance</h3>
                                        {currencies.length > 1 && (
                                            <select
                                                value={activeCurrency}
                                                onChange={(e) => setChartCurrency(e.target.value)}
                                                className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm bg-white outline-none"
                                            >
                                                {currencies.map((c) => <option key={c}>{c}</option>)}
                                            </select>
                                        )}
                                    </div>
                                    <div className="h-64 mt-4">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={chartWallets}
                                                    dataKey="balance"
                                                    nameKey="name"
                                                    innerRadius="55%"
                                                    outerRadius="90%"
                                                    paddingAngle={3}
                                                    isAnimationActive
                                                    animationBegin={250}
                                                    animationDuration={1400}
                                                    stroke="none"
                                                >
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

                        {/* wallets */}
                        <section className="mt-12">
                            <div className="flex items-center justify-between">
                                <h2 className="text-2xl font-black tracking-tight">Your wallets</h2>
                                <button
                                    onClick={() => setShowForm((s) => !s)}
                                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold shadow-lg hover:-translate-y-0.5 transition-transform"
                                >
                                    <Plus size={16} /> {showForm ? "Close" : "Add wallet"}
                                </button>
                            </div>

                            {showForm && (
                                <form onSubmit={createWallet} className="mt-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 p-5 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60">
                                    <input
                                        placeholder="Wallet name"
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                        className="form-field lg:col-span-2 px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400"
                                    />
                                    <input
                                        placeholder="Starting balance"
                                        type="number"
                                        step="0.01"
                                        value={form.balance}
                                        onChange={(e) => setForm({ ...form, balance: e.target.value })}
                                        className="form-field px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400"
                                    />
                                    <div className="form-field flex gap-3">
                                        <input
                                            placeholder="NGN"
                                            maxLength={3}
                                            value={form.currency}
                                            onChange={(e) => setForm({ ...form, currency: e.target.value })}
                                            className="w-20 px-3 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400 uppercase"
                                        />
                                        <select
                                            value={form.walletType}
                                            onChange={(e) => setForm({ ...form, walletType: Number(e.target.value) })}
                                            className="flex-1 px-3 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400 bg-white"
                                        >
                                            {WALLET_TYPES.map((t, i) => (
                                                <option key={t.label} value={i}>{t.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <button
                                        disabled={saving}
                                        className="form-field px-4 py-3 rounded-xl text-white font-bold disabled:opacity-60"
                                        style={{ background: "linear-gradient(135deg,#6366f1,#ec4899)" }}
                                    >
                                        {saving ? "Saving…" : "Save wallet"}
                                    </button>
                                </form>
                            )}

                            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                {wallets === null &&
                                    [0, 1, 2].map((i) => (
                                        <div key={i} className="h-40 rounded-3xl bg-slate-100 animate-pulse" />
                                    ))}

                                {wallets?.length === 0 && !showForm && (
                                    <div className="wallet-card sm:col-span-2 lg:col-span-3 p-10 rounded-3xl border-2 border-dashed border-indigo-200 bg-white/70 text-center">
                                        <p className="text-4xl">👛</p>
                                        <p className="mt-3 text-xl font-bold">No wallets yet</p>
                                        <p className="mt-1 text-slate-500">Add your first wallet to start tracking your money.</p>
                                        <button
                                            onClick={() => setShowForm(true)}
                                            className="mt-5 px-6 py-3 rounded-2xl text-white font-bold shadow-lg shadow-indigo-500/30"
                                            style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6,#ec4899)" }}
                                        >
                                            Add a wallet
                                        </button>
                                    </div>
                                )}

                                {wallets?.map((w) => {
                                    const type = WALLET_TYPES[w.walletType] ?? WALLET_TYPES[3];
                                    return (
                                        <div
                                            key={w.id}
                                            className="wallet-card group relative overflow-hidden p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60 hover:-translate-y-1 transition-transform duration-300"
                                        >
                                            <div
                                                className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"
                                                style={{ background: type.color }}
                                            />
                                            <div className="flex items-center gap-3">
                                                <span className="w-11 h-11 grid place-items-center rounded-2xl text-xl" style={{ background: `${type.color}1a` }}>
                                                    {type.icon}
                                                </span>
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

                {view !== "overview" && (
                    <div className="mt-14 p-10 rounded-3xl border-2 border-dashed border-indigo-200 bg-white/70 text-center">
                        <p className="text-4xl">{view === "transactions" ? "🔁" : "🎯"}</p>
                        <p className="mt-3 text-xl font-bold capitalize">{view} is coming soon</p>
                        <p className="mt-1 text-slate-500">This section is being built next.</p>
                        <button onClick={() => setView("overview")} className="mt-5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold">
                            Back to overview
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
