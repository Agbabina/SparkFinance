export type Summary = {
    income: number;
    expenses: number;
    estimatedBalance: number;
    monthly: { month: string; income: number; expenses: number }[];
    expensesByCategory: { category: string; amount: number }[];
};

export type Tx = {
    id: string;
    title: string;
    amount: number;
    type: number;
    date: string;
    description?: string | null;
    categoryId: string;
    category?: { name: string } | null;
};

export type Wallet = {
    id: number;
    name: string;
    balance: number;
    walletType: number;
    currency: string;
    createdAt: string;
};

export type Category = { id: string; name: string; type: number };

export type Budget = {
    id: string;
    categoryId: string;
    categoryName: string;
    limit: number;
    spent: number;
    remaining: number;
    percentUsed: number;
};

export type SavingsGoal = {
    id: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string | null;
    percentComplete: number;
};

export const GRADIENT = "var(--accent-gradient)";

export function money(amount: number, currency: string) {
    try {
        return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "NGN" }).format(amount);
    } catch {
        return `${amount.toLocaleString()} ${currency}`;
    }
}

export const compact = (n: number) =>
    new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(n);

export function isoDate(d = new Date()) {
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
