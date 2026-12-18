import { type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { ACCENTS, ACCENT_IDS, setTheme, useTheme } from "../lib/theme";

/* The new theme spreads out in a circle from wherever you clicked. */
function reveal(e: MouseEvent, change: () => void) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !document.startViewTransition) {
        change();
        return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    document
        .startViewTransition(() => flushSync(change))
        .ready.then(() => {
            document.documentElement.animate(
                { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                { duration: 650, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
            );
        })
        .catch(() => {
            /* transition skipped (e.g. tab hidden): the theme is already applied */
        });
}

/* ------------------------------- switch ------------------------------- */

export default function ThemeSwitch({ className = "" }: { className?: string }) {
    const { mode, accent } = useTheme();
    const dark = mode === "dark";
    const icon = "absolute transition-all duration-500 motion-reduce:transition-none";

    return (
        <div className={`inline-flex items-center gap-2 ${className}`}>
            <style>{`::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }`}</style>

            {/* accent colours, with a pill that slides to the chosen one */}
            <div
                role="group"
                aria-label="Accent colour"
                className="relative flex p-1 rounded-full border border-[var(--sf-line)] bg-[var(--sf-surface-2)]"
            >
                <span
                    aria-hidden
                    className="absolute top-1 left-1 w-8 h-8 rounded-full bg-[var(--sf-surface)] shadow-md ring-1 ring-[var(--sf-line)] transition-transform duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none"
                    style={{ transform: `translateX(${ACCENT_IDS.indexOf(accent) * 100}%)` }}
                />
                {ACCENT_IDS.map((id) => (
                    <button
                        key={id}
                        type="button"
                        aria-label={ACCENTS[id].label}
                        aria-pressed={accent === id}
                        onClick={(e) => reveal(e, () => setTheme({ accent: id }))}
                        className="group relative grid place-items-center w-8 h-8 rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                        <span
                            className={`w-3.5 h-3.5 rounded-full transition-transform duration-300 group-hover:scale-125 ${accent === id ? "scale-110" : ""}`}
                            style={{ background: ACCENTS[id].main }}
                        />
                    </button>
                ))}
            </div>

            {/* light / dark: sun sets, moon rises */}
            <button
                type="button"
                aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                onClick={(e) => reveal(e, () => setTheme({ mode: dark ? "light" : "dark" }))}
                className="relative grid place-items-center w-10 h-10 overflow-hidden rounded-full border border-[var(--sf-line)] bg-[var(--sf-surface)] text-[var(--accent)] cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
                <Sun size={18} className={`${icon} ${dark ? "translate-y-8 rotate-90 opacity-0" : ""}`} />
                <Moon size={18} className={`${icon} ${dark ? "" : "translate-y-8 -rotate-90 opacity-0"}`} />
            </button>
        </div>
    );
}
