import { useId } from "react";

type LogoProps = {
    size?: number;          // height of the mark in px
    showWordmark?: boolean; // "SparkFinance" text next to the mark
    light?: boolean;        // white wordmark, for dark/colored backgrounds
    className?: string;
};

// SparkFinance logo: a spark (bolt) climbing over rising bars.
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
    // unique gradient ids so several logos on one page don't clash
    const id = useId().replace(/:/g, "");

    return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
            <defs>
                <linearGradient id={`bg-${id}`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="var(--accent, #f97316)" />
                    <stop offset="0.55" stopColor="var(--accent-strong, #c2410c)" />
                    <stop offset="1" stopColor="var(--accent, #f97316)" />
                </linearGradient>
                <linearGradient id={`shine-${id}`} x1="32" y1="0" x2="32" y2="34" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
                    <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
            </defs>
            <rect width="64" height="64" rx="18" fill={`url(#bg-${id})`} />
            <rect width="64" height="34" rx="18" fill={`url(#shine-${id})`} />
            <rect x="12" y="40" width="6" height="12" rx="3" fill="#FFFFFF" fillOpacity="0.45" />
            <rect x="21" y="34" width="6" height="18" rx="3" fill="#FFFFFF" fillOpacity="0.6" />
            <path
                d="M41 9 L26 33 H35 L31 55 L50 27 H40.5 L45 9 Z"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <path
                d="M52 41 Q52.8 45.2 57 46 Q52.8 46.8 52 51 Q51.2 46.8 47 46 Q51.2 45.2 52 41 Z"
                fill="#FFFFFF"
                fillOpacity="0.9"
            />
        </svg>
    );
}

export default function Logo({ size = 36, showWordmark = true, light = false, className = "" }: LogoProps) {
    return (
        <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="SparkFinance">
            <LogoMark size={size} />
            {showWordmark && (
                <span
                    className="font-extrabold tracking-tight leading-none"
                    style={{ fontSize: size * 0.5 }}
                >
                    <span className={light ? "text-white" : "text-slate-900"}>Spark</span>
                    <span
                        className={light ? "text-white/80" : "bg-clip-text text-transparent"}
                        style={light ? undefined : { backgroundImage: "var(--theme-gradient, linear-gradient(90deg,#f97316,#ea580c,#f59e0b))" }}
                    >
                        Finance
                    </span>
                </span>
            )}
        </span>
    );
}
