import { useCallback, useEffect, useRef, useState } from "react";
import { toInputDate } from "../../helpers/dateHelper";
import { supabase } from "../../lib/supbase";
import type { Review } from "../../types/types";

const PAGE_SIZE = 10;

type ReviewCounts = {
    total: number;
    today: number;
    past: number;
    future: number;
};

const EMPTY_REVIEW_COUNTS: ReviewCounts = {
    total: 0,
    today: 0,
    past: 0,
    future: 0,
};

export function useReviewSchedule() {
    const [reviews, setReviews] = useState<Review[]>([]);
    const [reviewCounts, setReviewCounts] = useState<ReviewCounts>(EMPTY_REVIEW_COUNTS);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const loadMoreRef = useRef<HTMLDivElement>(null);
    const isLoadingMoreRef = useRef(false);
    const requestVersionRef = useRef(0);
    const scheduleDateRef = useRef("");
    const loadedTodayRef = useRef(0);
    const loadedOtherRef = useRef(0);
    const loadedIdsRef = useRef(new Set<string>());

    useEffect(() => {
        loadedIdsRef.current = new Set(reviews.map(review => review.id));
    }, [reviews]);

    const refresh = useCallback(() => {
        setRefreshKey(current => current + 1);
    }, []);

    useEffect(() => {
        let isMounted = true;
        const requestVersion = ++requestVersionRef.current;
        isLoadingMoreRef.current = false;

        const fetchReviews = async () => {
            setIsLoading(true);
            setIsLoadingMore(false);
            setFetchError(null);
            setLoadMoreError(null);
            setReviews([]);
            setReviewCounts(EMPTY_REVIEW_COUNTS);
            const todayDate = toInputDate(new Date());
            scheduleDateRef.current = todayDate;
            loadedTodayRef.current = 0;
            loadedOtherRef.current = 0;

            try {
                const [todayPageResult, otherCountResult, pastCountResult, futureCountResult] =
                    await Promise.all([
                        supabase
                            .from("to_review")
                            .select("*", { count: "exact" })
                            .eq("is_reviewed", false)
                            .eq("scheduled_at", todayDate)
                            .order("scheduled_at", { ascending: true })
                            .order("id", { ascending: true })
                            .range(0, PAGE_SIZE - 1),
                        supabase
                            .from("to_review")
                            .select("id", { count: "exact", head: true })
                            .eq("is_reviewed", false)
                            .neq("scheduled_at", todayDate),
                        supabase
                            .from("to_review")
                            .select("id", { count: "exact", head: true })
                            .eq("is_reviewed", false)
                            .lt("scheduled_at", todayDate),
                        supabase
                            .from("to_review")
                            .select("id", { count: "exact", head: true })
                            .eq("is_reviewed", false)
                            .gt("scheduled_at", todayDate),
                    ]);

                const queryError =
                    todayPageResult.error ??
                    otherCountResult.error ??
                    pastCountResult.error ??
                    futureCountResult.error;

                if (queryError) {
                    console.error("Failed to fetch review schedule:", queryError);
                    if (isMounted) {
                        setFetchError("Unable to load your review schedule.");
                    }
                    return;
                }

                const todayReviews = todayPageResult.data ?? [];
                const otherPageSize = Math.max(0, PAGE_SIZE - todayReviews.length);
                let otherReviews: Review[] = [];

                if (otherPageSize > 0) {
                    const { data, error } = await supabase
                        .from("to_review")
                        .select("*")
                        .eq("is_reviewed", false)
                        .neq("scheduled_at", todayDate)
                        .order("scheduled_at", { ascending: true })
                        .order("id", { ascending: true })
                        .range(0, otherPageSize - 1);

                    if (error) {
                        console.error("Failed to fetch the rest of the review schedule:", error);
                        if (isMounted) {
                            setFetchError("Unable to load your review schedule.");
                        }
                        return;
                    }

                    otherReviews = data ?? [];
                }

                if (isMounted && requestVersion === requestVersionRef.current) {
                    loadedTodayRef.current = todayReviews.length;
                    loadedOtherRef.current = otherReviews.length;
                    setReviews([...todayReviews, ...otherReviews]);
                    setReviewCounts({
                        total:
                            (todayPageResult.count ?? todayReviews.length) +
                            (otherCountResult.count ?? otherReviews.length),
                        past: pastCountResult.count ?? 0,
                        today: todayPageResult.count ?? 0,
                        future: futureCountResult.count ?? 0,
                    });
                }
            } catch (error) {
                console.error("Unexpected review fetch error:", error);
                if (isMounted) {
                    setFetchError("An unexpected error occurred while loading reviews.");
                }
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        void fetchReviews();

        return () => {
            isMounted = false;
        };
    }, [refreshKey]);

    const removeReview = useCallback((review: Review) => {
        const status =
            review.scheduled_at === scheduleDateRef.current
                ? "today"
                : review.scheduled_at < scheduleDateRef.current
                    ? "past"
                    : "future";
        requestVersionRef.current += 1;
        // Search can remove a topic the list has not loaded yet. The paging
        // positions only move when a loaded one goes away.
        const wasLoaded = loadedIdsRef.current.delete(review.id);
        if (wasLoaded && status === "today") {
            loadedTodayRef.current = Math.max(0, loadedTodayRef.current - 1);
        } else if (wasLoaded) {
            loadedOtherRef.current = Math.max(0, loadedOtherRef.current - 1);
        }
        setReviews(currentReviews =>
            currentReviews.filter(item => item.id !== review.id)
        );
        setReviewCounts(currentCounts => ({
            total: Math.max(0, currentCounts.total - 1),
            today: Math.max(0, currentCounts.today - (status === "today" ? 1 : 0)),
            past: Math.max(0, currentCounts.past - (status === "past" ? 1 : 0)),
            future: Math.max(0, currentCounts.future - (status === "future" ? 1 : 0)),
        }));
    }, []);

    const loadMore = useCallback(async () => {
        if (
            isLoading ||
            isLoadingMore ||
            isLoadingMoreRef.current ||
            loadMoreError ||
            reviews.length >= reviewCounts.total
        ) {
            return;
        }

        const requestVersion = requestVersionRef.current;
        isLoadingMoreRef.current = true;
        setIsLoadingMore(true);
        setLoadMoreError(null);

        try {
            const todayDate = scheduleDateRef.current;
            const todayRemaining = Math.max(
                0,
                reviewCounts.today - loadedTodayRef.current
            );
            const todayPageSize = Math.min(PAGE_SIZE, todayRemaining);
            let nextReviews: Review[] = [];
            let todayLoaded = 0;

            if (todayPageSize > 0) {
                const { data, error } = await supabase
                    .from("to_review")
                    .select("*")
                    .eq("is_reviewed", false)
                    .eq("scheduled_at", todayDate)
                    .order("scheduled_at", { ascending: true })
                    .order("id", { ascending: true })
                    .range(
                        loadedTodayRef.current,
                        loadedTodayRef.current + todayPageSize - 1
                    );

                if (requestVersion !== requestVersionRef.current) return;
                if (error) {
                    console.error("Failed to load more today's reviews:", error);
                    setLoadMoreError("Unable to load more reviews.");
                    return;
                }
                nextReviews = data ?? [];
                todayLoaded = nextReviews.length;
            }

            const otherPageSize = PAGE_SIZE - nextReviews.length;
            if (otherPageSize > 0) {
                const { data, error } = await supabase
                    .from("to_review")
                    .select("*")
                    .eq("is_reviewed", false)
                    .neq("scheduled_at", todayDate)
                    .order("scheduled_at", { ascending: true })
                    .order("id", { ascending: true })
                    .range(
                        loadedOtherRef.current,
                        loadedOtherRef.current + otherPageSize - 1
                    );

                if (requestVersion !== requestVersionRef.current) return;
                if (error) {
                    console.error("Failed to load more reviews:", error);
                    setLoadMoreError("Unable to load more reviews.");
                    return;
                }
                nextReviews = [...nextReviews, ...(data ?? [])];
                loadedOtherRef.current += data?.length ?? 0;
            }

            loadedTodayRef.current += todayLoaded;
            setReviews(currentReviews => [...currentReviews, ...nextReviews]);
            if (nextReviews.length === 0) {
                setReviewCounts(currentCounts => ({
                    ...currentCounts,
                    total: reviews.length,
                }));
            }
        } catch (error) {
            console.error("Unexpected error loading more reviews:", error);
            if (requestVersion === requestVersionRef.current) {
                setLoadMoreError("An unexpected error occurred while loading more reviews.");
            }
        } finally {
            isLoadingMoreRef.current = false;
            setIsLoadingMore(false);
        }
    }, [
        isLoading,
        isLoadingMore,
        loadMoreError,
        reviewCounts.total,
        reviewCounts.today,
        reviews.length,
    ]);

    const hasMoreReviews = reviews.length < reviewCounts.total;

    useEffect(() => {
        const sentinel = loadMoreRef.current;
        if (
            !sentinel ||
            !hasMoreReviews ||
            isLoading ||
            isLoadingMore ||
            loadMoreError
        ) {
            return;
        }

        const observer = new IntersectionObserver(
            entries => {
                if (entries[0]?.isIntersecting) void loadMore();
            },
            { rootMargin: "240px" }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasMoreReviews, isLoading, isLoadingMore, loadMore, loadMoreError]);

    return {
        reviews,
        reviewCounts,
        isLoading,
        isLoadingMore,
        fetchError,
        loadMoreError,
        setLoadMoreError,
        loadMoreRef,
        hasMoreReviews,
        loadMore,
        refresh,
        removeReview,
    };
}