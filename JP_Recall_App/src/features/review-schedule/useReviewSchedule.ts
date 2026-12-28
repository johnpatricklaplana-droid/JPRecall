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

type ScheduleBucket = "today" | "past" | "future";

type ScheduleCursor = {
    bucketIndex: number;
    offsets: Record<ScheduleBucket, number>;
};

const SCHEDULE_BUCKETS: ScheduleBucket[] = ["today", "past", "future"];

const createScheduleCursor = (): ScheduleCursor => ({
    bucketIndex: 0,
    offsets: { today: 0, past: 0, future: 0 },
});

async function fetchOrderedReviews(
    todayDate: string,
    pageSize: number,
    cursor: ScheduleCursor
) {
    const nextCursor: ScheduleCursor = {
        bucketIndex: cursor.bucketIndex,
        offsets: { ...cursor.offsets },
    };
    const reviews: Review[] = [];

    while (nextCursor.bucketIndex < SCHEDULE_BUCKETS.length && reviews.length < pageSize) {
        const bucketIndex = nextCursor.bucketIndex;
        const bucket = SCHEDULE_BUCKETS[bucketIndex];
        const remaining = pageSize - reviews.length;
        const offset = nextCursor.offsets[bucket];
        let query = supabase
            .from("to_review")
            .select("*")
            .eq("is_reviewed", false);

        if (bucket === "today") query = query.eq("scheduled_at", todayDate);
        if (bucket === "past") query = query.lt("scheduled_at", todayDate);
        if (bucket === "future") query = query.gt("scheduled_at", todayDate);

        const { data, error } = await query
            .order("scheduled_at", { ascending: true })
            .order("id", { ascending: true })
            .range(offset, offset + remaining - 1);

        if (error) return { data: null, error, cursor: nextCursor };

        const page = (data ?? []) as Review[];
        reviews.push(...page);
        nextCursor.offsets[bucket] += page.length;

        if (page.length < remaining) nextCursor.bucketIndex += 1;
    }

    return { data: reviews, error: null, cursor: nextCursor };
}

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
    const scheduleCursorRef = useRef<ScheduleCursor>(createScheduleCursor());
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
            scheduleCursorRef.current = createScheduleCursor();

            try {
                const [pageResult, todayCountResult, pastCountResult, futureCountResult] =
                    await Promise.all([
                        fetchOrderedReviews(
                            todayDate,
                            PAGE_SIZE,
                            scheduleCursorRef.current
                        ),
                        supabase
                            .from("to_review")
                            .select("id", { count: "exact", head: true })
                            .eq("is_reviewed", false)
                            .eq("scheduled_at", todayDate),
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
                    pageResult.error ??
                    todayCountResult.error ??
                    pastCountResult.error ??
                    futureCountResult.error;

                if (queryError) {
                    console.error("Failed to fetch review schedule:", queryError);
                    if (isMounted) {
                        setFetchError("Unable to load your review schedule.");
                    }
                    return;
                }

                if (isMounted && requestVersion === requestVersionRef.current) {
                    const firstPage: Review[] = pageResult.data ?? [];
                    scheduleCursorRef.current = pageResult.cursor;
                    setReviews(firstPage);
                    setReviewCounts({
                        total:
                            (todayCountResult.count ?? 0) +
                            (pastCountResult.count ?? 0) +
                            (futureCountResult.count ?? 0),
                        past: pastCountResult.count ?? 0,
                        today: todayCountResult.count ?? 0,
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
        if (wasLoaded) {
            scheduleCursorRef.current.offsets[status] = Math.max(
                0,
                scheduleCursorRef.current.offsets[status] - 1
            );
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
            const pageResult = await fetchOrderedReviews(
                scheduleDateRef.current,
                PAGE_SIZE,
                scheduleCursorRef.current
            );

            if (requestVersion !== requestVersionRef.current) return;
            if (pageResult.error) {
                console.error("Failed to load more reviews:", pageResult.error);
                setLoadMoreError("Unable to load more reviews.");
                return;
            }

            scheduleCursorRef.current = pageResult.cursor;
            const nextReviews: Review[] = pageResult.data ?? [];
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