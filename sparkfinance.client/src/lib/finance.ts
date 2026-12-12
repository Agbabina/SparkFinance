// Shared types, formatting, and the parser that turns plain text into entries.

export const INCOME = 0;
export const EXPENSE = 1;
export type TxType = typeof INCOME | typeof EXPENSE;

export type Wallet = { id: number; name: string; balance: number; walletType: number; currency: string };
export type Category = { id: string; name: string; type: TxType };
export type Transaction = {
    id: string;
    title: string;
    amount: number;
    type: TxType;
    date: string; // yyyy-MM-dd
    categoryId: string;
    category?: Category | null;
};
export type Budget = { id: string; categoryId: string; limit: number; category?: Category | null };

export type Draft =
    | { kind: "transaction"; title: string; amount: number; type: TxType; category: string; date: string }
    | { kind: "wallet"; name: string; amount: number; walletType: number; currency: string }
    | { kind: "budget"; category: string; amount: number };

export const WALLET_KINDS = ["Cash", "Bank", "Savings", "Other"];

export const CATEGORIES: Record<TxType, { name: string; words: RegExp }[]> = {
    [EXPENSE]: [
        { name: "Food", words: /\b(food|lunch|dinner|breakfast|rice|shawarma|pizza|groceries|snacks?|drinks?|coffee|restaurant|market)\b/i },
        { name: "Transport", words: /\b(transport|uber|bolt|taxi|bus|fuel|petrol|diesel|fare|flight|keke|okada)\b/i },
        { name: "Bills", words: /\b(bills?|light|electricity|nepa|water|data|airtime|internet|wifi|subscription|netflix|dstv)\b/i },
        { name: "Rent", words: /\b(rent|landlord)\b/i },
        { name: "Shopping", words: /\b(shopping|clothes|shoes?|shirt|bag|phone|laptop|gadgets?)\b/i },
        { name: "Health", words: /\b(health|drugs|hospital|pharmacy|doctor|gym)\b/i },
        { name: "Fun", words: /\b(fun|movies?|cinema|games?|party|club|outing)\b/i },
        { name: "Education", words: /\b(education|school|fees|books?|course|tuition)\b/i },
        { name: "Other", words: /\b(other)\b/i },
    ],
    [INCOME]: [
        { name: "Salary", words: /\b(salary|wages?|paycheck|payday)\b/i },
        { name: "Freelance", words: /\b(freelance|client|gig|contract|project)\b/i },
        { name: "Sales", words: /\b(sold|sales?)\b/i },
        { name: "Gifts", words: /\b(gift|gifted|dash)\b/i },
        { name: "Other income", words: /\b(refund|interest|dividend|bonus|allowance)\b/i },
    ],
};

const INCOME_HINT = /\b(salary|received|recieved|got|earned|income|refund|sold|bonus|dividend|allowance|paycheck|wages?|freelance)\b|\bpaid me\b|^\s*\+/i;

export function isoDay(daysAgo = 0): string {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function money(amount: number, currency: string, compact = false): string {
    try {
        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency,
            notation: compact ? "compact" : "standard",
            maximumFractionDigits: compact ? 1 : 2,
        }).format(amount);
    } catch {
        return `${amount.toLocaleString()} ${currency}`;
    }
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Pulls a date out of the text ("yesterday", "3 days ago", 2026-12-01). */
function takeDate(text: string): [string, string] {
    const iso = text.match(/\b\d{4}-\d{2}-\d{2}\b/);
    if (iso && !Number.isNaN(Date.parse(iso[0]))) return [iso[0], text.replace(iso[0], " ")];
    const ago = text.match(/\b(\d{1,3}) days? ago\b/i);
    if (ago) return [isoDay(Number(ago[1])), text.replace(ago[0], " ")];
    if (/\byesterday\b/i.test(text)) return [isoDay(1), text.replace(/\byesterday\b/i, " ")];
    return [isoDay(0), text.replace(/\btoday\b/i, " ")];
}

/** Finds the money amount: 4500, 4,500, 4.5k, 2m, ₦900. */
function takeAmount(text: string): [number, string] {
    const found = [...text.matchAll(/([₦$£€])?\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s?(k|m)?(?![a-z\d])/gi)];
    if (!found.length) return [0, text];
    const value = (m: RegExpMatchArray) =>
        Number(m[2].replace(/,/g, "") + (m[3] ?? "")) *
        (m[4]?.toLowerCase() === "k" ? 1_000 : m[4]?.toLowerCase() === "m" ? 1_000_000 : 1);
    // prefer one marked as money, otherwise the biggest ("2 pizzas 9000")
    const marked = found.find((m) => m[1] || m[4]);
    const best = marked ?? found.reduce((a, b) => (value(b) > value(a) ? b : a));
    return [value(best), text.slice(0, best.index) + " " + text.slice(best.index! + best[0].length)];
}

export function parseLine(line: string, currency: string): Draft | null {
    const raw = line.trim();
    if (!raw) return null;

    const wallet = raw.match(/^wallet\s+(.*)$/i);
    if (wallet) {
        const [amount, rest] = takeAmount(wallet[1]);
        const code = rest.match(/\b(NGN|USD|GBP|EUR|GHS|KES|ZAR|CAD)\b/i)?.[0];
        const kind = WALLET_KINDS.findIndex((k) => new RegExp(`\\b${k}\\b`, "i").test(rest));
        const name = rest.replace(code ?? "", "").replace(/\s+/g, " ").trim();
        return {
            kind: "wallet",
            name: capitalise(name || "My wallet"),
            amount,
            walletType: kind === -1 ? 1 : kind,
            currency: (code ?? currency).toUpperCase(),
        };
    }

    const budget = raw.match(/^budget\s+(.*)$/i);
    if (budget) {
        const [amount, rest] = takeAmount(budget[1]);
        const known = CATEGORIES[EXPENSE].find((c) => c.words.test(rest));
        return { kind: "budget", category: known?.name ?? (capitalise(rest.trim()) || "Other"), amount };
    }

    const [date, noDate] = takeDate(raw);
    const [amount, noAmount] = takeAmount(noDate);
    const type: TxType = INCOME_HINT.test(raw) ? INCOME : EXPENSE;
    const category =
        CATEGORIES[type].find((c) => c.words.test(raw))?.name ?? (type === INCOME ? "Other income" : "Other");
    const title = noAmount
        .replace(/^\s*[+-]/, "")
        .replace(/\b(i|spent|paid|bought|received|recieved|got|earned|for|on|of|the|a|an|from|naira)\b/gi, " ")
        .replace(/[₦$£€]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    return { kind: "transaction", title: capitalise(title || category), amount, type, category, date };
}
