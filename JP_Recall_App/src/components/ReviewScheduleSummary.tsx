import { useEffect, useState } from "react";
import { addDays, formatDate } from "../helpers/dateHelper";
import { supabase } from "../lib/supbase";
import SkeletonBlock from "./SkeletonBlock";

type ReviewCounts = {
    total: number;
    today: number;
    past: number;
    future: number;
};

type ReviewScheduleSummaryProps = {
    counts: ReviewCounts;
    isLoading: boolean;
    hasError: boolean;
};

// Seven-day strip: how many topics are due on each day, starting today.
export default function ReviewScheduleSummary({
    counts,
    isLoading,
    hasError,
}: Readonly<ReviewScheduleSummaryProps>) {
    const [dayCounts, setDayCounts] = useState<Record<string, number> | null>(null);
    const days = Array.from({ length: 7 }, (_, index) => addDays(index));
    const firstDay = days[0];
    const lastDay = days[6];

    useEffect(() => {
        if (isLoading) return;
        let isMounted = true;

        const loadWeek = async () => {
            const { data, error } = await supabase
                .from("to_review")
                .select("scheduled_at")
                .eq("is_reviewed", false)
                .gte("scheduled_at", firstDay)
                .lte("scheduled_at", lastDay);

            if (!isMounted) return;

            if (error) {
                console.error("Failed to load the week overview:", error);
                setDayCounts(null);
                return;
            }

            const next: Record<string, number> = {};
            for (const { scheduled_at } of data ?? []) {
                next[scheduled_at] = (next[scheduled_at] ?? 0) + 1;
            }
            setDayCounts(next);
        };

        void loadWeek();

        return () => {
            isMounted = false;
        };
    }, [isLoading, counts.total, counts.today, counts.future, firstDay, lastDay]);

    return (
        <section aria-label="This week">
            <ul className="grid grid-cols-7 gap-1 sm:gap-2">
                {days.map((day, index) => {
                    const isToday = index === 0;
                    // Overdue topics need attention today, so today includes them.
                    const count = isToday
                        ? counts.today + counts.past
                        : dayCounts?.[day] ?? 0;
                    const isUnknown = hasError || (!isToday && dayCounts === null);

                    return (
                        <li
                            key={day}
                            aria-current={isToday ? "date" : undefined}
                            className={`flex min-h-28 min-w-0 flex-col items-center justify-between rounded-[18px] border px-1 py-3 ${isToday
                                ? "border-blue-600 bg-[var(--accent-fill)] text-[#25120a]"
                                : "border-[var(--border-subtle)] text-[var(--text-primary)]"
                                }`}
                        >
                            <span className="text-xs">{formatDate(day, { weekday: "short" })}</span>
                            {isLoading ? (
                                <SkeletonBlock className="h-7 w-5" />
                            ) : (
                                <span className="text-[28px] font-bold leading-none tabular-nums">
                                    {isUnknown ? "—" : count}
                                </span>
                            )}
                            <span className="h-4 text-[11px]">
                                {isToday && !isLoading && !hasError && counts.past > 0
                                    ? `${counts.past} late`
                                    : ""}
                            </span>
                        </li>
                    );
                })}
            </ul>

            {!isLoading && !hasError && (
                <p className="mt-3 text-xs text-[var(--text-secondary)]">
                    {counts.total} total: {counts.today} today, {counts.past} overdue, {counts.future} upcoming
                </p>
            )}
        </section>
    );
}