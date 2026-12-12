import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { Activity, ArrowLeft, LogIn, Users } from "lucide-react";
import Logo from "../components/Logo";
import ThemeSwitch from "../components/ThemeSwitch";
import Segmented from "../components/Segmented";
import { authFetch, getCurrentUserName } from "../lib/auth";
import { isAdmin } from "../lib/admin";

gsap.registerPlugin(useGSAP);

type AdminUser = { id: string; userName: string; email: string; lastLogin: string | null; actionCount: number };
type Event = { id: number; userName: string; action: string; at: string };
type Overview = { users: AdminUser[]; activity: Event[] };

const card = "p-5 sm:p-6 rounded-3xl bg-[var(--sf-surface)] border border-[var(--sf-line)] shadow-xl shadow-black/5";

function ago(iso: string | null) {
    if (!iso) return "never";
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
}

export default function AdminPage() {
    const rootRef = useRef<HTMLDivElement>(null);
    const admin = isAdmin(getCurrentUserName());
    const [data, setData] = useState<Overview | null>(null);
    const [error, setError] = useState("");
    const [who, setWho] = useState("");
    const [kind, setKind] = useState("all");

    useEffect(() => {
        if (!admin) return;
        authFetch<Overview>("/api/admin/overview")
            .then(setData)
            .catch((e: unknown) => setError(e instanceof Error && e.message ? e.message : "Couldn't load admin data."));
    }, [admin]);

    useGSAP(
        () => {
            if (!data) return;
            gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
                gsap.from(".letter", { y: -90, opacity: 0, rotate: () => gsap.utils.random(-45, 45), stagger: 0.04, duration: 0.8, ease: "bounce.out" });
                gsap.from(".stat", { y: -60, opacity: 0, stagger: 0.12, delay: 0.3, duration: 0.7, ease: "back.out(1.6)" });
                gsap.from(".from-left", { x: -120, opacity: 0, stagger: 0.08, delay: 0.5, duration: 0.7, ease: "power3.out" });
                gsap.from(".from-right", { x: 120, opacity: 0, delay: 0.6, duration: 0.8, ease: "power3.out" });
            });
        },
        { scope: rootRef, dependencies: [data] }
    );

    if (!admin) return <Navigate to="/dashboard" replace />;

    const today = new Date().toDateString();
    const events = (data?.activity ?? []).filter(
        (e) => (!who || e.userName === who) && (kind === "all" || (kind === "login") === (e.action === "Login"))
    );

    return (
        <div ref={rootRef} className="min-h-screen bg-[var(--sf-bg)] text-[var(--sf-text)] text-left overflow-x-hidden" style={{ colorScheme: "var(--sf-scheme)" }}>
            <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
                <nav className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-line)]">
                    <Link to="/dashboard" className="group flex items-center gap-2 px-2 py-2 text-sm font-semibold">
                        <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" /> Dashboard
                    </Link>
                    <span className="hidden sm:block [&_span_span]:!text-[var(--sf-text)]"><Logo size={30} /></span>
                    <ThemeSwitch />
                </nav>

                <h1 aria-label="Control room" className="mt-10 text-4xl md:text-5xl font-black tracking-tight">
                    {[..."Control room"].map((c, i) => <span key={i} aria-hidden className="letter inline-block whitespace-pre">{c}</span>)}
                </h1>
                <p className="mt-2 text-[var(--sf-muted)]">Who logged in, and what they did.</p>

                {error && <div role="alert" className="mt-6 px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-500">{error}</div>}
                {!data && !error && <div className="mt-6 h-40 rounded-3xl bg-[var(--sf-surface-2)] animate-pulse" />}

                {data && (
                    <>
                        <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-4">
                            {[
                                { label: "Users", icon: Users, value: data.users.length },
                                { label: "Logins today", icon: LogIn, value: data.activity.filter((e) => e.action === "Login" && new Date(e.at).toDateString() === today).length },
                                { label: "Actions", icon: Activity, value: data.users.reduce((n, u) => n + u.actionCount, 0) },
                            ].map(({ label, icon: Icon, value }) => (
                                <div key={label} className={`stat group ${card}`}>
                                    <Icon size={22} className="text-[var(--accent)] transition-transform group-hover:scale-125 group-hover:-rotate-12" />
                                    <p className="mt-3 text-3xl font-black">{value}</p>
                                    <p className="text-xs sm:text-sm text-[var(--sf-muted)]">{label}</p>
                                </div>
                            ))}
                        </div>

                        <div className={`mt-4 ${card}`}>
                            <h2 className="font-black">Actions per user</h2>
                            <div className="h-48 mt-3">
                                <ResponsiveContainer>
                                    <BarChart data={data.users}>
                                        <XAxis dataKey="userName" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "var(--sf-muted)" }} />
                                        <Tooltip cursor={{ fill: "var(--sf-surface-2)" }} contentStyle={{ background: "var(--sf-surface)", border: "1px solid var(--sf-line)", borderRadius: 12 }} />
                                        <Bar dataKey="actionCount" name="Actions" fill="var(--accent)" radius={[8, 8, 0, 0]} maxBarSize={48} animationDuration={1300} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="mt-4 grid lg:grid-cols-5 gap-4 items-start">
                            <section className="lg:col-span-2 space-y-2">
                                <h2 className="font-black">Users (tap one to filter)</h2>
                                {data.users.map((u) => (
                                    <button
                                        key={u.id}
                                        type="button"
                                        aria-pressed={who === u.userName}
                                        onClick={() => setWho(who === u.userName ? "" : u.userName)}
                                        className={`from-left w-full flex items-center gap-3 p-3 rounded-2xl border text-left cursor-pointer transition-colors ${who === u.userName ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--sf-line)] bg-[var(--sf-surface)]"}`}
                                    >
                                        <span className="grid place-items-center w-10 h-10 rounded-full text-white font-black" style={{ background: "var(--theme-gradient)" }}>
                                            {u.userName.charAt(0).toUpperCase()}
                                        </span>
                                        <span className="flex-1 min-w-0">
                                            <span className="block font-bold truncate">{u.userName}</span>
                                            <span className="block text-xs text-[var(--sf-muted)] truncate">{u.email}</span>
                                        </span>
                                        <span className="text-xs text-[var(--sf-muted)]">{ago(u.lastLogin)}</span>
                                    </button>
                                ))}
                            </section>

                            <section className={`from-right lg:col-span-3 ${card}`}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h2 className="font-black">{who ? `${who}'s activity` : "Recent activity"}</h2>
                                    <Segmented label="Activity type" value={kind} onChange={setKind} options={[{ value: "all", label: "All" }, { value: "login", label: "Logins" }, { value: "other", label: "Actions" }]} />
                                </div>
                                <ul className="mt-4 max-h-[28rem] overflow-y-auto">
                                    {events.map((e) => (
                                        <li key={e.id} className="relative ml-2 pl-5 py-2.5 border-l border-[var(--sf-line)]">
                                            <span className="absolute -left-[5px] top-4 w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />
                                            <p className="text-sm"><b>{e.userName}</b> · {e.action}</p>
                                            <p className="text-xs text-[var(--sf-muted)]" title={new Date(e.at).toLocaleString()}>{ago(e.at)}</p>
                                        </li>
                                    ))}
                                    {!events.length && <li className="py-6 text-center text-sm text-[var(--sf-muted)]">No activity to show.</li>}
                                </ul>
                            </section>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
