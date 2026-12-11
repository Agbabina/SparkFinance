import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft, Activity, LogIn, ShieldCheck, Users } from "lucide-react";
import Logo from "../components/Logo";
import { ApiError, authFetch, getCurrentUserName } from "../lib/auth";
import { isAdmin } from "../lib/admin";

gsap.registerPlugin(useGSAP);

type AdminUser = {
    id: number;
    userName: string;
    email: string;
    lastLogin: string | null;
    actionCount: number;
};

type ActivityEvent = {
    id: number;
    userName: string;
    action: string; // e.g. "Login", "Created wallet", "Created transaction"
    at: string;
};

type Overview = { users: AdminUser[]; activity: ActivityEvent[] };

const ACTION_COLORS = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#8b5cf6", "#0ea5e9"];

// Shown only until SparkFinance.Server exposes /api/admin/overview.
const DEMO: Overview = {
    users: [
        { id: 1, userName: "Agbabina", email: "admin@sparkfinance.app", lastLogin: new Date().toISOString(), actionCount: 42 },
        { id: 2, userName: "ada", email: "ada@example.com", lastLogin: new Date(Date.now() - 3600e3).toISOString(), actionCount: 17 },
        { id: 3, userName: "tunde", email: "tunde@example.com", lastLogin: new Date(Date.now() - 86400e3).toISOString(), actionCount: 9 },
    ],
    activity: [
        { id: 1, userName: "ada", action: "Login", at: new Date(Date.now() - 600e3).toISOString() },
        { id: 2, userName: "ada", action: "Created wallet", at: new Date(Date.now() - 900e3).toISOString() },
        { id: 3, userName: "tunde", action: "Created transaction", at: new Date(Date.now() - 3000e3).toISOString() },
        { id: 4, userName: "Agbabina", action: "Login", at: new Date(Date.now() - 5000e3).toISOString() },
        { id: 5, userName: "Agbabina", action: "Viewed dashboard", at: new Date(Date.now() - 6000e3).toISOString() },
    ],
};

function timeAgo(iso: string | null) {
    if (!iso) return "never";
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
}

// Counts up to its value when it appears.
function CountUp({ value }: { value: number }) {
    const ref = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        if (!ref.current) return;
        const tween = gsap.fromTo(
            ref.current,
            { textContent: 0 },
            { textContent: value, duration: 1.4, ease: "power2.out", snap: { textContent: 1 } }
        );
        return () => {
            tween.kill();
        };
    }, [value]);
    return <span ref={ref}>0</span>;
}

export default function AdminPage() {
    const rootRef = useRef<HTMLDivElement>(null);
    const userName = getCurrentUserName();
    const admin = isAdmin(userName);

    const [data, setData] = useState<Overview | null>(null);
    const [isDemo, setIsDemo] = useState(false);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        if (!admin) return;
        authFetch<Overview>("/api/admin/overview")
            .then((d) => setData(d))
            .catch((err) => {
                setLoadError(err instanceof ApiError ? err.message : "Couldn't load admin data.");
                setIsDemo(true);
                setData(DEMO);
            });
    }, [admin]);

    const stats = useMemo(() => {
        const d = data ?? { users: [], activity: [] };
        const today = new Date().toDateString();
        return {
            users: d.users.length,
            loginsToday: d.activity.filter((a) => a.action === "Login" && new Date(a.at).toDateString() === today).length,
            actions: d.users.reduce((n, u) => n + u.actionCount, 0),
        };
    }, [data]);

    // action mix for the pie chart
    const actionMix = useMemo(() => {
        const counts: Record<string, number> = {};
        (data?.activity ?? []).forEach((a) => (counts[a.action] = (counts[a.action] ?? 0) + 1));
        return Object.entries(counts).map(([name, value], i) => ({ name, value, color: ACTION_COLORS[i % ACTION_COLORS.length] }));
    }, [data]);

    const actionsPerUser = useMemo(
        () => (data?.users ?? []).map((u, i) => ({ name: u.userName, actions: u.actionCount, color: ACTION_COLORS[i % ACTION_COLORS.length] })),
        [data]
    );

    // page entrance
    useGSAP(
        () => {
            if (!data) return;
            gsap.fromTo(".admin-stat", { y: 40, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.8, stagger: 0.12, ease: "back.out(1.5)" });
            gsap.fromTo(".admin-row", { x: -90, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, stagger: 0.09, ease: "power3.out", delay: 0.3 });
            gsap.fromTo(".admin-event", { x: 120, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: "power3.out", delay: 0.4 });
            gsap.fromTo(".admin-chart", { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.15, ease: "back.out(1.3)", delay: 0.2 });
        },
        { scope: rootRef, dependencies: [data] }
    );

    // header badge pops in, banner drops down, background blobs drift
    useGSAP(
        () => {
            gsap.from(".admin-chip", { scale: 0, rotate: -25, duration: 0.7, ease: "back.out(2)", delay: 0.2 });
            gsap.from(".demo-banner", { y: -24, opacity: 0, duration: 0.6, ease: "power3.out" });
            gsap.to(".blob", { x: 40, y: 30, duration: 7, repeat: -1, yoyo: true, ease: "sine.inOut", stagger: 1.5 });
        },
        { scope: rootRef }
    );

    if (!admin) return <Navigate to="/dashboard" replace />;

    return (
        <div ref={rootRef} className="relative min-h-screen bg-slate-50 text-slate-900 overflow-hidden text-left">
            <div className="fixed inset-0 pointer-events-none">
                <div className="blob absolute -top-40 -right-32 w-[520px] h-[520px] rounded-full blur-3xl opacity-30" style={{ background: "#c4b5fd" }} />
                <div className="blob absolute bottom-[-160px] -left-24 w-[460px] h-[460px] rounded-full blur-3xl opacity-25" style={{ background: "#fbcfe8" }} />
            </div>

            <div className="relative z-10 max-w-6xl mx-auto px-6 pb-20">
                <nav className="mt-4 flex items-center justify-between px-5 py-3 rounded-2xl bg-white/75 backdrop-blur-xl border border-white shadow-lg shadow-slate-200/60">
                    <div className="flex items-center gap-3">
                        <Logo size={34} />
                        <span className="admin-chip flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                            <ShieldCheck size={14} /> Admin
                        </span>
                    </div>
                    <Link to="/dashboard" className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">
                        <ArrowLeft size={16} /> Back to dashboard
                    </Link>
                </nav>

                <header className="mt-12">
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight">Admin overview</h1>
                    <p className="mt-2 text-slate-500">Who logged in, and what they did.</p>
                </header>

                {isDemo && (
                    <div className="demo-banner mt-6 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
                        Showing demo data. {loadError || "The admin endpoint isn't available yet."}
                    </div>
                )}

                {/* stats */}
                <section className="mt-8 grid sm:grid-cols-3 gap-5">
                    {[
                        { label: "Users", value: stats.users, icon: Users, color: "#6366f1" },
                        { label: "Logins today", value: stats.loginsToday, icon: LogIn, color: "#ec4899" },
                        { label: "Actions recorded", value: stats.actions, icon: Activity, color: "#10b981" },
                    ].map(({ label, value, icon: Icon, color }) => (
                        <div key={label} className="admin-stat p-6 rounded-3xl bg-white border border-slate-100 shadow-xl shadow-slate-200/60">
                            <div className="w-11 h-11 grid place-items-center rounded-2xl" style={{ background: `${color}1a`, color }}>
                                <Icon size={20} />
                            </div>
                            <p className="mt-5 text-sm text-slate-500">{label}</p>
                            <p className="text-4xl font-black"><CountUp value={value} /></p>
                        </div>
                    ))}
                </section>

                {/* charts */}
                <section className="mt-8 grid md:grid-cols-2 gap-5">
                    <div className="admin-chart p-6 rounded-3xl bg-white border border-slate-100 shadow-xl shadow-slate-200/60">
                        <h3 className="font-black text-lg">Action mix</h3>
                        <div className="h-64 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={actionMix} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="90%" paddingAngle={3} stroke="none" animationBegin={300} animationDuration={1400}>
                                        {actionMix.map((a) => <Cell key={a.name} fill={a.color} />)}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <div className="admin-chart p-6 rounded-3xl bg-white border border-slate-100 shadow-xl shadow-slate-200/60">
                        <h3 className="font-black text-lg">Actions per user</h3>
                        <div className="h-64 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={actionsPerUser} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                                    <YAxis hide />
                                    <Tooltip cursor={{ fill: "#f1f5f9" }} />
                                    <Bar dataKey="actions" radius={[10, 10, 0, 0]} animationBegin={350} animationDuration={1300}>
                                        {actionsPerUser.map((u) => <Cell key={u.name} fill={u.color} />)}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </section>

                <div className="mt-8 grid lg:grid-cols-5 gap-5">
                    {/* users */}
                    <section className="lg:col-span-3 p-6 rounded-3xl bg-white border border-slate-100 shadow-xl shadow-slate-200/60">
                        <h3 className="font-black text-lg">Users</h3>
                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="text-left text-slate-500">
                                    <tr>
                                        <th className="py-2 font-semibold">User</th>
                                        <th className="py-2 font-semibold">Last login</th>
                                        <th className="py-2 font-semibold text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(data?.users ?? []).map((u) => (
                                        <tr key={u.id} className="admin-row border-t border-slate-100">
                                            <td className="py-3">
                                                <p className="font-bold">{u.userName}</p>
                                                <p className="text-xs text-slate-500">{u.email}</p>
                                            </td>
                                            <td className="py-3 text-slate-600">{timeAgo(u.lastLogin)}</td>
                                            <td className="py-3 text-right font-semibold">{u.actionCount}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* activity feed */}
                    <section className="lg:col-span-2 p-6 rounded-3xl bg-white border border-slate-100 shadow-xl shadow-slate-200/60">
                        <h3 className="font-black text-lg">Recent activity</h3>
                        <ul className="mt-4 space-y-3">
                            {(data?.activity ?? []).map((a) => (
                                <li key={a.id} className="admin-event flex items-start gap-3 p-3 rounded-2xl bg-slate-50">
                                    <span className="mt-1 w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                                    <div className="flex-1">
                                        <p className="text-sm">
                                            <span className="font-bold">{a.userName}</span> · {a.action}
                                        </p>
                                        <p className="text-xs text-slate-500">{timeAgo(a.at)}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </div>
        </div>
    );
}
