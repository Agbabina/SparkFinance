import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, LogOut, Users, Wallet, ReceiptText } from "lucide-react";
import Logo from "../components/Logo";
import { ApiError, authFetch, getCurrentUserName, logout } from "../lib/auth";

type AdminOverview = {
    totalUsers: number;
    totalWallets: number;
    totalTransactions: number;
};

const metrics = [
    { key: "totalUsers", label: "Registered users", icon: Users, tone: "bg-indigo-50 text-indigo-600" },
    { key: "totalWallets", label: "Wallets created", icon: Wallet, tone: "bg-emerald-50 text-emerald-600" },
    { key: "totalTransactions", label: "Transactions", icon: ReceiptText, tone: "bg-rose-50 text-rose-600" },
] as const;

export default function AdminDashboard() {
    const navigate = useNavigate();
    const [overview, setOverview] = useState<AdminOverview | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        authFetch<AdminOverview>("/api/admin/overview")
            .then((data) => {
                if (active) setOverview(data);
            })
            .catch((err: unknown) => {
                if (err instanceof ApiError && err.status === 401) {
                    navigate("/login", { replace: true });
                    return;
                }
                if (active) setError(err instanceof Error ? err.message : "Could not load admin overview.");
            });
        return () => {
            active = false;
        };
    }, [navigate]);

    const onLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <main className="min-h-screen bg-slate-50 text-slate-900">
            <div className="mx-auto max-w-6xl px-5 py-5 sm:px-8">
                <nav className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
                    <Logo size={34} />
                    <div className="flex items-center gap-4">
                        <span className="hidden text-sm font-medium text-slate-500 sm:inline">
                            Admin · {getCurrentUserName()}
                        </span>
                        <button
                            onClick={onLogout}
                            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                            <LogOut size={16} /> Log out
                        </button>
                    </div>
                </nav>

                <header className="mt-12 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-sm font-bold uppercase tracking-[0.16em] text-indigo-600">Administration</p>
                        <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Platform overview</h1>
                        <p className="mt-2 text-slate-500">A live snapshot of activity across SparkFinance.</p>
                    </div>
                    <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600">
                        Open my dashboard <ArrowUpRight size={16} />
                    </Link>
                </header>

                {error && (
                    <div role="alert" className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                        {error}
                    </div>
                )}

                <section aria-label="Platform metrics" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {metrics.map(({ key, label, icon: Icon, tone }) => (
                        <article key={key} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone}`}>
                                    <Icon size={20} />
                                </span>
                                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">Live</span>
                            </div>
                            <p className="mt-6 text-sm font-medium text-slate-500">{label}</p>
                            <p className="mt-1 text-4xl font-black tracking-tight">
                                {overview ? overview[key].toLocaleString() : <span aria-label="Loading" className="inline-block h-9 w-20 animate-pulse rounded-lg bg-slate-100" />}
                            </p>
                        </article>
                    ))}
                </section>
            </div>
        </main>
    );
}
