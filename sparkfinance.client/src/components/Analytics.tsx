import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Scale, Target, TrendingDown, TrendingUp } from "lucide-react";
import Segmented from "./Segmented";
import { EXPENSE, INCOME, isoDay, money, type Budget, type Transaction, type Wallet } from "../lib/finance";

gsap.registerPlugin(useGSAP);

// shades of the accent, so charts always match the theme (names are in the legend)
const SHADES = [1, 0.75, 0.55, 0.4, 0.28, 0.18];
const card = "p-5 sm:p-6 rounded-3xl bg-[var(--sf-surface)] border border-[var(--sf-line)] shadow-xl shadow-black/5";
const tooltip = {
    contentStyle: { background: "var(--sf-surface)", border: "1px solid var(--sf-line)", borderRadius: 12 },
    itemStyle: { color: "var(--sf-text)" },
    labelStyle: { color: "var(--sf-muted)" },
};
const axis = { tickLine: false, axisLine: false, fontSize: 11, tick: { fill: "var(--sf-muted)" } };

export function CountMoney({ value, currency }: { value: number; currency: string }) {
    const [shown, setShown] = useState(0);
    const from = useRef(0);
    useEffect(() => {
        const state = { v: from.current };
        const tween = gsap.to(state, {
            v: value,
            duration: 1.1,
            ease: "power2.out",
            onUpdate: () => {
                from.current = state.v;
                setShown(state.v);
            },
        });
        return () => {
            tween.kill();
        };
    }, [value]);
    return <>{money(shown, currency)}</>;
}

const total = (list: Transaction[], type: number) => list.reduce((n, t) => (t.type === type ? n + t.amount : n), 0);

export default function Analytics({
    transactions,
    wallets,
    currency,
}: {
    transactions: Transaction[];
    wallets: Wallet[];
    currency: string;
}) {
    const rootRef = useRef<HTMLDivElement>(null);
    const [days, setDays] = useState(30);

    const inRange = days ? transactions.filter((t) => t.date >= isoDay(days - 1)) : transactions;
    const income = total(inRange, INCOME);
    const expense = total(inRange, EXPENSE);
    const opening = wallets.filter((w) => w.currency === currency).reduce((n, w) => n + w.balance, 0);
    const balance = opening + total(transactions, INCOME) - total(transactions, EXPENSE);

    // one point per day that had activity, with a running net
    const trend = [...new Set(inRange.map((t) => t.date))].sort().map((date) => {
        const today = inRange.filter((t) => t.date === date);
        const earned = total(today, INCOME);
        const spent = total(today, EXPENSE);
        const soFar = inRange.filter((t) => t.date <= date);
        const running = total(soFar, INCOME) - total(soFar, EXPENSE);
        return { date: date.slice(5), Income: earned, Expenses: spent, Net: running };
    });

    const byCategory = Object.entries(
        inRange
            .filter((t) => t.type === EXPENSE)
            .reduce<Record<string, number>>((acc, t) => {
                const name = t.category?.name ?? "Other";
                acc[name] = (acc[name] ?? 0) + t.amount;
                return acc;
            }, {})
    )
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

    const insight = !inRange.length
        ? "Nothing recorded for this period yet."
        : income === 0
          ? `You've spent ${money(expense, currency)} with no income recorded.`
          : expense > income
            ? `You spent ${money(expense - income, currency)} more than you earned.`
            : `You kept ${Math.round(((income - expense) / income) * 100)}% of what you earned${
                  byCategory[0] ? `. ${byCategory[0].name} is your biggest cost.` : "."
              }`;

    // balance cards fall first, charts follow from the right, text rises
    useGSAP(
        () => {
            gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
                gsap.timeline({ defaults: { duration: 0.8, ease: "back.out(1.4)" } })
                    .from(".an-stat", { y: -90, opacity: 0, stagger: 0.12 })
                    .from(".an-chart", { x: 110, opacity: 0, stagger: 0.12, ease: "power3.out" }, "-=0.4")
                    .from(".an-text", { y: 20, opacity: 0 }, "-=0.5");
            });
        },
        { scope: rootRef }
    );

    const stats = [
        { label: "Income", value: income, icon: TrendingUp, color: "var(--accent)" },
        { label: "Expenses", value: expense, icon: TrendingDown, color: "var(--accent)" },
        { label: "Estimated balance", value: balance, icon: Scale, color: "var(--accent)" },
    ];
    const empty = <p className="h-full grid place-items-center text-sm text-[var(--sf-muted)]">No data yet</p>;

    return (
        <div ref={rootRef} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="an-text text-[var(--sf-muted)]">{insight}</p>
                <Segmented
                    label="Period"
                    value={days}
                    onChange={setDays}
                    options={[{ value: 7, label: "7d" }, { value: 30, label: "30d" }, { value: 90, label: "90d" }, { value: 0, label: "All" }]}
                />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
                {stats.map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className={`an-stat group ${card}`}>
                        <span className="flex items-center gap-2 text-sm font-semibold text-[var(--sf-muted)]">
                            <Icon size={18} style={{ color }} className="transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-12" />
                            {label}
                        </span>
                        <p className="mt-2 text-2xl lg:text-3xl font-black break-words">
                            <CountMoney value={value} currency={currency} />
                        </p>
                    </div>
                ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
                <div className={`an-chart lg:col-span-2 ${card}`}>
                    <h3 className="font-black">Net cash flow</h3>
                    <div className="h-56 mt-3">
                        {trend.length ? (
                            <ResponsiveContainer>
                                <AreaChart data={trend}>
                                    <defs>
                                        <linearGradient id="sf-net" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0" stopColor="var(--accent)" stopOpacity={0.35} />
                                            <stop offset="1" stopColor="var(--accent)" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="date" {...axis} />
                                    <YAxis width={72} {...axis} tickFormatter={(v: number) => money(v, currency, true)} />
                                    <Tooltip {...tooltip} formatter={(v) => money(Number(v), currency)} />
                                    <Area type="monotone" dataKey="Net" stroke="var(--accent)" strokeWidth={3} fill="url(#sf-net)" dot={trend.length === 1} animationDuration={1600} />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : empty}
                    </div>
                </div>

                <div className={`an-chart ${card}`}>
                    <h3 className="font-black">Income vs expenses</h3>
                    <p className="text-xs text-[var(--sf-muted)]">Solid: income · Faded: expenses</p>
                    <div className="h-56 mt-3">
                        {trend.length ? (
                            <ResponsiveContainer>
                                <BarChart data={trend}>
                                    <XAxis dataKey="date" {...axis} />
                                    <Tooltip {...tooltip} cursor={{ fill: "var(--sf-surface-2)" }} formatter={(v) => money(Number(v), currency)} />
                                    <Bar dataKey="Income" fill="var(--accent)" radius={[6, 6, 0, 0]} maxBarSize={28} animationDuration={1200} />
                                    <Bar dataKey="Expenses" fill="var(--accent)" fillOpacity={0.4} radius={[6, 6, 0, 0]} maxBarSize={28} animationDuration={1200} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : empty}
                    </div>
                </div>

                <div className={`an-chart ${card}`}>
                    <h3 className="font-black">Where it goes</h3>
                    <div className="h-56 mt-3 flex items-center gap-3">
                        {byCategory.length ? (
                            <>
                                <div className="h-full flex-1 min-w-0">
                                    <ResponsiveContainer>
                                        <PieChart>
                                            <Pie data={byCategory} dataKey="value" innerRadius="60%" outerRadius="90%" paddingAngle={3} stroke="none" animationDuration={1300}>
                                                {byCategory.map((c, i) => <Cell key={c.name} fill="var(--accent)" fillOpacity={SHADES[i % SHADES.length]} />)}
                                            </Pie>
                                            <Tooltip {...tooltip} formatter={(v) => money(Number(v), currency)} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <ul className="space-y-1.5 text-sm max-h-full overflow-auto">
                                    {byCategory.map((c, i) => (
                                        <li key={c.name} className="flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--accent)", opacity: SHADES[i % SHADES.length] }} />
                                            <span className="font-semibold">{c.name}</span>
                                            <span className="text-[var(--sf-muted)]">{money(c.value, currency, true)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        ) : <div className="flex-1 h-full">{empty}</div>}
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ------------------------------ budgets ------------------------------- */

function BudgetCard({
    budget,
    spent,
    currency,
    onChange,
}: {
    budget: Budget;
    spent: number;
    currency: string;
    onChange: (categoryId: string, limit: number) => void;
}) {
    const [limit, setLimit] = useState(budget.limit);
    const [max] = useState(() => Math.max(10000, Math.ceil((budget.limit * 2) / 1000) * 1000));
    const used = limit ? spent / limit : 0;
    const commit = () => limit !== budget.limit && onChange(budget.categoryId, limit);

    return (
        <div className={card}>
            <div className="flex items-center justify-between gap-2">
                <h3 className="font-black">{budget.category?.name}</h3>
                <span className={`text-sm font-bold ${used > 1 ? "text-rose-500" : "text-[var(--accent)]"}`}>
                    {used > 1 ? `${money(spent - limit, currency)} over` : `${money(limit - spent, currency)} left`}
                </span>
            </div>
            <div className="mt-3 h-2.5 rounded-full bg-[var(--sf-surface-2)] overflow-hidden">
                <div
                    className="h-full rounded-full transition-[width] duration-700"
                    style={{ width: `${Math.min(100, used * 100)}%`, background: used > 1 ? "#f43f5e" : "var(--theme-gradient)" }}
                />
            </div>
            <p className="mt-3 text-sm text-[var(--sf-muted)]">
                {money(spent, currency)} of {money(limit, currency)} this month
            </p>
            <input
                type="range"
                aria-label={`${budget.category?.name} monthly limit`}
                min={0}
                max={max}
                step={500}
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                onPointerUp={commit}
                onKeyUp={commit}
                className="mt-2 w-full accent-[var(--accent)]"
            />
            <p className="text-xs text-[var(--sf-muted)]">Slide to change. Slide to zero to remove.</p>
        </div>
    );
}

export function Budgets({
    budgets,
    transactions,
    currency,
    onChange,
}: {
    budgets: Budget[];
    transactions: Transaction[];
    currency: string;
    onChange: (categoryId: string, limit: number) => void;
}) {
    const month = isoDay().slice(0, 7);
    if (!budgets.length) {
        return (
            <div className={`${card} text-center`}>
                <Target size={36} className="mx-auto text-[var(--accent)]" />
                <p className="mt-3 text-xl font-bold">No budgets yet</p>
                <p className="mt-1 text-[var(--sf-muted)]">On Overview, type “budget food 60000” and save.</p>
            </div>
        );
    }
    return (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {budgets.map((b) => (
                <BudgetCard
                    key={`${b.id}:${b.limit}`}
                    budget={b}
                    currency={currency}
                    onChange={onChange}
                    spent={total(transactions.filter((t) => t.categoryId === b.categoryId && t.date.startsWith(month)), EXPENSE)}
                />
            ))}
        </div>
    );
}
