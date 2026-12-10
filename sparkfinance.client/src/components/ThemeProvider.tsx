import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ThemeContext, type Appearance, type ThemeContextValue } from "./ThemeContext";

const STORAGE_KEY = "sparkfinance_appearance";
const DEFAULT_APPEARANCE: Appearance = { accent: "orange", dark: false };

function readAppearance(): Appearance {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return DEFAULT_APPEARANCE;
        const parsed = JSON.parse(saved) as Partial<Appearance>;
        return {
            accent: parsed.accent === "purple" ? "purple" : "orange",
            dark: parsed.dark === true,
        };
    } catch {
        return DEFAULT_APPEARANCE;
    }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [appearance, setAppearance] = useState(readAppearance);

    useEffect(() => {
        const root = document.documentElement;
        root.dataset.accent = appearance.accent;
        root.dataset.mode = appearance.dark ? "dark" : "light";
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
        } catch {
            // The current selection still applies for this session when storage is unavailable.
        }
    }, [appearance]);

    const value = useMemo<ThemeContextValue>(() => ({
        ...appearance,
        setAccent: (accent) => setAppearance((current) => ({ ...current, accent })),
        setDark: (dark) => setAppearance((current) => ({ ...current, dark })),
    }), [appearance]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
