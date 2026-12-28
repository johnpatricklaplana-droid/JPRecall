import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supbase";
import type { Review } from "../../types/types";

type MemoryRow = {
    created_at: string;
    to_review: Omit<Review, "created_at"> | Omit<Review, "created_at">[] | null;
};

export function useMemoryTopics(search: string) {
    const [topics, setTopics] = useState<Review[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);

    useEffect(() => {
        const fetchMemoryTopics = async () => {
            setIsLoading(true);
            setFetchError(null);

            const { data, error } = await supabase
                .from("long_term_memory")
                .select(
                    "created_at, to_review!inner(id,name,scheduled_at,is_reviewed,link)"
                )
                .is("to_review.deleted_at", null)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Failed to fetch long-term memory topics:", error);
                setFetchError("Unable to load your memory library.");
                setTopics([]);
            } else {
                const rows = (data ?? []) as unknown as MemoryRow[];
                const mapped = rows.flatMap(row => {
                    const review = Array.isArray(row.to_review)
                        ? row.to_review[0]
                        : row.to_review;
                    return review ? [{ ...review, created_at: row.created_at }] : [];
                });
                setTopics(mapped);
            }

            setIsLoading(false);
        };

        void fetchMemoryTopics();
    }, []);

    const filteredTopics = useMemo(
        () =>
            topics.filter(topic =>
                topic.name.toLowerCase().includes(search.toLowerCase())
            ),
        [topics, search]
    );

    const removeTopic = useCallback((topicId: string) => {
        setTopics(current => current.filter(topic => topic.id !== topicId));
    }, []);

    return {
        topics,
        filteredTopics,
        isLoading,
        fetchError,
        removeTopic,
    };
}