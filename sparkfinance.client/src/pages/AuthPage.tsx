import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, PiggyBank, TrendingUp, User, Wallet, type LucideIcon } from "lucide-react";
import Logo, { LogoMark } from "../components/Logo";
import ThemeSwitch from "../components/ThemeSwitch";
import { ApiError, isAuthenticated, login, register } from "../lib/auth";

gsap.registerPlugin(useGSAP);

type Mode = "login" | "signup";
type Field = "userName" | "email" | "password";

const FIELDS: Record<Field, { label: string; type: string; icon: LucideIcon }> = {
    userName: { label: "Username", type: "text", icon: User },
    email: { label: "Email", type: "email", icon: Mail },
    password: { label: "Password", type: "password", icon: Lock },
};

const valid: Record<Field, (v: string) => boolean> = {
    userName: (v) => v.trim().length > 0,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
    password: (v) => v.length >= 6,
};

const PROBLEM: Record<Field, string> = {
    userName: "Choose a username.",
    email: "That email doesn't look right.",
    password: "Use at least 6 characters.",
};

function strength(p: string) {
    return [p.length >= 6, p.length >= 10, /[A-Z]/.test(p) && /[a-z]/.test(p), /\d|[^\w]/.test(p)].filter(Boolean).length;
}

function AuthForm({ mode }: { mode: Mode }) {
    const signup = mode === "signup";
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = (location.state as { from?: string } | null)?.from ?? "/dashboard";
    const rootRef = useRef<HTMLDivElement>(null);

    const names: Field[] = signup ? ["userName", "email", "password"] : ["userName", "password"];
    const [values, setValues] = useState({ userName: "", email: "", password: "" });
    const [tried, setTried] = useState(false);
    const [serverError, setServerError] = useState("");
    const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
    const [show, setShow] = useState(false);

    // logging in shouldn't enforce sign-up password rules
    const ok = (f: Field) => (!signup && f === "password" ? values.password.length > 0 : valid[f](values[f]));
    const done = names.filter(ok).length;

    const { contextSafe } = useGSAP(
        () => {
            gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
                gsap.timeline({ defaults: { ease: "power3.out", duration: 0.7 } })
                    .from(".letter", { yPercent: -160, opacity: 0, rotate: () => gsap.utils.random(-40, 40), stagger: 0.025, ease: "back.out(1.8)" })
                    .from(".field", { x: (i) => (i % 2 ? 160 : -160), opacity: 0, stagger: 0.1 }, "-=0.6")
                    .from(".rise", { y: 30, opacity: 0, stagger: 0.08 }, "-=0.4");
                gsap.from(".float", { y: 80, opacity: 0, scale: 0.6, stagger: 0.15, duration: 0.9, ease: "back.out(1.7)" });
                gsap.to(".bob", { y: -14, rotate: 3, duration: 2.4, repeat: -1, yoyo: true, ease: "sine.inOut", stagger: 0.5 });
            });
        },
        { scope: rootRef }
    );

    const shake = contextSafe(() => {
        gsap.fromTo(".auth-form", { x: 0 }, { keyframes: { x: [-12, 12, -8, 8, -3, 0] }, duration: 0.5 });
    });

    const celebrate = contextSafe(() => {
        gsap.timeline({ onComplete: () => navigate(redirectTo, { replace: true }) })
            .fromTo(
                ".spark",
                { x: 0, y: 0, scale: 0, opacity: 1 },
                { x: () => gsap.utils.random(-220, 220), y: () => gsap.utils.random(-260, 40), scale: () => gsap.utils.random(0.6, 1.6), opacity: 0, duration: 1, ease: "power3.out" }
            )
            .to(rootRef.current, { opacity: 0, duration: 0.3 }, "-=0.25");
    });

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (status !== "idle") return;
        setTried(true);
        setServerError("");
        if (done < names.length) return shake();

        setStatus("loading");
        try {
            if (signup) await register(values.userName.trim(), values.email.trim(), values.password);
            else await login(values.userName.trim(), values.password);
            setStatus("success");
            celebrate();
        } catch (err) {
            setStatus("idle");
            setServerError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
            shake();
        }
    };

    if (isAuthenticated() && status === "idle") return <Navigate to="/dashboard" replace />;

    const heading = signup ? "Start with a spark" : "Welcome back";
    const score = strength(values.password);

    return (
        <div ref={rootRef} className="min-h-screen grid lg:grid-cols-2 bg-[var(--sf-bg)] text-[var(--sf-text)] text-left overflow-hidden" style={{ colorScheme: "var(--sf-scheme)" }}>
            <div className="flex flex-col px-6 sm:px-12 py-6">
                <div className="flex items-center justify-between gap-3">
                    <Link to="/landing" className="[&_span_span]:!text-[var(--sf-text)]"><Logo size={34} /></Link>
                    <ThemeSwitch />
                </div>

                <div className="flex-1 flex items-center">
                    <div className="w-full max-w-md mx-auto py-10">
                        <h1 aria-label={heading} className="text-4xl sm:text-5xl font-black tracking-tight">
                            {heading.split(" ").map((word, i) => (
                                <span key={i} aria-hidden className="inline-block whitespace-nowrap mr-3">
                                    {[...word].map((c, j) => <span key={j} className="letter inline-block">{c}</span>)}
                                </span>
                            ))}
                        </h1>
                        <p className="rise mt-3 text-[var(--sf-muted)]">
                            {signup ? "Three details and you're in." : "Pick up where you left off."}
                        </p>

                        {/* progress bar fills as each field becomes valid */}
                        <div className="rise mt-6 h-1.5 rounded-full bg-[var(--sf-surface-2)] overflow-hidden">
                            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(done / names.length) * 100}%`, background: "var(--theme-gradient)" }} />
                        </div>

                        <form onSubmit={submit} noValidate className="auth-form mt-6 space-y-4">
                            {names.map((name) => {
                                const { label, type, icon: Icon } = FIELDS[name];
                                const password = name === "password";
                                const bad = tried && !ok(name);
                                return (
                                    <div key={name} className="field">
                                        <div className={`group relative flex items-center rounded-2xl bg-[var(--sf-surface)] border transition-all focus-within:shadow-[0_0_0_4px_var(--accent-soft)] ${bad ? "border-rose-400" : "border-[var(--sf-line)] focus-within:border-[var(--accent)]"}`}>
                                            <Icon size={18} className="absolute left-4 text-[var(--accent)] transition-all group-focus-within:scale-125 group-focus-within:-rotate-12" />
                                            <input
                                                id={name}
                                                type={password && show ? "text" : type}
                                                autoComplete={password ? (signup ? "new-password" : "current-password") : name === "email" ? "email" : "username"}
                                                placeholder=" "
                                                value={values[name]}
                                                onChange={(e) => {
                                                    setValues({ ...values, [name]: e.target.value });
                                                    setServerError("");
                                                }}
                                                disabled={status !== "idle"}
                                                aria-invalid={bad}
                                                className="peer w-full bg-transparent pl-11 pr-20 pt-6 pb-2 rounded-2xl outline-none"
                                            />
                                            <label htmlFor={name} className="absolute left-11 top-1.5 text-xs text-[var(--sf-muted)] pointer-events-none transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-focus:top-1.5 peer-focus:text-xs">
                                                {label}
                                            </label>
                                            <span className="absolute right-3 flex items-center gap-1">
                                                {signup && ok(name) && <Check size={18} className="text-[var(--accent)] animate-[sf-pop_.4s_ease-out]" />}
                                                {password && (
                                                    <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="p-1.5 rounded-lg cursor-pointer text-[var(--accent)]">
                                                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                                                    </button>
                                                )}
                                            </span>
                                        </div>
                                        {signup && password && values.password && (
                                            <div className="mt-2 flex gap-1.5" aria-label={`Password strength ${score} of 4`}>
                                                {[1, 2, 3, 4].map((n) => (
                                                    <span key={n} className="h-1 flex-1 rounded-full transition-colors duration-300" style={{ background: n <= score ? "var(--accent)" : "var(--sf-line)" }} />
                                                ))}
                                            </div>
                                        )}
                                        {bad && <p className="mt-1.5 text-sm text-rose-500">{signup ? PROBLEM[name] : `Enter your ${label.toLowerCase()}.`}</p>}
                                    </div>
                                );
                            })}

                            {serverError && (
                                <div role="alert" className="px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-500">{serverError}</div>
                            )}

                            <div className="rise relative">
                                {Array.from({ length: 24 }, (_, i) => (
                                    <span key={i} aria-hidden className="spark absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full scale-0 pointer-events-none" style={{ background: ["var(--accent)", "var(--accent-strong)", "var(--accent-soft)"][i % 3] }} />
                                ))}
                                <button type="submit" disabled={status !== "idle"} className="group w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-white font-bold text-lg cursor-pointer shadow-xl transition hover:-translate-y-0.5 active:scale-[.98] disabled:cursor-wait" style={{ background: status === "success" ? "var(--accent-strong)" : "var(--theme-gradient)" }}>
                                    {status === "loading" ? (
                                        <span className="w-6 h-6 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                                    ) : status === "success" ? (
                                        <><Check size={22} /> You're in</>
                                    ) : (
                                        <>{signup ? "Create account" : "Log in"} <ArrowRight size={20} className="transition-transform group-hover:translate-x-2" /></>
                                    )}
                                </button>
                            </div>
                        </form>

                        <p className="rise mt-6 text-center text-[var(--sf-muted)]">
                            {signup ? "Already have an account?" : "New to SparkFinance?"}{" "}
                            <Link to={signup ? "/login" : "/signup"} state={location.state} className="font-bold text-[var(--accent)] hover:underline">
                                {signup ? "Log in" : "Create one"}
                            </Link>
                        </p>
                    </div>
                </div>
            </div>

            <div className="hidden lg:block p-4">
                <div className="relative h-full rounded-[2.5rem] flex flex-col items-center justify-center gap-10 p-12 text-white overflow-hidden" style={{ background: "var(--theme-gradient)" }}>
                    <div className="bob"><div className="float"><LogoMark size={104} /></div></div>
                    <h2 className="float text-5xl font-black tracking-tight text-center">Money moves,<br />beautifully.</h2>
                    <div className="flex gap-4">
                        {[
                            { icon: Wallet, label: "Wallets" },
                            { icon: TrendingUp, label: "Analytics" },
                            { icon: PiggyBank, label: "Budgets" },
                        ].map(({ icon: Icon, label }) => (
                            <div key={label} className="bob">
                                <div className="float group w-28 py-5 flex flex-col items-center gap-2 rounded-3xl bg-white/15 border border-white/30 backdrop-blur-xl">
                                    <Icon size={28} className="transition-transform group-hover:scale-125 group-hover:-rotate-12" />
                                    <span className="text-sm font-semibold">{label}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <style>{`@keyframes sf-pop { 0% { transform: scale(0) } 70% { transform: scale(1.4) } 100% { transform: scale(1) } }`}</style>
        </div>
    );
}

export default function AuthPage({ mode }: { mode: Mode }) {
    // the key gives each mode a fresh form and replays the entrance
    return <AuthForm key={mode} mode={mode} />;
}
