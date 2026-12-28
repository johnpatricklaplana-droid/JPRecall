import { Check, ExternalLink } from "lucide-react";
import { getDateStatus, type DateStatus } from "../helpers/dateHelper";
import { normalizeExternalUrl } from "../helpers/urlHelper";
import type { Review } from "../types/types";
import ReviewActionMenu from "./ReviewActionMenu";

type DynamicBoxProps = {
    review: Review;
    onRequestDelete: (review: Review) => void;
    onRequestEdit: (review: Review) => void;
    onMarkReviewed: (review: Review) => void;
    markingReviewId: string | null;
};

function formatScheduledDate(value: string) {
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

function getDaysOverdue(value: string) {
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);

    const now = new Date();
    const today = Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    const dueDate = Date.UTC(year, month - 1, day);

    return Math.max(1, Math.floor((today - dueDate) / 86400000));
}

export default function DynamicBox({
    review,
    onRequestDelete,
    onRequestEdit,
    onMarkReviewed,
    markingReviewId,
}: Readonly<DynamicBoxProps>) {
    const status = getDateStatus(review.scheduled_at);
    const link = review.link ? normalizeExternalUrl(review.link) : null;

    const daysOverdue =
        status === "past" ? getDaysOverdue(review.scheduled_at) : 0;

    const statusColor: Record<DateStatus, string> = {
        past: "text-[var(--status-overdue-text)]",
        today: "text-[var(--status-today-text)]",
        future: "text-[var(--text-secondary)]",
    };

    const statusLabel =
        status === "past"
            ? `${daysOverdue} ${daysOverdue === 1 ? "day" : "days"} overdue`
            : status === "today"
                ? "Today"
                : `Due ${formatScheduledDate(review.scheduled_at)}`;

    const isMarking = markingReviewId === review.id;

    return (
        <article
            id={`review-${review.id}`}
            tabIndex={-1}
            className="relative flex min-w-0 items-center gap-3 rounded-[18px] bg-[var(--surface-muted)] px-[18px] py-3 outline-none">
            <div className="min-w-0 flex-1">
                <h3 title={review.name} className="truncate font-sans text-[15px] font-semibold text-slate-900">
                    {link ? (
                        <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1.5 hover:text-[var(--accent-text)] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)]"
                        >
                            <span className="truncate">{review.name}</span>
                            <ExternalLink size={14} className="shrink-0" aria-hidden="true" />
                            <span className="sr-only">(opens in a new tab)</span>
                        </a>
                    ) : (
                        review.name
                    )}
                </h3>

                <p className={`mt-1.5 text-xs font-semibold ${statusColor[status]}`}>
                    {statusLabel}
                </p>
            </div>

            <button
                type="button"
                aria-label={`Mark ${review.name} as reviewed`}
                title="Mark as reviewed"
                disabled={markingReviewId !== null}
                onClick={() => onMarkReviewed(review)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--green-soft)] hover:text-[var(--green-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {isMarking ? (
                    <span
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                    />
                ) : (
                    <Check className="h-5 w-5" aria-hidden="true" />
                )}
            </button>

            <ReviewActionMenu
                review={review}
                onDelete={onRequestDelete}
                onEdit={onRequestEdit}
                onMarkReviewed={onMarkReviewed}
                isMarking={isMarking}
            />
        </article>
    );
}