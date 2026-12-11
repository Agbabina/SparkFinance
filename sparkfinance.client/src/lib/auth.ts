// Talks to SparkFinance.Server's AuthController:
//   POST /api/auth/register  { userName, email, password } -> 200 User JSON | 400 "message"
//   POST /api/auth/login     { userName, password }        -> 200 JWT (plain text) | 400 "message"
// Requests go to "/api/..." and the Vite dev proxy forwards them to the ASP.NET server.
// Set VITE_API_URL (e.g. "https://localhost:7136") only if you want to skip the proxy.

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";
const TOKEN_KEY = "sparkfinance_token";

export class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

/* ---------------------------- token storage ---------------------------- */

export function getToken(): string | null {
    try {
        return localStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
}

function saveToken(token: string) {
    try {
        localStorage.setItem(TOKEN_KEY, token);
    } catch {
        /* storage blocked: the user just won't stay logged in after a refresh */
    }
}

export function logout() {
    try {
        localStorage.removeItem(TOKEN_KEY);
    } catch {
        /* ignore */
    }
}

type JwtPayload = Record<string, unknown> & { exp?: number };

function decodeToken(token: string): JwtPayload | null {
    try {
        const part = token.split(".")[1];
        const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
        const json = decodeURIComponent(
            atob(padded)
                .split("")
                .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
                .join("")
        );
        return JSON.parse(json);
    } catch {
        return null;
    }
}

/** True when there is a token and it hasn't expired (your server issues 1-day tokens). */
export function isAuthenticated(): boolean {
    const token = getToken();
    if (!token) return false;
    const payload = decodeToken(token);
    if (!payload) return false;
    if (payload.exp && payload.exp * 1000 < Date.now()) {
        logout();
        return false;
    }
    return true;
}

/** Username from the token. .NET writes ClaimTypes.Name as "unique_name" by default. */
export function getCurrentUserName(): string {
    const payload = decodeToken(getToken() ?? "");
    if (!payload) return "";
    const name =
        payload["unique_name"] ??
        payload["name"] ??
        payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"];
    return typeof name === "string" ? name : "";
}

export function getCurrentUserRole(): string {
    const payload = decodeToken(getToken() ?? "");
    if (!payload) return "";
    const role =
        payload["role"] ??
        payload["roles"] ??
        payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
    return typeof role === "string" ? role : "";
}

/* ------------------------------ requests ------------------------------- */

// Your controller returns BadRequest("text"), but [ApiController] validation
// returns ProblemDetails JSON. This turns either into one readable message.
async function readError(res: Response): Promise<string> {
    const text = await res.text();
    if (!text) return `Something went wrong (${res.status}). Please try again.`;
    try {
        const data = JSON.parse(text);
        if (typeof data === "string") return data;
        if (data?.errors && typeof data.errors === "object") {
            const first = Object.values(data.errors as Record<string, string[]>).flat()[0];
            if (first) return first;
        }
        if (data?.message) return data.message;
        if (data?.Message) return data.Message;
        if (data?.title) return data.title;
    } catch {
        /* plain text body */
    }
    return text;
}

async function post(path: string, body: unknown): Promise<Response> {
    let res: Response;
    try {
        res = await fetch(`${API_BASE}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
    } catch {
        throw new ApiError("Can't reach the server. Is SparkFinance.Server running?", 0);
    }
    if (!res.ok) throw new ApiError(await readError(res), res.status);
    return res;
}

export async function login(userName: string, password: string): Promise<void> {
    const res = await post("/api/auth/login", { userName, password });
    let token = (await res.text()).trim();
    // handle both text/plain and JSON-quoted responses
    if (token.startsWith('"')) token = JSON.parse(token);
    if (!decodeToken(token)) throw new ApiError("The server sent back an invalid token.", res.status);
    saveToken(token);
}

/** Registers, then logs straight in, because /register returns the user but no token. */
export async function register(userName: string, email: string, password: string): Promise<void> {
    await post("/api/auth/register", { userName, email, password });
    await login(userName, password);
}

/** fetch() with the Bearer token attached. Logs out on 401. */
export async function authFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = getToken();
    let res: Response;
    try {
        res = await fetch(`${API_BASE}${path}`, {
            ...init,
            headers: {
                "Content-Type": "application/json",
                ...(init.headers ?? {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        });
    } catch {
        throw new ApiError("Can't reach the server. Is SparkFinance.Server running?", 0);
    }
    if (res.status === 401) {
        logout();
        throw new ApiError("Your session has expired. Please log in again.", 401);
    }
    if (!res.ok) throw new ApiError(await readError(res), res.status);
    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
}
