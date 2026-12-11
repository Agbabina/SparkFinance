import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "./components/Logo";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const BRAND = "SparkFinance";
const THEMES = [
    { id: "orange", label: "Orange", color: "#ea580c" },
    { id: "blue", label: "Blue", color: "#2563eb" },
    { id: "green", label: "Green", color: "#059669" },
] as const;
type Theme = (typeof THEMES)[number]["id"];

function getInitialTheme(): Theme {
    const storedTheme = window.localStorage.getItem("sparkfinance-theme");
    return THEMES.find(({ id }) => id === storedTheme)?.id ?? "orange";
}

/* ------------------------------------------------------------------ */
/*  Small helpers                                                      */
/* ------------------------------------------------------------------ */

// Splits text into letters that can fall in one by one.
// Words stay together so lines never break mid-word.
function FallingText({ text, colorful = false }: { text: string; colorful?: boolean }) {
    const words = text.split(" ");

    return (
        <span aria-label={text}>
            {words.map((word, wi) => (
                <React.Fragment key={wi}>
                    <span className="inline-block whitespace-nowrap" aria-hidden>
                        {word.split("").map((ch, ci) => (
                            <span
                                key={ci}
                                className={`fall-letter inline-block will-change-transform${colorful ? " theme-gradient-text" : ""}`}
                            >
                                {ch}
                            </span>
                        ))}
                    </span>
                    {wi < words.length - 1 && " "}
                </React.Fragment>
            ))}
        </span>
    );
}

function Typewriter({ words, startDelay = 0 }: { words: string[]; startDelay?: number }) {
    const [text, setText] = useState("");

    useEffect(() => {
        let w = 0;
        let c = 0;
        let deleting = false;
        let timer: number;

        const tick = () => {
            const word = words[w];
            if (!deleting) {
                c++;
                setText(word.slice(0, c));
                if (c === word.length) {
                    deleting = true;
                    timer = window.setTimeout(tick, 1800);
                    return;
                }
            } else {
                c--;
                setText(word.slice(0, c));
                if (c === 0) {
                    deleting = false;
                    w = (w + 1) % words.length;
                }
            }
            timer = window.setTimeout(tick, deleting ? 35 : 75);
        };

        timer = window.setTimeout(tick, startDelay);
        return () => clearTimeout(timer);
    }, [words, startDelay]);

    return (
        <span className="font-semibold theme-accent-text">
            {text}
            <span className="tw-caret theme-caret inline-block w-[3px] h-[1em] -mb-[0.15em] ml-1 rounded" />
        </span>
    );
}

/* ------------------------------------------------------------------ */
/*  Content                                                            */
/* ------------------------------------------------------------------ */

const FEATURES = [
    { icon: "⚡", title: "Instant transactions", text: "Log a payment in two taps. It lands in the right category before you've put your phone down.", color: "#6366f1" },
    { icon: "📊", title: "Clarity, not clutter", text: "Clean charts that tell you where your money went this week, without needing a finance degree to read them.", color: "#ec4899" },
    { icon: "🎯", title: "Goals that move", text: "Set a target, watch it fill up. Small wins add up, and we make sure you see every one of them.", color: "#10b981" },
    { icon: "🔔", title: "Gentle nudges", text: "A quiet heads-up before a bill is due or a budget runs thin. Helpful, never naggy.", color: "#f59e0b" },
    { icon: "🔒", title: "Private by design", text: "Your numbers are yours. Encrypted, never sold, and exportable whenever you want them.", color: "#06b6d4" },
    { icon: "🌍", title: "Everywhere you are", text: "Phone, laptop, tablet. Start a budget on one and finish it on another, perfectly in sync.", color: "#8b5cf6" },
];

const STEPS = [
    { n: "01", title: "Add your first transaction", text: "One tap on Create Transaction and you're officially in control." },
    { n: "02", title: "Let the patterns appear", text: "Within days, your spending tells a story. We turn it into charts you'll actually enjoy." },
    { n: "03", title: "Grow on purpose", text: "Set goals, trim the leaks, and watch your balance start working for you." },
];

const TESTIMONIALS = [
    { name: "Amaka O.", text: "I finally know where my salary goes. Wild that it took an app this pretty." },
    { name: "Daniel K.", text: "The charts are so clean I check them for fun now. Who am I?" },
    { name: "Fatima B.", text: "Saved for my laptop in four months. The goal tracker kept me honest." },
    { name: "Tunde A.", text: "Creating a transaction takes less time than opening my banking app." },
    { name: "Grace M.", text: "Budgeting used to feel like punishment. Now it feels like progress." },
    { name: "Yusuf I.", text: "The little reminders saved me from two late fees this month alone." },
];

const STATS = [
    { value: 120, suffix: "K+", label: "Transactions logged" },
    { value: 98, suffix: "%", label: "Say they feel calmer" },
    { value: 4.9, suffix: "★", label: "Average rating", decimals: 1 },
    { value: 2, suffix: "s", label: "To log a payment" },
];

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

function LandingPage() {
    const navigate = useNavigate();
    const rootRef = useRef<HTMLDivElement>(null);
    const spotlightRef = useRef<HTMLDivElement>(null);
    const [theme, setTheme] = useState<Theme>(getInitialTheme);

    useEffect(() => {
        window.localStorage.setItem("sparkfinance-theme", theme);
    }, [theme]);

    useGSAP(
        () => {
            window.scrollTo(0, 0);
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

            /* ---------- living background ---------- */
            gsap.utils.toArray<HTMLElement>(".blob").forEach((blob) => {
                gsap.to(blob, {
                    x: "random(-220, 220)",
                    y: "random(-160, 160)",
                    scale: "random(0.8, 1.35)",
                    duration: "random(7, 12)",
                    ease: "sine.inOut",
                    repeat: -1,
                    yoyo: true,
                    repeatRefresh: true,
                });
            });

            // soft spotlight that follows the cursor
            const xTo = gsap.quickTo(spotlightRef.current, "x", { duration: 0.8, ease: "power3.out" });
            const yTo = gsap.quickTo(spotlightRef.current, "y", { duration: 0.8, ease: "power3.out" });
            const onMove = (e: MouseEvent) => { xTo(e.clientX - 300); yTo(e.clientY - 300); };
            window.addEventListener("mousemove", onMove);

            /* ---------- hero intro ---------- */
            const intro = gsap.timeline({ defaults: { ease: "power3.out" } });

            intro
                .from(rootRef.current, { opacity: 0, duration: 0.8, ease: "sine.out" })
                .from(".nav", { y: -100, opacity: 0, duration: 0.9 }, 0.2)
                .from(".hero-badge", { scale: 0, opacity: 0, duration: 0.7, ease: "back.out(2)" }, 0.4)
                // headline letters fall from the top, one by one
                .from(".fall-letter", {
                    y: () => -window.innerHeight * 0.6,
                    rotation: "random(-35, 35)",
                    opacity: 0,
                    duration: 1.2,
                    ease: "bounce.out",
                    stagger: 0.04,
                }, 0.5)
                // supporting lines glide in from alternating sides
                .from(".side-line", {
                    x: (i) => (i % 2 === 0 ? -260 : 260),
                    opacity: 0,
                    duration: 1.1,
                    stagger: 0.15,
                }, "-=0.6")
                .from(".typewriter-row", { y: 20, opacity: 0, duration: 0.6 }, "-=0.4")
                .from(".hero-cta", { y: 40, opacity: 0, scale: 0.9, duration: 0.8, stagger: 0.12, ease: "back.out(1.7)" }, "-=0.3")
                .from(".hero-mockup", {
                    y: 220,
                    rotationX: 30,
                    opacity: 0,
                    duration: 1.4,
                    transformPerspective: 1200,
                }, "-=0.9")
                .from(".mock-bar", { scaleY: 0, transformOrigin: "bottom", duration: 0.8, stagger: 0.06, ease: "back.out(1.6)" }, "-=0.7")
                .from(".mock-row", { x: -30, opacity: 0, duration: 0.5, stagger: 0.1 }, "-=0.6")
                .from(".float-chip", { scale: 0, opacity: 0, duration: 0.6, stagger: 0.15, ease: "back.out(2.5)" }, "-=0.5");

            // idle floating once everything has landed
            intro.add(() => {
                gsap.to(".hero-mockup", { y: -14, duration: 3, ease: "sine.inOut", repeat: -1, yoyo: true });
                gsap.utils.toArray<HTMLElement>(".float-chip").forEach((chip, i) => {
                    gsap.to(chip, { y: i % 2 ? 12 : -12, rotation: i % 2 ? 4 : -4, duration: 2.4 + i * 0.4, ease: "sine.inOut", repeat: -1, yoyo: true });
                });
            });

            /* ---------- scroll reveals ---------- */

            // section headings: from the sides
            gsap.utils.toArray<HTMLElement>(".slide-in").forEach((el) => {
                gsap.from(el, {
                    x: el.dataset.from === "right" ? 200 : -200,
                    opacity: 0,
                    duration: 1.1,
                    ease: "power3.out",
                    scrollTrigger: { trigger: el, start: "top 85%" },
                });
            });

            // generic fade up
            gsap.utils.toArray<HTMLElement>(".reveal-up").forEach((el) => {
                gsap.from(el, {
                    y: 60,
                    opacity: 0,
                    duration: 1,
                    ease: "power3.out",
                    scrollTrigger: { trigger: el, start: "top 88%" },
                });
            });

            // feature cards rise from the bottom in batches
            gsap.set(".feature-card", { y: 140, opacity: 0, rotationX: -20, transformPerspective: 1000 });
            ScrollTrigger.batch(".feature-card", {
                start: "top 90%",
                onEnter: (batch) =>
                    gsap.to(batch, { y: 0, opacity: 1, rotationX: 0, duration: 1.1, stagger: 0.12, ease: "power3.out" }),
            });

            // stats count up
            gsap.utils.toArray<HTMLElement>(".stat-value").forEach((el) => {
                const target = Number(el.dataset.value);
                const decimals = Number(el.dataset.decimals || 0);
                const counter = { v: 0 };
                gsap.to(counter, {
                    v: target,
                    duration: 2,
                    ease: "power2.out",
                    scrollTrigger: { trigger: el, start: "top 90%" },
                    onUpdate: () => { el.textContent = counter.v.toFixed(decimals); },
                });
            });

            // steps: connecting line draws as you scroll
            gsap.from(".steps-line", {
                scaleX: 0,
                transformOrigin: "left",
                ease: "none",
                scrollTrigger: { trigger: ".steps", start: "top 75%", end: "bottom 60%", scrub: 1 },
            });
            gsap.from(".step", {
                y: 80,
                opacity: 0,
                duration: 0.9,
                stagger: 0.2,
                ease: "back.out(1.4)",
                scrollTrigger: { trigger: ".steps", start: "top 80%" },
            });

            // testimonial marquees, opposite directions
            gsap.to(".marquee-left", { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
            gsap.fromTo(".marquee-right", { xPercent: -50 }, { xPercent: 0, duration: 40, ease: "none", repeat: -1 });

            // final CTA pops in
            gsap.from(".cta-card", {
                scale: 0.85,
                opacity: 0,
                y: 80,
                duration: 1.2,
                ease: "power3.out",
                scrollTrigger: { trigger: ".cta-card", start: "top 85%" },
            });

            return () => window.removeEventListener("mousemove", onMove);
        },
        { scope: rootRef }
    );

    /* ---------- hover interactions ---------- */

    // 3D tilt on cards
    const onCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const card = e.currentTarget;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, { rotationY: px * 14, rotationX: -py * 14, y: -8, duration: 0.5, ease: "power2.out" });
    };
    const onCardLeave = (e: React.MouseEvent<HTMLDivElement>) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        gsap.to(e.currentTarget, { rotationY: 0, rotationX: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.5)" });
    };

    // magnetic buttons
    const onMagnetMove = (e: React.MouseEvent<HTMLElement>) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const el = e.currentTarget;
        const r = el.getBoundingClientRect();
        gsap.to(el, {
            x: (e.clientX - r.left - r.width / 2) * 0.3,
            y: (e.clientY - r.top - r.height / 2) * 0.3,
            duration: 0.4,
            ease: "power2.out",
        });
    };
    const onMagnetLeave = (e: React.MouseEvent<HTMLElement>) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        gsap.to(e.currentTarget, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" });
    };

    return (
        <div ref={rootRef} data-theme={theme} className="landing-page relative min-h-screen text-slate-900 overflow-x-hidden">
            <style>{`
                @keyframes tw-blink { 0%, 49% { opacity: 1 } 50%, 100% { opacity: 0 } }
                .tw-caret { animation: tw-blink 1s infinite; }
            `}</style>

            {/* ================= LIVING BACKGROUND ================= */}
            <div className="fixed inset-0 -z-0 pointer-events-none overflow-hidden">
                <div className="blob absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full blur-3xl opacity-40" style={{ background: "var(--blob-one)" }} />
                <div className="blob absolute top-1/3 -right-32 w-[480px] h-[480px] rounded-full blur-3xl opacity-35" style={{ background: "var(--blob-two)" }} />
                <div className="blob absolute bottom-0 left-1/4 w-[460px] h-[460px] rounded-full blur-3xl opacity-30" style={{ background: "var(--blob-three)" }} />
                <div className="blob absolute top-10 left-1/2 w-[360px] h-[360px] rounded-full blur-3xl opacity-25" style={{ background: "var(--blob-four)" }} />
                <div
                    className="absolute inset-0 opacity-[0.35]"
                    style={{
                        backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
                        backgroundSize: "28px 28px",
                    }}
                />
                <div
                    ref={spotlightRef}
                    className="absolute top-0 left-0 w-[600px] h-[600px] rounded-full"
                    style={{ background: "radial-gradient(circle, var(--spotlight-color), transparent 60%)" }}
                />
            </div>

            <div className="relative z-10">
                {/* ================= NAV ================= */}
                <nav className="nav sticky top-4 z-50 mx-auto mt-4 w-[calc(100%-2rem)] max-w-6xl flex items-center justify-between px-6 py-3 rounded-2xl bg-white/70 backdrop-blur-xl border border-white shadow-lg shadow-slate-200/60">
                    <Logo size={34} />
                    <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
                        <a href="#features" className="hover:text-indigo-600 transition-colors">Features</a>
                        <a href="#how" className="hover:text-indigo-600 transition-colors">How it works</a>
                        <a href="#love" className="hover:text-indigo-600 transition-colors">Reviews</a>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="theme-picker" role="group" aria-label="Choose color theme">
                            {THEMES.map(({ id, label, color }) => (
                                <button
                                    key={id}
                                    type="button"
                                    aria-label={`${label} theme`}
                                    aria-pressed={theme === id}
                                    onClick={() => setTheme(id)}
                                    className="theme-option"
                                    title={`${label} theme`}
                                >
                                    <span className="theme-swatch" style={{ backgroundColor: color }} aria-hidden="true" />
                                    <span className="theme-option-label">{label}</span>
                                </button>
                            ))}
                        </div>
                        <Link to="/login" className="hidden sm:inline-flex px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-indigo-600 transition-colors">
                            Log in
                        </Link>
                        <button
                            onClick={() => navigate("/signup")}
                            onMouseMove={onMagnetMove}
                            onMouseLeave={onMagnetLeave}
                            className="px-5 py-2 rounded-xl theme-button text-white text-sm font-semibold"
                        >
                            Get started
                        </button>
                    </div>
                </nav>

                {/* ================= HERO ================= */}
                <section className="max-w-6xl mx-auto px-6 pt-20 pb-28 text-center">
                    <div className="hero-badge inline-flex items-center gap-2 px-4 py-1.5 mb-8 rounded-full bg-white/80 border border-indigo-100 shadow-sm text-sm font-medium text-indigo-700">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Your money, finally making sense
                    </div>

                    <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight leading-[1.05]">
                        <span className="block"><FallingText text="Money moves," /></span>
                        <span className="block"><FallingText text="beautifully." colorful /></span>
                    </h1>

                    <div className="mt-8 max-w-2xl mx-auto text-lg md:text-xl text-slate-600 leading-relaxed">
                        <p className="side-line">Every naira, dollar and coin has a story to tell.</p>
                        <p className="side-line">{BRAND} turns your daily spending into something you can see,</p>
                        <p className="side-line">understand, and actually feel good about.</p>
                    </div>

                    <p className="typewriter-row mt-6 text-lg md:text-xl text-slate-500 h-8">
                        Made for people who{" "}
                        <Typewriter
                            startDelay={3200}
                            words={["track every coin.", "hate spreadsheets.", "dream in budgets.", "want calm, not chaos."]}
                        />
                    </p>

                    <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                        <button
                            onClick={() => navigate("/signup")}
                            onMouseMove={onMagnetMove}
                            onMouseLeave={onMagnetLeave}
                            className="hero-cta theme-button px-8 py-4 rounded-2xl text-white font-bold shadow-xl"
                        >
                            Create your first transaction →
                        </button>
                        <button
                            onClick={() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" })}
                            onMouseMove={onMagnetMove}
                            onMouseLeave={onMagnetLeave}
                            className="hero-cta px-8 py-4 rounded-2xl bg-white border border-slate-200 font-bold text-slate-700 shadow-lg shadow-slate-200/60"
                        >
                            See how it works
                        </button>
                    </div>

                    {/* dashboard mockup */}
                    <div className="relative mt-20 max-w-4xl mx-auto">
                        <div className="float-chip absolute -left-4 md:-left-12 top-10 z-20 px-4 py-3 rounded-2xl bg-white shadow-xl shadow-emerald-200/60 border border-emerald-100 text-left">
                            <p className="text-xs text-slate-500">Savings goal</p>
                            <p className="font-bold text-emerald-600">+12.4% this month</p>
                        </div>
                        <div className="float-chip absolute -right-4 md:-right-10 top-1/3 z-20 px-4 py-3 rounded-2xl bg-white shadow-xl border theme-accent-border text-left">
                            <p className="text-xs text-slate-500">Budget left</p>
                            <p className="font-bold theme-accent-text">68% · on track</p>
                        </div>
                        <div className="float-chip absolute left-1/3 -bottom-6 z-20 px-4 py-3 rounded-2xl bg-slate-900 text-white shadow-xl">
                            <p className="text-sm font-semibold">✓ Transaction saved</p>
                        </div>

                        <div className="hero-mockup rounded-3xl bg-white/90 backdrop-blur border border-white shadow-2xl shadow-indigo-200/50 p-6 md:p-8 text-left">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-slate-500">Total balance</p>
                                    <p className="text-3xl md:text-4xl font-black">$24,580.40</p>
                                </div>
                                <div className="flex gap-1.5">
                                    <span className="w-3 h-3 rounded-full bg-rose-400" />
                                    <span className="w-3 h-3 rounded-full bg-amber-400" />
                                    <span className="w-3 h-3 rounded-full bg-emerald-400" />
                                </div>
                            </div>

                            <div className="mt-6 grid md:grid-cols-5 gap-6">
                                <div className="md:col-span-3 h-48 flex items-end gap-2 p-4 rounded-2xl bg-slate-50">
                                    {[40, 65, 45, 80, 55, 90, 70, 100, 60, 85, 75, 95].map((h, i) => (
                                        <div
                                            key={i}
                                            className="mock-bar flex-1 rounded-t-lg"
                                            style={{
                                                height: `${h}%`,
                                                                background: "var(--theme-gradient)",
                                            }}
                                        />
                                    ))}
                                </div>
                                <div className="md:col-span-2 space-y-3">
                                    {[
                                        { name: "Groceries", amt: "-$84.20", c: "bg-emerald-100 text-emerald-700", i: "🛒" },
                                        { name: "Salary", amt: "+$3,200.00", c: "bg-indigo-100 text-indigo-700", i: "💼" },
                                        { name: "Coffee", amt: "-$4.50", c: "bg-amber-100 text-amber-700", i: "☕" },
                                        { name: "Gym", amt: "-$30.00", c: "bg-pink-100 text-pink-700", i: "🏋️" },
                                    ].map((t) => (
                                        <div key={t.name} className="mock-row flex items-center justify-between p-3 rounded-xl bg-slate-50">
                                            <div className="flex items-center gap-3">
                                                <span className={`w-9 h-9 grid place-items-center rounded-lg ${t.c}`}>{t.i}</span>
                                                <span className="font-medium text-sm">{t.name}</span>
                                            </div>
                                            <span className={`text-sm font-bold ${t.amt.startsWith("+") ? "text-emerald-600" : "text-slate-700"}`}>{t.amt}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ================= STATS ================= */}
                <section className="max-w-6xl mx-auto px-6 pb-28">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {STATS.map((s) => (
                            <div key={s.label} className="reveal-up p-6 rounded-3xl bg-white/80 backdrop-blur border border-white shadow-lg shadow-slate-200/50 text-center">
                                <p className="text-4xl md:text-5xl font-black">
                                    <span className="stat-value" data-value={s.value} data-decimals={s.decimals ?? 0}>0</span>
                                    <span className="text-indigo-500">{s.suffix}</span>
                                </p>
                                <p className="mt-2 text-sm text-slate-500 font-medium">{s.label}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ================= FEATURES ================= */}
                <section id="features" className="max-w-6xl mx-auto px-6 pb-32">
                    <p className="slide-in text-sm font-bold uppercase tracking-[0.2em] text-indigo-500" data-from="left">Features</p>
                    <h2 className="slide-in mt-3 text-4xl md:text-6xl font-black tracking-tight max-w-3xl" data-from="left">
                        Everything you need. <span className="text-slate-400">Nothing you don't.</span>
                    </h2>
                    <p className="slide-in mt-5 text-lg text-slate-600 max-w-2xl" data-from="right">
                        We stripped money management down to what actually matters, then made every piece of it a pleasure to use.
                    </p>

                    <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-6" style={{ perspective: 1000 }}>
                        {FEATURES.map((f) => (
                            <div
                                key={f.title}
                                onMouseMove={onCardMove}
                                onMouseLeave={onCardLeave}
                                className="feature-card group relative p-7 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-xl shadow-slate-200/60 overflow-hidden cursor-default"
                                style={{ transformStyle: "preserve-3d" }}
                            >
                                <div
                                    className="absolute -top-16 -right-16 w-40 h-40 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity duration-500"
                                    style={{ background: f.color }}
                                />
                                <div
                                    className="w-14 h-14 grid place-items-center rounded-2xl text-2xl shadow-lg"
                                    style={{ background: `${f.color}1a`, boxShadow: `0 10px 30px -10px ${f.color}` }}
                                >
                                    {f.icon}
                                </div>
                                <h3 className="mt-5 text-xl font-bold">{f.title}</h3>
                                <p className="mt-2 text-slate-600 leading-relaxed">{f.text}</p>
                                <div className="mt-6 h-1 w-12 rounded-full group-hover:w-24 transition-all duration-500" style={{ background: f.color }} />
                            </div>
                        ))}
                    </div>
                </section>

                {/* ================= HOW IT WORKS ================= */}
                <section id="how" className="max-w-6xl mx-auto px-6 pb-32">
                    <h2 className="slide-in text-4xl md:text-6xl font-black tracking-tight text-center" data-from="right">
                        Three steps to <span className="theme-accent-text">calm</span>.
                    </h2>
                    <div className="steps relative mt-16 grid md:grid-cols-3 gap-8">
                        <div className="hidden md:block absolute top-10 left-[16%] right-[16%] h-1 rounded-full bg-slate-100">
                            <div className="steps-line h-full rounded-full" style={{ background: "var(--theme-gradient)" }} />
                        </div>
                        {STEPS.map((s) => (
                            <div key={s.n} className="step relative text-center">
                                <div className="mx-auto w-20 h-20 grid place-items-center rounded-3xl bg-white border border-slate-100 shadow-xl shadow-indigo-100 text-2xl font-black text-indigo-600">
                                    {s.n}
                                </div>
                                <h3 className="mt-6 text-xl font-bold">{s.title}</h3>
                                <p className="mt-2 text-slate-600 max-w-xs mx-auto">{s.text}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ================= TESTIMONIALS ================= */}
                <section id="love" className="pb-32 overflow-hidden">
                    <h2 className="slide-in max-w-6xl mx-auto px-6 text-4xl md:text-6xl font-black tracking-tight" data-from="left">
                        People are <span className="theme-accent-text">kind of</span> obsessed.
                    </h2>
                    {["marquee-left", "marquee-right"].map((dir, row) => (
                        <div key={dir} className="mt-8 flex">
                            <div className={`${dir} flex gap-5 pr-5 shrink-0`}>
                                {[...TESTIMONIALS, ...TESTIMONIALS].map((t, i) => (
                                    <div key={i} className="w-80 shrink-0 p-6 rounded-3xl bg-white/85 backdrop-blur border border-white shadow-lg shadow-slate-200/50">
                                        <p className="text-amber-400">★★★★★</p>
                                        <p className="mt-3 text-slate-700 leading-relaxed">“{t.text}”</p>
                                        <div className="mt-4 flex items-center gap-3">
                                            <span
                                                className="w-9 h-9 rounded-full grid place-items-center text-white text-sm font-bold"
                                                style={{ background: `hsl(${(i * 47 + row * 120) % 360},75%,60%)` }}
                                            >
                                                {t.name[0]}
                                            </span>
                                            <span className="font-semibold text-sm">{t.name}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </section>

                {/* ================= CTA ================= */}
                <section className="max-w-6xl mx-auto px-6 pb-24">
                    <div
                        className="cta-card theme-cta relative overflow-hidden rounded-[2.5rem] p-12 md:p-20 text-center text-white shadow-2xl"
                    >
                        <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-white/20 blur-3xl" />
                        <div className="absolute -bottom-24 -right-10 w-80 h-80 rounded-full bg-amber-300/30 blur-3xl" />
                        <h2 className="relative text-4xl md:text-6xl font-black tracking-tight">Your future self says thanks.</h2>
                        <p className="relative mt-5 text-lg md:text-xl text-white/85 max-w-2xl mx-auto">
                            It takes two seconds to log a transaction and a lifetime to appreciate the habit. Start today.
                        </p>
                        <button
                            onClick={() => navigate("/signup")}
                            onMouseMove={onMagnetMove}
                            onMouseLeave={onMagnetLeave}
                            className="relative mt-10 px-10 py-5 rounded-2xl bg-white theme-cta-text font-black text-lg shadow-xl"
                        >
                            Create Transaction →
                        </button>
                    </div>
                </section>

                {/* ================= FOOTER ================= */}
                <footer className="reveal-up max-w-6xl mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500 border-t border-slate-100">
                    <p>© {new Date().getFullYear()} {BRAND}. Made with care.</p>
                    <div className="flex gap-6">
                        <a href="#" className="hover:text-indigo-600">Privacy</a>
                        <a href="#" className="hover:text-indigo-600">Terms</a>
                        <a href="#" className="hover:text-indigo-600">Contact</a>
                    </div>
                </footer>
            </div>
        </div>
    );
}

export default LandingPage;
