import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { LogOut, Plus } from "lucide-react";
import Logo from "../components/Logo";
import { ApiError, authFetch, getCurrentUserName, logout } from "../lib/auth";

gsap.registerPlugin(useGSAP);

// Matches SparkFinance.Server WalletResponseDto. WalletType comes back as a number.
type Wallet = {
    id: number;
    name: string;
    balance: number;
    walletType: number;
    currency: string;
    createdAt: string;
};

const WALLET_TYPES = [
    { label: "Cash", icon: "💵", color: "#10b981" },
    { label: "Bank", icon: "🏦", color: "#6366f1" },
    { label: "Savings", icon: "🐷", color: "#ec4899" },
    { label: "Other", icon: "✨", color: "#f59e0b" },
];

function formatMoney(amount: number, currency: string) {
    try {
        return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD" }).format(amount);
    } catch {
        return `${amount.toLocaleString()} ${currency}`; // unknown currency code
    }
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
    const userName = getCurrentUserName();

    const [wallets, setWallets] = useState<Wallet[] | null>(null);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: "", balance: "", currency: "NGN", walletType: 1 });
    const [saving, setSaving] = useState(false);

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

    // wallet cards rise from the bottom once they've loaded
    useGSAP(
        () => {
            if (!wallets) return;
            gsap.from(".wallet-card", { y: 80, opacity: 0, duration: 0.8, stagger: 0.1, ease: "back.out(1.5)" });
            gsap.from(".dash-total", { scale: 0.9, opacity: 0, duration: 0.8, ease: "back.out(1.7)" });
        },
        { scope: rootRef, dependencies: [wallets], revertOnUpdate: true }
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
    const totals = (wallets ?? []).reduce<Record<string, number>>((acc, w) => {
        acc[w.currency] = (acc[w.currency] ?? 0) + w.balance;
        return acc;
    }, {});

    return (
        <div ref={rootRef} className="relative min-h-screen bg-white text-slate-900 overflow-hidden text-left">
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute -top-40 -right-32 w-[520px] h-[520px] rounded-full blur-3xl opacity-30" style={{ background: "#a5b4fc" }} />
                <div className="absolute bottom-[-160px] -left-24 w-[460px] h-[460px] rounded-full blur-3xl opacity-25" style={{ background: "#f9a8d4" }} />
                <div className="absolute inset-0 opacity-[0.3]" style={{ backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
            </div>

            <div className="relative z-10 max-w-6xl mx-auto px-6 pb-20">
                <nav className="dash-nav sticky top-4 z-20 mt-4 flex items-center justify-between px-5 py-3 rounded-2xl bg-white/75 backdrop-blur-xl border border-white shadow-lg shadow-slate-200/60">
                    <Logo size={34} />
                    <button
                        onClick={onLogout}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                        <LogOut size={16} /> Log out
                    </button>
                </nav>

                <header className="mt-14">
                    <h1 className="dash-hello text-4xl md:text-6xl font-black tracking-tight">
                        {greeting()},{" "}
                        <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg,#6366f1,#8b5cf6,#ec4899)" }}>
                            {userName || "friend"}
                        </span>
                        .
                    </h1>
                    <p className="dash-sub mt-3 text-lg text-slate-500">Here's where your money stands today.</p>
                </header>

                {error && (
                    <div role="alert" className="mt-6 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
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
                        ) : Object.keys(totals).length === 0 ? (
                            <p className="relative mt-2 text-4xl md:text-5xl font-black">—</p>
                        ) : (
                            <div className="relative mt-2 flex flex-wrap gap-x-8 gap-y-2">
                                {Object.entries(totals).map(([cur, amt]) => (
                                    <p key={cur} className="text-4xl md:text-5xl font-black">{formatMoney(amt, cur)}</p>
                                ))}
                            </div>
                        )}
                        <p className="relative mt-3 text-sm text-white/75">
                            Across {wallets?.length ?? 0} wallet{wallets?.length === 1 ? "" : "s"}
                        </p>
                    </div>
                </section>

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
                                className="lg:col-span-2 px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400"
                            />
                            <input
                                placeholder="Starting balance"
                                type="number"
                                step="0.01"
                                value={form.balance}
                                onChange={(e) => setForm({ ...form, balance: e.target.value })}
                                className="px-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-400"
                            />
                            <div className="flex gap-3">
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
                                className="px-4 py-3 rounded-xl text-white font-bold disabled:opacity-60"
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
            </div>
        </div>
    );
}
