import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Search, Trash2 } from "lucide-react";
import { supabase } from "../lib/supbase";
import ReviewSchedulePicker from "../components/ReviewSchedulePicker";
import SkeletonBlock from "../components/SkeletonBlock";
import {
    formatDate,
    getMinimumReviewDate,
    parseInputDate,
    resolveReviewDate,
    type ReviewIntervalId,
} from "../helpers/dateHelper";
import type { Review } from "../types/types";

type ActionMessage = {
    type: "success" | "error";
    text: string;
};

const formatMemoryDate = (value: string) =>
    formatDate(value, {
        month: "short",
        day: "numeric",
        year: "numeric",
    });

// Shared column layout so the header and every row line up.
const ROW_GRID =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 sm:grid-cols-[minmax(0,1fr)_112px_212px] sm:gap-x-4";

export default function LongTermMemoryPage() {
    const [topics, setTopics] = useState<Review[]>([]);
    const [search, setSearch] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [selectedTopic, setSelectedTopic] = useState<Review | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [movingTopicId, setMovingTopicId] = useState<string | null>(null);
    const [reschedulingTopicId, setReschedulingTopicId] = useState<string | null>(null);
    const [reviewInterval, setReviewInterval] = useState<ReviewIntervalId>("1d");
    const [customReviewDate, setCustomReviewDate] = useState("");
    const [dateError, setDateError] = useState("");
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [actionMessage, setActionMessage] = useState<ActionMessage | null>(null);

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
            topics.filter((topic) =>
                topic.name.toLowerCase().includes(search.toLowerCase())
            ),
        [topics, search]
    );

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
                .delete()
                .eq("id", selectedTopic.id)
                .eq("is_reviewed", true)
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

            setTopics((current) =>
                current.filter((topic) => topic.id !== selectedTopic.id)
            );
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

            setTopics((current) =>
                current.filter((item) => item.id !== topic.id)
            );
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
                <div className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
                    {/* Header */}
                    <header>
                        <h1 className="text-3xl font-semibold tracking-tight text-[#14161F] sm:text-[34px]">
                            Memory Library
                        </h1>
                        <p className="mt-1.5 text-sm text-[#6B7185] sm:text-[15px]">
                            Browse the topics you have already mastered.
                        </p>
                    </header>

                    {/* Search + count */}
                    <div className="mt-6 flex h-[46px] items-center gap-3 rounded-xl border border-[#D9DDE7] bg-white px-4 shadow-sm transition-colors focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                        <Search
                            size={18}
                            className="shrink-0 text-[#8A90A2]"
                            aria-hidden="true"
                        />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search your memory library..."
                            aria-label="Search your memory library"
                            className="h-full w-full min-w-0 bg-transparent text-sm text-[#14161F] outline-none placeholder:text-[#9AA0B2]"
                        />
                        <span className="shrink-0 text-[13px] text-[#6B7185]">
                            {isLoading ? (
                                <SkeletonBlock className="h-3 w-16" />
                            ) : fetchError ? (
                                "— topics"
                            ) : (
                                `${filteredTopics.length} topics`
                            )}
                        </span>
                    </div>

                    {/* Topics table */}
                    <div className="mt-4 overflow-hidden rounded-xl border border-[#E1E4EC] bg-white shadow-sm">
                        <div
                            className={`${ROW_GRID} hidden h-10 border-b border-[#E1E4EC] bg-[#F3F4F9] text-xs font-medium text-[#6B7185] sm:grid`}
                        >
                            <span>Topic</span>
                            <span>Stored</span>
                            <span className="text-right">Actions</span>
                        </div>

                        {isLoading ? (
                            <div
                                role="status"
                                aria-label="Loading memory library"
                                className="divide-y divide-[#ECEEF4]"
                            >
                                <span className="sr-only">Loading memory library...</span>
                                {Array.from({ length: 4 }, (_, index) => (
                                    <div
                                        key={index}
                                        aria-hidden="true"
                                        className={`${ROW_GRID} min-h-[60px] py-3`}
                                    >
                                        <SkeletonBlock className="h-4 w-2/5 max-w-56" />
                                        <SkeletonBlock className="hidden h-3 w-20 sm:block" />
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
                            <div className="divide-y divide-[#ECEEF4]">
                                {filteredTopics.map((topic) => {
                                    const isOpen = reschedulingTopicId === topic.id;

                                    return (
                                        <div
                                            key={topic.id}
                                            className={isOpen ? "bg-[#F6F7FE]" : ""}
                                        >
                                            <article
                                                className={`${ROW_GRID} min-h-[60px] py-3 transition-colors ${isOpen ? "" : "hover:bg-[#FAFAFD]"}`}
                                            >
                                                <div className="min-w-0">
                                                    <h3
                                                        title={topic.name}
                                                        className="truncate text-sm font-medium text-[#1B1E2B] sm:text-[15px]"
                                                    >
                                                        {topic.name}
                                                    </h3>
                                                    <p className="mt-0.5 text-xs text-[#6B7185] sm:hidden">
                                                        Stored {formatMemoryDate(topic.created_at)}
                                                    </p>
                                                </div>

                                                <span className="hidden text-[13px] text-[#6B7185] sm:block">
                                                    {formatMemoryDate(topic.created_at)}
                                                </span>

                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        aria-expanded={isOpen}
                                                        onClick={() => openReschedule(topic)}
                                                        className={`inline-flex h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-200 px-3 text-[13px] font-medium text-indigo-700 transition-colors hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${isOpen ? "bg-indigo-50" : "bg-white"}`}
                                                    >
                                                        <RotateCcw
                                                            className="h-4 w-4"
                                                            strokeWidth={1.8}
                                                            aria-hidden="true"
                                                        />
                                                        {isOpen ? "Cancel" : "Return to review"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label={`Delete ${topic.name}`}
                                                        onClick={() => {
                                                            setDeleteError(null);
                                                            setActionMessage(null);
                                                            setSelectedTopic(topic);
                                                        }}
                                                        className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-[#E1E4EC] bg-white text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                                                    >
                                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </article>

                                            {isOpen && (
                                                <div className="px-4 pb-5 pt-1">
                                                    <ReviewSchedulePicker
                                                        groupName={`review-interval-${topic.id}`}
                                                        interval={reviewInterval}
                                                        customDate={customReviewDate}
                                                        dateError={dateError}
                                                        onIntervalChange={(nextInterval) => {
                                                            setReviewInterval(nextInterval);
                                                            setDateError("");
                                                        }}
                                                        onCustomDateChange={(nextDate) => {
                                                            setCustomReviewDate(nextDate);
                                                            setDateError("");
                                                        }}
                                                    />

                                                    <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                                        <button
                                                            type="button"
                                                            onClick={closeReschedule}
                                                            disabled={movingTopicId === topic.id}
                                                            className="h-[38px] rounded-lg border border-[#D9DDE7] bg-white px-4 text-sm font-medium text-[#475569] transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => void handleReturnToReview(topic)}
                                                            disabled={movingTopicId === topic.id}
                                                            className="h-[38px] rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            {movingTopicId === topic.id
                                                                ? "Scheduling..."
                                                                : "Save and return"}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}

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
                <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/40 px-4 py-6 backdrop-blur-sm">
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-memory-title"
                        aria-describedby="delete-memory-description"
                        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/20"
                    >
                        <h2 id="delete-memory-title" className="text-lg font-semibold text-slate-900">
                            Delete topic?
                        </h2>
                        <p id="delete-memory-description" className="mt-2 text-sm leading-relaxed text-slate-600">
                            This permanently removes the topic from your memory library.
                        </p>
                        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                            <p className="break-words text-sm font-semibold text-slate-800">
                                {selectedTopic.name}
                            </p>
                        </div>
                        {deleteError && (
                            <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600">
                                {deleteError}
                            </div>
                        )}
                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={closeDeleteDialog}
                                disabled={isDeleting}
                                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleDelete}
                                disabled={isDeleting}
                                className="rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </section>
                </div>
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