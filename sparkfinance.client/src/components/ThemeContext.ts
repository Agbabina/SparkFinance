import { createContext } from "react";

export type Accent = "orange" | "purple";
export type Appearance = { accent: Accent; dark: boolean };
export type ThemeContextValue = Appearance & { setAccent: (accent: Accent) => void; setDark: (dark: boolean) => void };

export const ThemeContext = createContext<ThemeContextValue | null>(null);
