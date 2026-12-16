import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../lib/supbase";
import type { Review } from "../../types/types";
import { searchTopics } from "./smartSearch";

const BATCH_SIZE = 1000;

/** The schedule list is paginated, so search loads every active topic itself. */
export function useScheduleSearch() {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [topics, setTopics] = useState<Review[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    // Topics removed while a request is still running must not come back.
    const removedIdsRef = useRef(new Set<string>());
    const deferredQuery = useDeferredValue(query);

    useEffect(() => {
        if (!isOpen) return;
        let isCurrent = true;

        const loadTopics = async () => {
            setError(null);
            const loaded: Review[] = [];

            try {
                for (; ;) {
                    const { data, error: queryError, count } = await supabase
                        .from("to_review")
                        .select("*", { count: "exact" })
                        .eq("is_reviewed", false)
                        .order("scheduled_at", { ascending: true })
                        .order("id", { ascending: true })
                        .range(loaded.length, loaded.length + BATCH_SIZE - 1);

                    if (!isCurrent) return;
                    if (queryError) throw queryError;

                    loaded.push(...(data ?? []));
                    if (!data?.length || loaded.length >= (count ?? 0)) break;
                }

                setTopics(loaded.filter(topic => !removedIdsRef.current.has(topic.id)));
            } catch (loadError) {
                console.error("Failed to load topics for search:", loadError);
                if (isCurrent) setError("Unable to search your topics.");
            }
        };

        void loadTopics();

        return () => {
            isCurrent = false;
        };
    }, [isOpen, reloadKey]);

    const results = useMemo(
        () => searchTopics(topics ?? [], deferredQuery),
        [topics, deferredQuery]
    );

    const open = useCallback(() => setIsOpen(true), []);

    const close = useCallback(() => {
        setIsOpen(false);
        setQuery("");
        setTopics(null);
        setError(null);
    }, []);

    const reload = useCallback(() => setReloadKey(key => key + 1), []);

    const removeTopic = useCallback((id: string) => {
        removedIdsRef.current.add(id);
        setTopics(current => current?.filter(topic => topic.id !== id) ?? null);
    }, []);

    return {
        isOpen,
        open,
        close,
        query,
        setQuery,
        topics,
        error,
        results,
        reload,
        removeTopic,
    };
}