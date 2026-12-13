// Load, create, update and delete one kind of record from the API.
import { useCallback, useEffect, useState } from "react";
import { ApiError, authFetch } from "../lib/auth";

export default function useResource<T extends { id: string }>(path: string, onError: (err: unknown) => void) {
    const [items, setItems] = useState<T[] | null>(null);
    const [missing, setMissing] = useState(false); // the server has no such endpoint yet
    const [busy, setBusy] = useState(false);

    const fail = useCallback(
        (err: unknown) => {
            if (err instanceof ApiError && err.status === 404) setMissing(true);
            else onError(err);
        },
        [onError]
    );

    const load = useCallback(async () => {
        try {
            setItems(await authFetch<T[]>(path));
            setMissing(false);
        } catch (err) {
            setItems([]);
            fail(err);
        }
    }, [path, fail]);

    useEffect(() => {
        void load();
    }, [load]);

    /** Returns true when the change was saved. */
    const change = async (method: "POST" | "PUT" | "DELETE", body?: unknown, id?: string) => {
        setBusy(true);
        try {
            await authFetch(id ? `${path}/${id}` : path, { method, body: body ? JSON.stringify(body) : undefined });
            await load();
            return true;
        } catch (err) {
            fail(err);
            return false;
        } finally {
            setBusy(false);
        }
    };

    return { items, missing, busy, change };
}
