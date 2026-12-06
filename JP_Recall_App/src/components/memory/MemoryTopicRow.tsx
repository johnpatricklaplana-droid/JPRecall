import { RotateCcw, Trash2 } from "lucide-react";
import ReviewSchedulePicker from "../ReviewSchedulePicker";
import { formatMemoryDate, type ReviewIntervalId, toInputDate } from "../../helpers/dateHelper";
import type { Review } from "../../types/types";

// created_at is a full timestamp; show it as the local calendar day.
const toStoredDay = (value: string) =>
    value.length === 10 ? value : toInputDate(new Date(value));

export const MEMORY_ROW_GRID =
    "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-[18px]";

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
        <div className="rounded-[18px] bg-[var(--surface-muted)]">
            <article className={`${MEMORY_ROW_GRID} min-h-[68px] py-3`}>
                <div className="min-w-0 flex-1 basis-48">
                    <h3
                        title={topic.name}
                        className="truncate text-[15px] font-semibold text-slate-900"
                    >
                        {topic.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Stored {formatMemoryDate(toStoredDay(topic.created_at))}
                    </p>
                </div>

                <div className="flex items-center justify-end gap-2">
                    <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => onToggleReschedule(topic)}
                        className="inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold text-[var(--accent-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                        <RotateCcw className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                        {isOpen ? "Cancel" : "Return to review"}
                    </button>
                    <button
                        type="button"
                        aria-label={`Delete ${topic.name}`}
                        onClick={() => onRequestDelete(topic)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-red-600 transition-colors hover:bg-[var(--danger-hover-bg)] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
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