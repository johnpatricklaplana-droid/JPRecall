import { getDateStatus, type DateStatus } from "../helpers/dateHelper";
import type { Review } from "../types/types";
import ReviewActionMenu from "./ReviewActionMenu";

type DynamicBoxProps = {
    review: Review;
    onRequestDelete: (review: Review) => void;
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
    onMarkReviewed,
    markingReviewId,
}: Readonly<DynamicBoxProps>) {
    const status = getDateStatus(review.scheduled_at);

    const daysOverdue =
        status === "past" ? getDaysOverdue(review.scheduled_at) : 0;

    const styles: Record<DateStatus, { statusText: string }> = {
        today: { statusText: "text-[var(--text-secondary)]" },
        past: { statusText: "text-[var(--rose-text)]" },
        future: { statusText: "text-[var(--text-secondary)]" },
    };

    const style = styles[status];

    const statusLabel =
        status === "past"
            ? `${daysOverdue} ${daysOverdue === 1 ? "day" : "days"} overdue`
            : status === "today"
                ? "Today"
                : "Upcoming";

    return (
        <article className="relative flex min-w-0 items-center gap-3 rounded-[18px] bg-[var(--surface-muted)] px-[18px] py-3">
            <div className="min-w-0 flex-1">
                <h3
                    title={review.name}
                    className="truncate text-[15px] font-semibold text-slate-900"
                >
                    {review.name}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                    Due {formatScheduledDate(review.scheduled_at)}
                    <span className={`ml-3 font-semibold ${style.statusText}`}>
                        {statusLabel}
                    </span>
                </p>
            </div>

            <ReviewActionMenu
                review={review}
                onDelete={onRequestDelete}
                onMarkReviewed={onMarkReviewed}
                isMarking={markingReviewId === review.id}
            />
        </article>
    );
}