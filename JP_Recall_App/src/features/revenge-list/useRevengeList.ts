import { useCallback, useEffect, useMemo, useState } from "react";
import {
    createRevengeTopic,
    deleteRevengeTopic,
    listRevengeTopics,
    updateRevengeTopic,
} from "../../services/revengeService";
import type { RevengeInput, RevengeTopic } from "../../types/revengeTypes";

// Soonest planned attempt first; conquered topics last.
function compareTopics(a: RevengeTopic, b: RevengeTopic) {
    const done = Number(a.revenge_status === "Conquered") - Number(b.revenge_status === "Conquered");
    if (done !== 0) return done;
    const byDate = (a.next_attempt ?? "9999").localeCompare(b.next_attempt ?? "9999");
    return byDate !== 0 ? byDate : b.created_at.localeCompare(a.created_at);
}

export function useRevengeList() {
    const [rows, setRows] = useState<RevengeTopic[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [fetchError, setFetchError] = useState("");

    const load = useCallback(async () => {
        setIsLoading(true);
        setFetchError("");
        try {
            setRows(await listRevengeTopics());
        } catch (error) {
            console.error("Failed to load revenge list:", error);
            setFetchError("Couldn't load your revenge list. Check your connection and try again.");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const topics = useMemo(() => [...rows].sort(compareTopics), [rows]);

    const create = useCallback(async (input: RevengeInput) => {
        const created = await createRevengeTopic(input);
        setRows((current) => [...current, created]);
    }, []);

    const update = useCallback(async (id: string, changes: Partial<RevengeInput>) => {
        const updated = await updateRevengeTopic(id, changes);
        setRows((current) => current.map((row) => (row.id === id ? updated : row)));
    }, []);

    const remove = useCallback(async (id: string) => {
        await deleteRevengeTopic(id);
        setRows((current) => current.filter((row) => row.id !== id));
    }, []);

    return { topics, isLoading, fetchError, reload: load, create, update, remove };
}