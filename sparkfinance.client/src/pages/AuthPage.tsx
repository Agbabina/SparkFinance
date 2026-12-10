import React, { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Eye, EyeOff, Lock, Mail, User, ArrowRight } from "lucide-react";
import Logo, { LogoMark } from "../components/Logo";
import { ApiError, isAuthenticated, login, register } from "../lib/auth";

gsap.registerPlugin(useGSAP);

type Mode = "login" | "signup";
type FieldName = "userName" | "email" | "password" | "confirmPassword";
type Values = Record<FieldName, string>;

const EMPTY: Values = { userName: "", email: "", password: "", confirmPassword: "" };

const COPY: Record<Mode, { heading: string; sub: string; button: string; switchText: string; switchLink: string }> = {
    signup: {
        heading: "Sign up and create your first account",
        sub: "Two minutes now, a lot less money stress later.",
        button: "Create account",
        switchText: "Already have an account?",
        switchLink: "Log in",
    },
    login: {
        heading: "Welcome back to your money",
        sub: "Log in with your username to pick up where you left off.",
        button: "Log in",
        switchText: "New to SparkFinance?",
        switchLink: "Create an account",
    },
};

const FIELDS: Record<Mode, { name: FieldName; label: string; type: string; icon: typeof User; autoComplete: string; placeholder: string }[]> = {
    signup: [
        { name: "userName", label: "Username", type: "text", icon: User, autoComplete: "username", placeholder: "e.g. amaka_o" },
        { name: "email", label: "Email", type: "email", icon: Mail, autoComplete: "email", placeholder: "you@example.com" },
        { name: "password", label: "Password", type: "password", icon: Lock, autoComplete: "new-password", placeholder: "At least 6 characters" },
        { name: "confirmPassword", label: "Confirm password", type: "password", icon: Lock, autoComplete: "new-password", placeholder: "Type it again" },
    ],
    login: [
        { name: "userName", label: "Username", type: "text", icon: User, autoComplete: "username", placeholder: "Your username" },
        { name: "password", label: "Password", type: "password", icon: Lock, autoComplete: "current-password", placeholder: "Your password" },
    ],
};

function validate(mode: Mode, v: Values): Partial<Record<FieldName, string>> {
    const errors: Partial<Record<FieldName, string>> = {};
    if (!v.userName.trim()) errors.userName = "Username is required.";
    if (!v.password) errors.password = "Password is required.";

    if (mode === "signup") {
        if (!v.email.trim()) errors.email = "Email is required.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors.email = "That email doesn't look right.";
        if (v.password && v.password.length < 6) errors.password = "Use at least 6 characters.";
        if (v.confirmPassword !== v.password) errors.confirmPassword = "Passwords don't match.";
    }
    return errors;
}

/* Heading split into letters that rise out of the line. Words never break mid-word. */
function LineFormedHeading({ text, lineRef }: { text: string; lineRef: React.RefObject<HTMLSpanElement | null> }) {
    const words = text.split(" ");
    return (
        <h1
            aria-label={text}
            className="auth-heading relative text-4xl sm:text-5xl font-black tracking-tight leading-[1.08] text-slate-900"
        >
            {words.map((word, wi) => (
                <React.Fragment key={`${text}-${wi}`}>
                    <span className="inline-block whitespace-nowrap" aria-hidden>
                        {word.split("").map((ch, ci) => (
                            <span key={ci} className="form-letter inline-block will-change-transform">
                                {ch}
                            </span>
                        ))}
                    </span>
                    {wi < words.length - 1 && " "}
                </React.Fragment>
            ))}
            <span
                ref={lineRef}
                aria-hidden
                className="absolute left-0 right-0 -bottom-4 h-[4px] rounded-full"
                style={{
                    background: "var(--accent-gradient)",
                    boxShadow: "0 0 18px color-mix(in srgb,var(--accent) 55%,transparent)",
                }}
            />
        </h1>
    );
}

export default function AuthPage({ mode }: { mode: Mode }) {
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = (location.state as { from?: string } | null)?.from ?? "/dashboard";

    const rootRef = useRef<HTMLDivElement>(null);
    const formRef = useRef<HTMLFormElement>(null);
    const lineRef = useRef<HTMLSpanElement>(null);

    const [values, setValues] = useState<Values>(EMPTY);
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
    const [serverError, setServerError] = useState("");
    const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
    const [showPassword, setShowPassword] = useState(false);
    const leaving = useRef(false);

    const copy = COPY[mode];
    const fields = FIELDS[mode];

    // fresh form whenever you switch between login and signup
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setValues(EMPTY);
        setFieldErrors({});
        setServerError("");
        setStatus("idle");
        setShowPassword(false);
        leaving.current = false;
    }, [mode]);

    /* ---------- background + brand panel: runs once ---------- */
    useGSAP(
        () => {
            gsap.utils.toArray<HTMLElement>(".auth-blob").forEach((blob) => {
                gsap.to(blob, {
                    x: "random(-180, 180)",
                    y: "random(-140, 140)",
                    scale: "random(0.85, 1.3)",
                    duration: "random(7, 11)",
                    ease: "sine.inOut",
                    repeat: -1,
                    yoyo: true,
                    repeatRefresh: true,
                });
            });

            const panel = gsap.timeline({ defaults: { ease: "power3.out" } });
            panel
                .from(".auth-panel", { x: 120, opacity: 0, duration: 1.2 })
                .from(".panel-mark", { scale: 0, rotation: -25, duration: 0.9, ease: "back.out(2)" }, "-=0.6")
                .from(".panel-text", { y: 30, opacity: 0, duration: 0.8, stagger: 0.12 }, "-=0.5")
                .from(".panel-card", { y: 60, opacity: 0, scale: 0.9, duration: 0.8, stagger: 0.15, ease: "back.out(1.6)" }, "-=0.5")
                .add(() => {
                    gsap.to(".panel-mark", { y: -12, rotation: 4, duration: 3, ease: "sine.inOut", repeat: -1, yoyo: true });
                    gsap.utils.toArray<HTMLElement>(".panel-card").forEach((card, i) => {
                        gsap.to(card, { y: i % 2 ? 10 : -10, duration: 2.6 + i * 0.5, ease: "sine.inOut", repeat: -1, yoyo: true });
                    });
                });
        },
        { scope: rootRef }
    );

    /* ---------- form intro: replays every time the mode changes ---------- */
    const { contextSafe } = useGSAP(
        () => {
            const line = lineRef.current;
            if (!line) return; // page is redirecting, nothing to animate
            const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

            tl
                .from(".auth-logo", { y: -30, opacity: 0, duration: 0.6 })
                // 1. inputs slide in from alternating sides
                .from(".auth-field", {
                    x: (i) => (i % 2 === 0 ? -180 : 180),
                    opacity: 0,
                    duration: 0.9,
                    stagger: 0.12,
                }, 0.1)
                // 2. a line shoots in from the right...
                .fromTo(line,
                    { scaleX: 0, transformOrigin: "right center" },
                    { scaleX: 1, duration: 0.8, ease: "power3.inOut" },
                    "-=0.35")
                // 3. ...and the words rise up out of it, right to left as it passes
                .from(".form-letter", {
                    y: (_i, el: HTMLElement) => line.offsetTop - (el.offsetTop + el.offsetHeight),
                    scaleY: 0,
                    opacity: 0,
                    transformOrigin: "50% 100%",
                    duration: 0.6,
                    ease: "back.out(2.2)",
                    stagger: { each: 0.022, from: "end" },
                }, "<0.2")
                // 4. the line settles into a short underline accent
                .set(line, { transformOrigin: "left center" })
                .to(line, { scaleX: 0.2, duration: 0.7, ease: "power3.inOut" })
                .from(".auth-sub", { y: 14, opacity: 0, duration: 0.5 }, "<")
                .from(".auth-submit", { y: 30, opacity: 0, scale: 0.92, duration: 0.7, ease: "back.out(1.8)" }, "<0.1")
                .from(".auth-switch", { opacity: 0, y: 10, duration: 0.5 }, "<0.2");
        },
        { scope: rootRef, dependencies: [mode], revertOnUpdate: true }
    );

    /* ---------- interactions ---------- */

    // GSAP contextSafe scopes animation work to this component's lifecycle.
    // eslint-disable-next-line react-hooks/refs
    const shake = contextSafe(() => {
        gsap.fromTo(formRef.current, { x: 0 }, { keyframes: { x: [-12, 12, -9, 9, -4, 4, 0] }, duration: 0.5, ease: "none" });
    });

    // slide everything out, then swap login <-> signup
    // eslint-disable-next-line react-hooks/refs
    const switchMode = contextSafe((e: React.MouseEvent) => {
        e.preventDefault();
        if (leaving.current || status !== "idle") return;
        leaving.current = true;
        const target = mode === "login" ? "/signup" : "/login";

        gsap.timeline({ onComplete: () => navigate(target, { state: location.state }) })
            .to(".auth-field", { x: (i) => (i % 2 === 0 ? 180 : -180), opacity: 0, duration: 0.4, stagger: 0.05, ease: "power2.in" })
            .to(".form-letter", { y: -16, opacity: 0, duration: 0.3, stagger: { each: 0.008, from: "start" }, ease: "power2.in" }, 0)
            .to([lineRef.current, ".auth-sub", ".auth-submit", ".auth-switch"], { opacity: 0, duration: 0.3 }, 0.1);
    });

    // eslint-disable-next-line react-hooks/refs
    const playSuccessAndLeave = contextSafe(() => {
        gsap.timeline({ onComplete: () => navigate(redirectTo, { replace: true }) })
            .to(".auth-submit", { scale: 1.05, duration: 0.25, ease: "power2.out" })
            .to(".auth-submit", { scale: 1, duration: 0.3, ease: "back.out(2)" })
            .to(rootRef.current, { opacity: 0, scale: 0.98, duration: 0.6, ease: "sine.inOut" }, "+=0.35");
    });

    const onChange = (name: FieldName) => (e: React.ChangeEvent<HTMLInputElement>) => {
        setValues((v) => ({ ...v, [name]: e.target.value }));
        if (fieldErrors[name]) setFieldErrors((errs) => ({ ...errs, [name]: undefined }));
        if (serverError) setServerError("");
    };

    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (status !== "idle") return;

        const errors = validate(mode, values);
        setFieldErrors(errors);
        if (Object.keys(errors).length) {
            shake();
            return;
        }

        setStatus("loading");
        setServerError("");
        try {
            if (mode === "signup") {
                await register(values.userName.trim(), values.email.trim(), values.password);
            } else {
                await login(values.userName.trim(), values.password);
            }
            setStatus("success");
            playSuccessAndLeave();
        } catch (err) {
            setStatus("idle");
            setServerError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
            shake();
        }
    };

    // already logged in? skip straight to the dashboard
    if (isAuthenticated() && status === "idle") {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div ref={rootRef} className="relative min-h-screen bg-white text-slate-900 overflow-hidden text-left">
            <style>{`
                @keyframes sf-shimmer { 0% { transform: translateX(-120%) } 100% { transform: translateX(220%) } }
                .sf-shimmer::after {
                    content: ""; position: absolute; inset: 0; width: 40%;
                    background: linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent);
                    animation: sf-shimmer 2.8s ease-in-out infinite;
                }
                @keyframes sf-spin { to { transform: rotate(360deg) } }
            `}</style>

            {/* ============ living white background ============ */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="auth-blob absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full blur-3xl opacity-40" style={{ background: "#a5b4fc" }} />
                <div className="auth-blob absolute bottom-[-120px] left-1/3 w-[460px] h-[460px] rounded-full blur-3xl opacity-30" style={{ background: "#f9a8d4" }} />
                <div className="auth-blob absolute top-1/4 left-[30%] w-[320px] h-[320px] rounded-full blur-3xl opacity-25" style={{ background: "#6ee7b7" }} />
                <div
                    className="absolute inset-0 opacity-[0.35]"
                    style={{ backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)", backgroundSize: "28px 28px" }}
                />
            </div>

            <div className="relative z-10 min-h-screen grid lg:grid-cols-2">
                {/* ============ form side ============ */}
                <div className="flex flex-col px-6 sm:px-12 py-8">
                    <Link to="/landing" className="auth-logo self-start">
                        <Logo size={38} />
                    </Link>

                    <div className="flex-1 flex items-center">
                        <div className="w-full max-w-md mx-auto py-12">
                            <LineFormedHeading text={copy.heading} lineRef={lineRef} />
                            <p className="auth-sub mt-9 text-lg text-slate-500">{copy.sub}</p>

                            <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-8 space-y-4">
                                {fields.map((f) => {
                                    const Icon = f.icon;
                                    const isPassword = f.type === "password";
                                    const error = fieldErrors[f.name];
                                    return (
                                        <div key={`${mode}-${f.name}`} className="auth-field">
                                            <label htmlFor={f.name} className="block mb-1.5 text-sm font-semibold text-slate-700">
                                                {f.label}
                                            </label>
                                            <div
                                                className={`group relative flex items-center rounded-2xl bg-white/80 backdrop-blur border shadow-sm transition-all duration-300
                                                    focus-within:bg-white focus-within:shadow-lg focus-within:shadow-indigo-200/60
                                                    ${error ? "border-rose-300 focus-within:border-rose-400" : "border-slate-200 focus-within:border-indigo-400"}`}
                                            >
                                                <Icon
                                                    size={18}
                                                    className={`absolute left-4 transition-colors ${error ? "text-rose-400" : "text-slate-400 group-focus-within:text-indigo-500"}`}
                                                />
                                                <input
                                                    id={f.name}
                                                    name={f.name}
                                                    type={isPassword && showPassword ? "text" : f.type}
                                                    autoComplete={f.autoComplete}
                                                    placeholder={f.placeholder}
                                                    value={values[f.name]}
                                                    onChange={onChange(f.name)}
                                                    disabled={status !== "idle"}
                                                    aria-invalid={!!error}
                                                    aria-describedby={error ? `${f.name}-error` : undefined}
                                                    className="w-full bg-transparent pl-11 pr-12 py-3.5 rounded-2xl outline-none text-slate-900 placeholder:text-slate-400 disabled:opacity-60"
                                                />
                                                {isPassword && f.name === "password" && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowPassword((s) => !s)}
                                                        className="absolute right-3 p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                                    >
                                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                    </button>
                                                )}
                                            </div>
                                            {error && (
                                                <p id={`${f.name}-error`} className="mt-1.5 text-sm text-rose-500">
                                                    {error}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}

                                {serverError && (
                                    <div role="alert" className="flex items-start gap-2 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                                        <span className="mt-0.5">⚠️</span>
                                        <span>{serverError}</span>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={status !== "idle"}
                                    className={`auth-submit sf-shimmer relative overflow-hidden w-full mt-2 flex items-center justify-center gap-2 px-6 py-4 rounded-2xl text-white font-bold text-lg
                                        shadow-xl shadow-indigo-500/30 transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed`}
                                    style={{
                                        background: status === "success"
                                            ? "linear-gradient(135deg,#10b981,#34d399)"
                                            : "var(--accent-gradient)",
                                    }}
                                >
                                    {status === "loading" && (
                                        <>
                                            <span
                                                className="w-5 h-5 rounded-full border-[2.5px] border-white/40 border-t-white"
                                                style={{ animation: "sf-spin 0.8s linear infinite" }}
                                            />
                                            {mode === "signup" ? "Creating your account…" : "Logging you in…"}
                                        </>
                                    )}
                                    {status === "success" && <>✓ {mode === "signup" ? "Account created!" : "Welcome back!"}</>}
                                    {status === "idle" && (
                                        <>
                                            {copy.button}
                                            <ArrowRight size={20} />
                                        </>
                                    )}
                                </button>
                            </form>

                            <p className="auth-switch mt-6 text-center text-slate-500">
                                {copy.switchText}{" "}
                                <a
                                    href={mode === "login" ? "/signup" : "/login"}
                                    onClick={switchMode}
                                    className="font-bold text-indigo-600 hover:text-pink-500 transition-colors"
                                >
                                    {copy.switchLink}
                                </a>
                            </p>
                        </div>
                    </div>
                </div>

                {/* ============ brand panel (desktop) ============ */}
                <div className="hidden lg:block p-4">
                    <div
                        className="auth-panel relative h-full min-h-[600px] rounded-[2.5rem] overflow-hidden flex flex-col items-center justify-center p-12 text-white"
                        style={{ background: "var(--accent-gradient)" }}
                    >
                        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-white/20 blur-3xl" />
                        <div className="absolute -bottom-28 -right-16 w-96 h-96 rounded-full bg-amber-300/30 blur-3xl" />
                        <div
                            className="absolute inset-0 opacity-20"
                            style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "24px 24px" }}
                        />

                        <div className="panel-mark relative drop-shadow-2xl">
                            <LogoMark size={104} />
                        </div>
                        <h2 className="panel-text relative mt-8 text-5xl font-black tracking-tight text-center leading-tight">
                            Money moves,<br />beautifully.
                        </h2>
                        <p className="panel-text relative mt-4 max-w-sm text-center text-lg text-white/80">
                            Every transaction tells a story. SparkFinance helps you read it.
                        </p>

                        <div className="relative mt-12 w-full max-w-sm h-44">
                            <div className="panel-card absolute left-0 top-0 px-5 py-4 rounded-2xl bg-white/15 backdrop-blur-xl border border-white/30 shadow-xl">
                                <p className="text-xs text-white/70">Total balance</p>
                                <p className="text-2xl font-black">$24,580</p>
                                <p className="text-xs font-semibold text-emerald-200">▲ 12.4% this month</p>
                            </div>
                            <div className="panel-card absolute right-0 top-8 px-5 py-4 rounded-2xl bg-white shadow-2xl text-slate-900 w-44">
                                <p className="text-xs text-slate-500">Savings goal</p>
                                <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                                    <div className="h-full w-[68%] rounded-full" style={{ background: "var(--accent-gradient)" }} />
                                </div>
                                <p className="mt-1.5 text-sm font-bold">68% there</p>
                            </div>
                            <div className="panel-card absolute left-12 bottom-0 px-4 py-3 rounded-2xl bg-slate-900/90 shadow-xl">
                                <p className="text-sm font-semibold">✓ Transaction saved</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
