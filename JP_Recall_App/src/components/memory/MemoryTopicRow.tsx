import { RotateCcw, Trash2 } from "lucide-react";
import ReviewSchedulePicker from "../ReviewSchedulePicker";
import { formatRelativeDay } from "../../helpers/relativeDate";
import type { ReviewIntervalId } from "../../helpers/dateHelper";
import type { Review } from "../../types/types";

export const MEMORY_ROW_GRID =
    "flex items-center gap-2 px-3 sm:gap-4 sm:px-5";

type MemoryTopicRowProps = {
    topic: Review;
    isOpen: boolean;
    isMoving: boolean;
    reviewInterval: ReviewIntervalId;
    customReviewDate: string;
    dateError: string;
    onToggleReschedule: (topic: Review) => void;
    onRequestDelete: (topic: Review) => void;
    onIntervalChange: (interval: ReviewIntervalId) => void;
    onCustomDateChange: (date: string) => void;
    onCancelReschedule: () => void;
    onReturnToReview: (topic: Review) => void;
};

export default function MemoryTopicRow({
    topic,
    isOpen,
    isMoving,
    reviewInterval,
    customReviewDate,
    dateError,
    onToggleReschedule,
    onRequestDelete,
    onIntervalChange,
    onCustomDateChange,
    onCancelReschedule,
    onReturnToReview,
}: Readonly<MemoryTopicRowProps>) {
    return (
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-muted)]">
            <article className={`${MEMORY_ROW_GRID} min-h-[60px] py-2`}>
                <h3
                    title={topic.name}
                    className="min-w-0 flex-1 truncate text-base font-medium text-slate-900"
                >
                    {topic.name}
                </h3>

                <span className="shrink-0 text-xs text-slate-500 sm:w-28 sm:text-sm">
                    {formatRelativeDay(topic.created_at)}
                </span>

                <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-label={isOpen ? `Cancel returning ${topic.name}` : `Return ${topic.name} to review`}
                    title={isOpen ? "Cancel" : "Return to review"}
                    onClick={() => onToggleReschedule(topic)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--accent-text)] transition-colors hover:bg-[var(--hover-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                    <RotateCcw className="h-5 w-5" aria-hidden="true" />
                </button>

                <button
                    type="button"
                    aria-label={`Delete ${topic.name}`}
                    title="Delete"
                    onClick={() => onRequestDelete(topic)}
                    className="icon-danger flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                </button>
            </article>

            {isOpen && (
                <div className="px-4 pb-5 pt-1">
                    <ReviewSchedulePicker
                        groupName={`review-interval-${topic.id}`}
                        interval={reviewInterval}
                        customDate={customReviewDate}
                        dateError={dateError}
                        onIntervalChange={onIntervalChange}
                        onCustomDateChange={onCustomDateChange}
                    />

                    <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={onCancelReschedule}
                            disabled={isMoving}
                            className="h-[38px] rounded-lg border border-[#D9DDE7] bg-white px-4 text-sm font-medium text-[#475569] transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => onReturnToReview(topic)}
                            disabled={isMoving}
                            className="h-[38px] rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isMoving ? "Scheduling..." : "Save and return"}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}