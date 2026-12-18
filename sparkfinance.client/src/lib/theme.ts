import { useSyncExternalStore } from "react";

/*
 * SparkFinance theme: light/dark + accent colour.
 *
 * Style anything with these variables and it follows the switch:
 *   --sf-bg  --sf-surface  --sf-surface-2  --sf-text  --sf-muted  --sf-line
 *   --accent  --accent-strong  --accent-soft  --theme-gradient
 */

export type Mode = "light" | "dark";
export type Accent = "orange" | "blue" | "green";
type Theme = { mode: Mode; accent: Accent };

// Same key and colour names as LandingPage, so the choice carries across pages.
const ACCENT_KEY = "sparkfinance-theme";
const MODE_KEY = "sparkfinance-mode";

export const ACCENTS: Record<Accent, { label: string; main: string; strong: string; from: string; to: string }> = {
    orange: { label: "Orange", main: "#ea580c", strong: "#c2410c", from: "#f97316", to: "#f59e0b" },
    blue: { label: "Blue", main: "#2563eb", strong: "#1d4ed8", from: "#60a5fa", to: "#4f46e5" },
    green: { label: "Green", main: "#059669", strong: "#047857", from: "#34d399", to: "#0f766e" },
};
export const ACCENT_IDS = Object.keys(ACCENTS) as Accent[];

const SURFACES: Record<Mode, Record<string, string>> = {
    light: {
        "--sf-bg": "#f8fafc",
        "--sf-surface": "#ffffff",
        "--sf-surface-2": "#f1f5f9",
        "--sf-text": "#0f172a",
        "--sf-muted": "#64748b",
        "--sf-line": "#e2e8f0",
    },
    dark: {
        "--sf-bg": "#0b1020",
        "--sf-surface": "#131a2e",
        "--sf-surface-2": "#1c2540",
        "--sf-text": "#f1f5f9",
        "--sf-muted": "#94a3b8",
        "--sf-line": "#2a3454",
    },
};

/* ------------------------------- store -------------------------------- */

function read(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function write(key: string, value: string) {
    try {
        localStorage.setItem(key, value);
    } catch {
        /* storage blocked: the theme still works until refresh */
    }
}

function initialTheme(): Theme {
    const mode = read(MODE_KEY);
    const accent = read(ACCENT_KEY) as Accent;
    return {
        mode:
            mode === "light" || mode === "dark"
                ? mode
                : window.matchMedia("(prefers-color-scheme: dark)").matches
                  ? "dark"
                  : "light",
        accent: ACCENT_IDS.includes(accent) ? accent : "orange",
    };
}

function apply({ mode, accent }: Theme) {
    const a = ACCENTS[accent];
    const vars: Record<string, string> = {
        ...SURFACES[mode],
        "--sf-scheme": mode,
        "--accent": a.main,
        "--accent-strong": a.strong,
        "--accent-soft": `color-mix(in srgb, ${a.main} ${mode === "dark" ? 22 : 12}%, transparent)`,
        "--theme-gradient": `linear-gradient(135deg, ${a.from} 0%, ${a.main} 55%, ${a.to} 100%)`,
    };
    for (const [name, value] of Object.entries(vars)) {
        document.documentElement.style.setProperty(name, value);
    }
}

let theme = initialTheme();
apply(theme); // runs on import, so the first paint already has the right colours

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function setTheme(next: Partial<Theme>) {
    theme = { ...theme, ...next };
    apply(theme);
    write(MODE_KEY, theme.mode);
    write(ACCENT_KEY, theme.accent);
    listeners.forEach((l) => l());
}

export function useTheme(): Theme {
    return useSyncExternalStore(subscribe, () => theme);
}
