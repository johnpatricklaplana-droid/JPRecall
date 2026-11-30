import { RotateCcw, Trash2 } from "lucide-react";
import ReviewSchedulePicker from "../ReviewSchedulePicker";
import { formatMemoryDate, type ReviewIntervalId } from "../../helpers/dateHelper";
import type { Review } from "../../types/types";

export const MEMORY_ROW_GRID =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 sm:grid-cols-[minmax(0,1fr)_112px_212px] sm:gap-x-4";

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
        <div className={isOpen ? "bg-[#F6F7FE]" : ""}>
            <article
                className={`${MEMORY_ROW_GRID} min-h-[60px] py-3 transition-colors ${isOpen ? "" : "hover:bg-[#FAFAFD]"}`}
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
                        onClick={() => onToggleReschedule(topic)}
                        className={`inline-flex h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 px-3 text-[13px] font-medium text-blue-700 transition-colors hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${isOpen ? "bg-blue-50" : "bg-white"}`}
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
                        onClick={() => onRequestDelete(topic)}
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
