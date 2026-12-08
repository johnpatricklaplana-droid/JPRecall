import { useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "../lib/supbase";
import DeleteMemoryTopicDialog from "../components/memory/DeleteMemoryTopicDialog";
import MemoryTopicRow, { MEMORY_ROW_GRID } from "../components/memory/MemoryTopicRow";
import SkeletonBlock from "../components/SkeletonBlock";
import {
    formatMemoryDate,
    getMinimumReviewDate,
    parseInputDate,
    resolveReviewDate,
    type ReviewIntervalId,
} from "../helpers/dateHelper";
import type { Review } from "../types/types";
import { useMemoryTopics } from "../features/memory-library/useMemoryTopics";

type ActionMessage = {
    type: "success" | "error";
    text: string;
};

export default function LongTermMemoryPage() {
    const [search, setSearch] = useState("");
    const { filteredTopics, isLoading, fetchError, removeTopic } =
        useMemoryTopics(search);
    const [selectedTopic, setSelectedTopic] = useState<Review | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [movingTopicId, setMovingTopicId] = useState<string | null>(null);
    const [reschedulingTopicId, setReschedulingTopicId] = useState<string | null>(null);
    const [reviewInterval, setReviewInterval] = useState<ReviewIntervalId>("1d");
    const [customReviewDate, setCustomReviewDate] = useState("");
    const [dateError, setDateError] = useState("");
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [actionMessage, setActionMessage] = useState<ActionMessage | null>(null);

    const closeDeleteDialog = () => {
        if (isDeleting) return;
        setSelectedTopic(null);
        setDeleteError(null);
    };

    const handleDelete = async () => {
        if (!selectedTopic || isDeleting) return;

        setIsDeleting(true);
        setDeleteError(null);

        try {
            const { data, error } = await supabase
                .from("to_review")
                .update({ deleted_at: new Date().toISOString() })
                .eq("id", selectedTopic.id)
                .is("deleted_at", null)
                .select("id")
                .maybeSingle();

            if (error) {
                console.error("Failed to delete memory topic:", error);
                setDeleteError("Something went wrong. Please try again.");
                return;
            }

            if (!data) {
                setDeleteError("This topic could not be found or you do not have permission to delete it.");
                return;
            }

            removeTopic(selectedTopic.id);
            setSelectedTopic(null);
            setActionMessage({
                type: "success",
                text: `"${selectedTopic.name}" deleted successfully.`,
            });
        } catch (error) {
            console.error("Unexpected memory deletion error:", error);
            setDeleteError("An unexpected error occurred. Please try again.");
        } finally {
            setIsDeleting(false);
        }
    };

    const openReschedule = (topic: Review) => {
        setActionMessage(null);
        setDateError("");
        setReviewInterval("1d");
        setCustomReviewDate("");
        setReschedulingTopicId((current) =>
            current === topic.id ? null : topic.id
        );
    };

    const closeReschedule = () => {
        if (movingTopicId !== null) return;
        setReschedulingTopicId(null);
        setDateError("");
    };

    const handleReturnToReview = async (topic: Review) => {
        if (movingTopicId !== null) return;

        const scheduledAt = resolveReviewDate(reviewInterval, customReviewDate);
        const parsedDate = parseInputDate(scheduledAt);
        const minDate = getMinimumReviewDate();

        if (!parsedDate) {
            setDateError("Choose a valid review date.");
            return;
        }

        if (scheduledAt < minDate) {
            setDateError("Choose a date after today.");
            return;
        }

        setMovingTopicId(topic.id);
        setActionMessage(null);
        setDateError("");

        try {
            const { data, error } = await supabase
                .from("to_review")
                .update({
                    is_reviewed: false,
                    scheduled_at: scheduledAt,
                })
                .eq("id", topic.id)
                .eq("is_reviewed", true)
                .is("deleted_at", null)
                .select("id")
                .maybeSingle();

            if (error) {
                console.error("Failed to return topic to review:", error);
                setActionMessage({
                    type: "error",
                    text: "Failed to return the topic to review. Please try again.",
                });
                return;
            }

            if (!data) {
                setActionMessage({
                    type: "error",
                    text: "Topic was not found or is already in the review schedule.",
                });
                return;
            }

            setReschedulingTopicId(null);
            setActionMessage({
                type: "success",
                text: `"${topic.name}" returned to review for ${formatMemoryDate(scheduledAt)}.`,
            });
        } catch (error) {
            console.error("Unexpected return-to-review error:", error);
            setActionMessage({
                type: "error",
                text: "An unexpected error occurred. Please try again.",
            });
        } finally {
            setMovingTopicId(null);
        }
    };

    return (
        <>
            <div className="min-h-screen bg-[#F7F8FB] font-sans">
                <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
                    <header className="flex flex-wrap items-baseline gap-3">
                        <h1 className="mr-auto text-[30px] font-bold tracking-tight text-slate-900">
                            Memory library
                        </h1>
                        <span className="text-[13px] text-slate-500">
                            {isLoading ? (
                                <SkeletonBlock className="h-3 w-16" />
                            ) : fetchError ? (
                                "— topics"
                            ) : (
                                `${filteredTopics.length} topics`
                            )}
                        </span>
                    </header>

                    <div className="mt-5 flex h-12 items-center gap-3 rounded-full border border-slate-200 px-5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
                        <Search size={18} className="shrink-0 text-slate-500" aria-hidden="true" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search your memory library..."
                            aria-label="Search your memory library"
                            className="h-full w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
                        />
                    </div>

                    <div className="mt-5">
                        {isLoading ? (
                            <div
                                role="status"
                                aria-label="Loading memory library"
                                className="space-y-2"
                            >
                                <span className="sr-only">Loading memory library...</span>
                                {Array.from({ length: 4 }, (_, index) => (
                                    <div
                                        key={index}
                                        aria-hidden="true"
                                        className={`${MEMORY_ROW_GRID} min-h-[68px] rounded-[18px] bg-[var(--surface-muted)] py-3`}
                                    >
                                        <SkeletonBlock className="h-4 w-2/5 max-w-56" />
                                        <div className="flex justify-end gap-2">
                                            <SkeletonBlock className="h-[34px] w-32 rounded-lg" />
                                            <SkeletonBlock className="h-[34px] w-[34px] rounded-lg" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : fetchError ? (
                            <div
                                role="alert"
                                className="m-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-600"
                            >
                                {fetchError}
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {filteredTopics.map(topic => (
                                    <MemoryTopicRow
                                        key={topic.id}
                                        topic={topic}
                                        isOpen={reschedulingTopicId === topic.id}
                                        isMoving={movingTopicId === topic.id}
                                        reviewInterval={reviewInterval}
                                        customReviewDate={customReviewDate}
                                        dateError={dateError}
                                        onToggleReschedule={openReschedule}
                                        onRequestDelete={selectedTopic => {
                                            setDeleteError(null);
                                            setActionMessage(null);
                                            setSelectedTopic(selectedTopic);
                                        }}
                                        onIntervalChange={nextInterval => {
                                            setReviewInterval(nextInterval);
                                            setDateError("");
                                        }}
                                        onCustomDateChange={nextDate => {
                                            setCustomReviewDate(nextDate);
                                            setDateError("");
                                        }}
                                        onCancelReschedule={closeReschedule}
                                        onReturnToReview={selectedTopic => {
                                            void handleReturnToReview(selectedTopic);
                                        }}
                                    />
                                ))}

                                {filteredTopics.length === 0 && (
                                    <div className="px-4 py-12 text-center">
                                        <p className="text-sm font-medium text-[#1B1E2B]">
                                            {search ? "No matching topics found." : "No reviewed topics yet."}
                                        </p>
                                        <p className="mt-1 text-xs text-[#6B7185]">
                                            {search
                                                ? "Try a different search."
                                                : "Completed reviews will appear here."}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {selectedTopic && (
                <DeleteMemoryTopicDialog
                    topic={selectedTopic}
                    error={deleteError}
                    isDeleting={isDeleting}
                    onCancel={closeDeleteDialog}
                    onConfirm={() => void handleDelete()}
                />
            )}

            {actionMessage && (
                <div
                    role="status"
                    className={`fixed bottom-5 right-5 z-[110] flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-xl border bg-white px-4 py-3 shadow-xl shadow-slate-900/10 ${actionMessage.type === "success"
                        ? "border-emerald-200 text-emerald-700"
                        : "border-rose-200 text-rose-600"
                        }`}
                >
                    <p className="text-sm font-medium">{actionMessage.text}</p>
                    <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setActionMessage(null)}
                        className="rounded p-1 opacity-60 hover:bg-slate-100 hover:opacity-100"
                    >
                        ×
                    </button>
                </div>
            )}
        </>
    );
}