import { getDaysAgo } from "../../helpers/relativeDate";
import type { Review } from "../../types/types";

// Oldest first. Each bar covers a rolling 7-day window that ends today.
const WEEK_LABELS = ["5 wk ago", "4 wk ago", "3 wk ago", "2 wk ago", "Last week", "This week"];
const MAX_BAR_HEIGHT = 84;

export default function MemoryStats({ topics }: Readonly<{ topics: Review[] }>) {
    const weeks = WEEK_LABELS.map(() => 0);

    for (const topic of topics) {
        const weeksAgo = Math.floor(getDaysAgo(topic.created_at) / 7);
        if (weeksAgo < weeks.length) weeks[weeks.length - 1 - weeksAgo] += 1;
    }

    const thisWeek = weeks[weeks.length - 1];
    const highest = Math.max(1, ...weeks);

    return (
        <section
            aria-label="Memory statistics"
            className="mt-6 flex flex-wrap items-end justify-between gap-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6"
        >
            <div>
                <p className="text-[56px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
                    {topics.length}
                </p>
                <p className="mt-3 text-base text-[var(--text-primary)]">
                    {topics.length === 1 ? "topic" : "topics"} in memory
                </p>
                <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                    {thisWeek} added this week
                </p>
            </div>

            <ul className="grid w-full grid-cols-6 items-end gap-2 sm:w-[580px] sm:max-w-full sm:gap-6">
                {weeks.map((count, index) => (
                    <li key={WEEK_LABELS[index]} className="flex min-w-0 flex-col items-center gap-2">
                        <span className="text-[13px] tabular-nums text-[var(--text-primary)]">{count}</span>
                        <span
                            aria-hidden="true"
                            className={`w-full max-w-11 rounded ${index === weeks.length - 1
                                ? "bg-[var(--accent-fill)]"
                                : "bg-[var(--chart-track)]"
                                }`}
                            style={{ height: count === 0 ? 4 : (count / highest) * MAX_BAR_HEIGHT }}
                        />
                        <span className="text-center text-xs text-[var(--text-secondary)]">
                            {WEEK_LABELS[index]}
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}