// A row of options with a pill that slides to the selected one.
export default function Segmented<T extends string | number>({
    options,
    value,
    onChange,
    label,
}: {
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
    label: string;
}) {
    const index = Math.max(0, options.findIndex((o) => o.value === value));
    return (
        <div
            role="group"
            aria-label={label}
            className="relative inline-grid grid-flow-col auto-cols-fr p-1 rounded-full bg-[var(--sf-surface-2)] border border-[var(--sf-line)]"
        >
            <span
                aria-hidden
                className="absolute top-1 bottom-1 left-1 rounded-full bg-[var(--sf-surface)] shadow ring-1 ring-[var(--sf-line)] transition-transform duration-500 ease-[cubic-bezier(.34,1.4,.64,1)] motion-reduce:transition-none"
                style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
            />
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    aria-pressed={o.value === value}
                    onClick={() => onChange(o.value)}
                    className={`relative px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap rounded-full cursor-pointer transition-colors ${
                        o.value === value ? "text-[var(--sf-text)]" : "text-[var(--sf-muted)]"
                    }`}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}
