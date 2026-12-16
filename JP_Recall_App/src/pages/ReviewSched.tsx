import { useEffect, useState } from "react";
import { Check, Plus, Search, TriangleAlert } from "lucide-react";
import { supabase } from "../lib/supbase";
import DeleteReviewDialog from "../components/DeleteReviewDialog";
import DynamicBox from "../components/DynamicBox";
import LogStudyModal from "../components/LogStudyModal";
import ReviewScheduleSummary from "../components/ReviewScheduleSummary";
import ReviewSearchPalette from "../components/ReviewSearchPalette";
import SkeletonBlock from "../components/SkeletonBlock";
import { useReviewSchedule } from "../features/review-schedule/useReviewSchedule";
import { useScheduleSearch } from "../features/review-schedule/useScheduleSearch";
import type { Review } from "../types/types";

type ActionMessage = {
    type: "success" | "error";
    text: string;
};

export default function ReviewSchedulePage() {
    const {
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
    } = useReviewSchedule();
    const [selectedReview, setSelectedReview] = useState<Review | null>(null);
    const [isLogStudyOpen, setIsLogStudyOpen] = useState(false);
    const [editingReview, setEditingReview] = useState<Review | null>(null);

    const [isDeleting, setIsDeleting] = useState(false);
    const [markingReviewId, setMarkingReviewId] = useState<string | null>(null);

    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [actionMessage, setActionMessage] = useState<ActionMessage | null>(null);

    const search = useScheduleSearch();
    const isDialogOpen = isLogStudyOpen || Boolean(editingReview) || Boolean(selectedReview);

    const openSearch = search.open;
    const [jumpToId, setJumpToId] = useState<string | null>(null);

    // Scroll to the topic picked in search, loading more of the list until it is there.
    useEffect(() => {
        if (!jumpToId || isLoading) return;

        if (reviews.some(review => review.id === jumpToId)) {
            const row = document.getElementById(`review-${jumpToId}`);
            const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

            row?.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
            row?.focus({ preventScroll: true });
            // An outline that fades, so the eye finds the row.
            row?.animate(
                [
                    { boxShadow: "0 0 0 2px var(--accent-fill)", offset: 0 },
                    { boxShadow: "0 0 0 2px var(--accent-fill)", offset: 0.7 },
                    { boxShadow: "0 0 0 2px transparent", offset: 1 },
                ],
                { duration: 2400 }
            );
            setJumpToId(null);
        } else if (hasMoreReviews && !loadMoreError) {
            if (!isLoadingMore) void loadMore();
        } else {
            setJumpToId(null);
            setActionMessage({ type: "error", text: "Couldn't load that topic. Please try again." });
        }
    }, [jumpToId, reviews, isLoading, isLoadingMore, hasMoreReviews, loadMoreError, loadMore]);

    // "/" or Ctrl/Cmd+K opens search from anywhere on the page.
    useEffect(() => {
        const handleShortcut = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement;
            const isTyping = target.closest("input, textarea, select, [contenteditable='true']");
            const isShortcut =
                ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") ||
                (event.key === "/" && !isTyping && !event.ctrlKey && !event.metaKey);

            if (!isShortcut || isDialogOpen) return;
            event.preventDefault();
            if (!search.isOpen) openSearch();
        };

        document.addEventListener("keydown", handleShortcut);
        return () => document.removeEventListener("keydown", handleShortcut);
    });

    const requestEditReview = (review: Review) => {
        setActionMessage(null);
        setEditingReview(review);
    };

    // Mark a topic as reviewed.
    const handleMarkReviewed = async (review: Review) => {
        if (markingReviewId !== null) return;

        setMarkingReviewId(review.id);
        setActionMessage(null);

        try {
            const { data, error } = await supabase.rpc("mark_topic_reviewed", {
                p_review_id: review.id,
            });

            if (error) {
                console.error("Failed to mark topic as reviewed:", error);

                setActionMessage({
                    type: "error",
                    text: "Failed to mark topic as reviewed. Please try again.",
                });

                return;
            }

            if (!data) {
                setActionMessage({
                    type: "error",
                    text: "Topic was not found or has already been reviewed.",
                });

                return;
            }

            removeReview(review);

            setActionMessage({
                type: "success",
                text: `"${review.name}" marked as reviewed.`,
            });
        } catch (error) {
            console.error("Unexpected review update error:", error);

            setActionMessage({
                type: "error",
                text: "An unexpected error occurred. Please try again.",
            });
        } finally {
            setMarkingReviewId(null);
        }
    };

    // Open delete confirmation.
    const requestDeleteReview = (review: Review) => {
        setDeleteError(null);
        setActionMessage(null);
        setSelectedReview(review);
    };

    // Close delete confirmation.
    const closeDeleteDialog = () => {
        if (isDeleting) return;

        setSelectedReview(null);
        setDeleteError(null);
    };

    // Permanently delete a topic.
    const handleDeleteReview = async () => {
        if (!selectedReview || isDeleting) return;

        const reviewToDelete = selectedReview;

        setIsDeleting(true);
        setDeleteError(null);

        try {
            const { data, error } = await supabase
                .from("to_review")
                .delete()
                .eq("id", reviewToDelete.id)
                .select("id")
                .maybeSingle();

            if (error) {
                console.error("Failed to delete review:", error);

                setDeleteError(
                    "Something went wrong. Please try again."
                );

                return;
            }

            if (!data) {
                setDeleteError(
                    "This topic could not be found or you don't have permission to delete it."
                );

                return;
            }

            removeReview(reviewToDelete);

            setSelectedReview(null);

            setActionMessage({
                type: "success",
                text: "Topic deleted successfully.",
            });
        } catch (error) {
            console.error("Unexpected deletion error:", error);

            setDeleteError(
                "An unexpected error occurred. Please try again."
            );
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <>
            <div className="relative min-h-screen overflow-x-clip bg-[#F6F7FC] font-sans">
                <div className="relative mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
                    <header className="flex flex-wrap items-center gap-3">
                        <h1 className="mr-auto text-[30px] font-bold tracking-tight text-slate-900">
                            Your week
                        </h1>

                        <button
                            type="button"
                            aria-label="Search"
                            aria-haspopup="dialog"
                            title="Search (press /)"
                            onClick={openSearch}
                            className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 text-slate-900 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                            <Search className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsLogStudyOpen(true)}
                            className="inline-flex h-12 items-center gap-2 rounded-full bg-blue-600 px-6 text-sm font-bold text-white transition-colors hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        >
                            <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                            Log study
                        </button>
                    </header>

                    <div className="mt-7 space-y-7">
                        <ReviewScheduleSummary
                            counts={reviewCounts}
                            isLoading={isLoading}
                            hasError={Boolean(fetchError)}
                        />

                        <section className="min-w-0">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-[17px] font-semibold text-slate-900">
                                    Review Schedule
                                </h2>

                                {!isLoading && !fetchError && (
                                    <span aria-live="polite" className="text-xs tabular-nums text-slate-500">
                                        Loaded {reviews.length} of {reviewCounts.total}
                                    </span>
                                )}
                            </div>

                            <div className="mt-3">
                                {isLoading ? (
                                    <div
                                        role="status"
                                        aria-label="Loading review schedule"
                                        className="divide-y divide-slate-100"
                                    >
                                        <span className="sr-only">Loading review schedule...</span>
                                        {Array.from({ length: 5 }, (_, index) => (
                                            <div
                                                key={index}
                                                aria-hidden="true"
                                                className="flex min-w-0 items-center gap-3 px-3 py-4"
                                            >
                                                <SkeletonBlock className="h-2 w-2 shrink-0 rounded-full" />
                                                <div className="min-w-0 flex-1">
                                                    <SkeletonBlock className="h-4 w-2/5 max-w-48" />
                                                    <SkeletonBlock className="mt-2 h-3 w-28" />
                                                </div>
                                                <SkeletonBlock className="h-3 w-16 shrink-0" />
                                            </div>
                                        ))}
                                    </div>
                                ) : fetchError ? (
                                    <div
                                        role="alert"
                                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-600"
                                    >
                                        <p>{fetchError}</p>
                                        <button
                                            type="button"
                                            onClick={refresh}
                                            className="mt-3 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                                        >
                                            Try again
                                        </button>
                                    </div>
                                ) : reviewCounts.total === 0 ? (
                                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
                                        <p className="text-sm font-medium text-slate-700">
                                            No topics to review.
                                        </p>

                                        <p className="mt-1 text-xs text-slate-400">
                                            Your review schedule is currently empty.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {reviews.map(review => (
                                            <DynamicBox
                                                key={review.id}
                                                review={review}
                                                onRequestDelete={requestDeleteReview}
                                                onRequestEdit={requestEditReview}
                                                onMarkReviewed={handleMarkReviewed}
                                                markingReviewId={markingReviewId}
                                            />
                                        ))}
                                        {hasMoreReviews && (
                                            <div
                                                ref={loadMoreRef}
                                                className="flex min-h-12 items-center justify-center px-3 py-3"
                                            >
                                                {isLoadingMore ? (
                                                    <span
                                                        role="status"
                                                        className="flex items-center gap-2 text-xs text-slate-500"
                                                    >
                                                        <span
                                                            aria-hidden="true"
                                                            className="h-4 w-4 animate-spin rounded-full border-2 border-blue-100 border-t-blue-600 motion-reduce:animate-none"
                                                        />
                                                        Loading more reviews...
                                                    </span>
                                                ) : loadMoreError ? (
                                                    <div
                                                        role="alert"
                                                        className="flex items-center gap-3 text-xs text-rose-600"
                                                    >
                                                        <span>{loadMoreError}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setLoadMoreError(null)}
                                                            className="font-semibold underline underline-offset-2"
                                                        >
                                                            Try again
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => void loadMore()}
                                                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                                    >
                                                        Load more reviews
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>
                </div>
            </div>

            {search.isOpen && (
                <ReviewSearchPalette
                    query={search.query}
                    onQueryChange={search.setQuery}
                    topics={search.topics}
                    results={search.results}
                    error={search.error}
                    onRetry={search.reload}
                    onClose={search.close}
                    onSelect={(review) => {
                        search.close();
                        setLoadMoreError(null);
                        setJumpToId(review.id);
                    }}
                />
            )}

            {isLogStudyOpen && (
                <LogStudyModal
                    onClose={() => setIsLogStudyOpen(false)}
                    onSaved={refresh}
                />
            )}

            {editingReview && (
                <LogStudyModal
                    review={editingReview}
                    onClose={() => setEditingReview(null)}
                    onSaved={() => {
                        refresh();
                        setActionMessage({ type: "success", text: "Changes saved." });
                    }}
                />
            )}

            {selectedReview && (
                <DeleteReviewDialog
                    review={selectedReview}
                    error={deleteError}
                    isDeleting={isDeleting}
                    onCancel={closeDeleteDialog}
                    onConfirm={() => void handleDeleteReview()}
                />
            )}

            {/* Action notification */}
            {actionMessage && (
                <div
                    role="status"
                    className={`fixed bottom-5 right-5 z-[110] flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-xl border bg-white px-4 py-3 shadow-xl shadow-slate-900/10 ${actionMessage.type === "success"
                        ? "border-emerald-200 text-emerald-700"
                        : "border-rose-200 text-rose-600"
                        }`}
                >
                    {actionMessage.type === "success" ? (
                        <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                    ) : (
                        <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                    )}

                    <p className="min-w-0 text-sm font-medium">
                        {actionMessage.text}
                    </p>

                    <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setActionMessage(null)}
                        className="ml-2 shrink-0 rounded p-1 opacity-60 transition hover:bg-slate-100 hover:opacity-100"
                    >
                        ×
                    </button>
                </div>
            )}
        </>
    );
}