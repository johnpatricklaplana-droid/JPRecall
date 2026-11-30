import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supbase";
import type { Review } from "../../types/types";

export function useMemoryTopics(search: string) {
    const [topics, setTopics] = useState<Review[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);

    useEffect(() => {
        const fetchReviewedTopics = async () => {
            setIsLoading(true);
            setFetchError(null);

            const { data, error } = await supabase
                .from("to_review")
                .select("id,name,scheduled_at,created_at,is_reviewed")
                .eq("is_reviewed", true)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Failed to fetch long-term memory topics:", error);
                setFetchError("Unable to load your memory library.");
                setTopics([]);
            } else {
                setTopics(data ?? []);
            }

            setIsLoading(false);
        };

        void fetchReviewedTopics();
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
        filteredTopics,
        isLoading,
        fetchError,
        removeTopic,
    };
}
