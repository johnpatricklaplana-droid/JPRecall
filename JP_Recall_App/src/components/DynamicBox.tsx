import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { getDateStatus, type DateStatus } from "../helpers/dateHelper";
import { normalizeExternalUrl } from "../helpers/urlHelper";
import type { Review } from "../types/types";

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

// A tick with a thick short arm that sweeps up into a fine point. Outlined until the button is pointed at.
function SweepCheck() {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" className="h-6 w-6 [fill-opacity:0] transition-[fill-opacity] group-hover/check:[fill-opacity:1] group-focus-visible/check:[fill-opacity:1]" aria-hidden="true">
            <path d="M3.2 12.3c.9-1.1 2.5-1.2 3.6-.3l2.700 2.4C12.800 10.200 17 6.700 22.500 4.300c-4.700 4.300-8.400 9.200-11.200 14.800-.6 1.1-2 1.3-2.9.5l-5.100-4.800c-.7-.7-.7-1.7-.1-2.500Z" />
        </svg>
    );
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

    // Actions stay hidden until the box is hovered. Touch screens have no hover, so they stay visible there.
    const revealOnHover =
        "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100";
    const actionButton =
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-[opacity,color] focus-visible:outline-2 focus-visible:outline-current disabled:cursor-not-allowed";

    return (
        <article
            id={`review-${review.id}`}
            tabIndex={-1}
            className="group relative flex min-w-0 items-center gap-3 rounded-[18px] bg-[var(--surface-muted)] px-[18px] py-3 outline-none">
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

            <div className="flex shrink-0 items-center">
                <button
                    type="button"
                    aria-label={`Mark ${review.name} as reviewed`}
                    title="Mark as reviewed"
                    disabled={markingReviewId !== null}
                    onClick={() => onMarkReviewed(review)}
                    className={`group/check flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--status-today-text)] transition-opacity focus-visible:outline-2 focus-visible:outline-current disabled:cursor-not-allowed ${isMarking ? "" : revealOnHover}`}
                >
                    {isMarking ? (
                        <span
                            aria-hidden="true"
                            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                        />
                    ) : (
                        <SweepCheck />
                    )}
                </button>

                <button
                    type="button"
                    aria-label={`Edit ${review.name}`}
                    title="Edit"
                    disabled={isMarking}
                    onClick={() => onRequestEdit(review)}
                    className={`${actionButton} ${revealOnHover} enabled:hover:text-[var(--text-primary)]`}
                >
                    <Pencil className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>

                <button
                    type="button"
                    aria-label={`Delete ${review.name}`}
                    title="Delete"
                    disabled={isMarking}
                    onClick={() => onRequestDelete(review)}
                    className={`${actionButton} ${revealOnHover} enabled:hover:text-[var(--status-overdue-text)]`}
                >
                    <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
            </div>
        </article>
    );
}