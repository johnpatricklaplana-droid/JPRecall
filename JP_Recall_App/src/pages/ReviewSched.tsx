import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { supabase } from "../lib/supbase";
import DeleteReviewDialog from "../components/DeleteReviewDialog";
import DynamicBox from "../components/DynamicBox";
import LogStudyModal from "../components/LogStudyModal";
import ReviewScheduleSummary from "../components/ReviewScheduleSummary";
import SkeletonBlock from "../components/SkeletonBlock";
import { useReviewSchedule } from "../features/review-schedule/useReviewSchedule";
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

    const [isDeleting, setIsDeleting] = useState(false);
    const [markingReviewId, setMarkingReviewId] = useState<string | null>(null);

    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [actionMessage, setActionMessage] = useState<ActionMessage | null>(null);

    // Mark a topic as reviewed.
    const handleMarkReviewed = async (review: Review) => {
        if (markingReviewId !== null) return;

        setMarkingReviewId(review.id);
        setActionMessage(null);

        try {
            const { data, error } = await supabase
                .from("to_review")
                .update({ is_reviewed: true })
                .eq("id", review.id)
                .eq("is_reviewed", false)
                .select("id")
                .maybeSingle();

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
                {/* Decorative background swoosh */}
                <svg
                    aria-hidden="true"
                    viewBox="0 0 760 360"
                    fill="none"
                    className="pointer-events-none absolute -right-20 -top-16 h-[360px] w-[760px] max-w-none"
                >
                    <defs>
                        <linearGradient id="bg-swoosh" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="var(--ambient-start)" stopOpacity="0.55" />
                            <stop offset="100%" stopColor="var(--ambient-end)" stopOpacity="0.15" />
                        </linearGradient>
                    </defs>
                    <path
                        d="M760 0V250C660 300 560 190 430 150C330 120 220 150 160 0H760Z"
                        fill="url(#bg-swoosh)"
                    />
                    <path
                        d="M760 0V190C690 230 600 140 500 110C420 86 340 100 290 0H760Z"
                        fill="var(--ambient-fill)"
                        fillOpacity="0.18"
                    />
                </svg>

                <div className="relative mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
                    {/* Header */}
                    <header className="flex justify-end gap-4">

                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                aria-label="Search"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                <Search className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsLogStudyOpen(true)}
                                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,0.7)] transition-colors hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F7FC]"
                            >
                                <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                                Log study
                            </button>
                        </div>
                    </header>

                    <div className="mt-8 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
                        <ReviewScheduleSummary
                            counts={reviewCounts}
                            isLoading={isLoading}
                            hasError={Boolean(fetchError)}
                        />

                        {/* Right column: review schedule */}
                        <section className="min-w-0 rounded-2xl border border-white bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_28px_-16px_rgba(37,99,235,0.18)] sm:p-6">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                                    Review Schedule
                                </h2>

                                {!isLoading && !fetchError && (
                                    <span aria-live="polite" className="text-xs tabular-nums text-slate-400">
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
                                    <div className="divide-y divide-slate-100">
                                        {reviews.map(review => (
                                            <DynamicBox
                                                key={review.id}
                                                review={review}
                                                onRequestDelete={requestDeleteReview}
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

            {isLogStudyOpen && (
                <LogStudyModal
                    onClose={() => setIsLogStudyOpen(false)}
                    onSaved={refresh}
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
                    <svg
                        className="h-5 w-5 shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        {actionMessage.type === "success" ? (
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m5 12 4 4L19 6"
                            />
                        ) : (
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 9v4m0 4h.01M10.3 3.9 2.7 17.2A2 2 0 0 0 4.4 20h15.2a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"
                            />
                        )}
                    </svg>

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