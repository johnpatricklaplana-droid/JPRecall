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

// Seven-day strip plus a breakdown of pending topics by status.
export default function ReviewScheduleSummary({
    counts,
    isLoading,
    hasError,
}: Readonly<ReviewScheduleSummaryProps>) {
    const [dayCounts, setDayCounts] = useState<Record<string, number> | null>(null);
    const [completed, setCompleted] = useState<number | null>(null);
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

        const loadCompleted = async () => {
            const { count, error } = await supabase
                .from("to_review")
                .select("id", { count: "exact", head: true })
                .eq("is_reviewed", true)
                .is("deleted_at", null);

            if (!isMounted) return;

            if (error) console.error("Failed to count completed topics:", error);
            setCompleted(error ? null : count ?? 0);
        };

        void loadWeek();
        void loadCompleted();

        return () => {
            isMounted = false;
        };
    }, [isLoading, counts.total, counts.today, counts.future, firstDay, lastDay]);

    const statuses = [
        { label: "Overdue", value: counts.past, color: "bg-[var(--status-overdue)]" },
        { label: "Due today", value: counts.today, color: "bg-[var(--status-today)]" },
        { label: "Upcoming", value: counts.future, color: "bg-[var(--status-upcoming)]" },
    ];
    const percent = (value: number) =>
        counts.total === 0 ? 0 : Math.round((value / counts.total) * 1000) / 10;

    return (
        <section aria-label="This week">
            <ul className="grid grid-cols-7 gap-2 sm:gap-4">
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
                            <span className={`font-sans text-xs font-medium ${isToday ? "" : "text-[var(--text-secondary)]"}`}>
                                {isToday ? "Today" : formatDate(day, { weekday: "short" })}
                            </span>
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
                <>
                    <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-4 py-3">
                        <ul className="flex flex-wrap justify-between gap-x-6 gap-y-2 text-xs">
                            {statuses.map(({ label, value, color }) => (
                                <li key={label} className="flex items-center gap-2 text-[var(--text-primary)]">
                                    <span aria-hidden="true" className={`h-2 w-2 rounded-full ${color}`} />
                                    <span className="font-bold tabular-nums">{value}</span>
                                    <span>{label}</span>
                                    <span className="text-xs tabular-nums text-[var(--text-secondary)]">
                                        ({percent(value)}%)
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <div
                            aria-hidden="true"
                            className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-[var(--chart-track)]"
                        >
                            {statuses.map(({ label, value, color }) => (
                                <span key={label} className={color} style={{ width: `${percent(value)}%` }} />
                            ))}
                        </div>
                    </div>

                    <div className="mt-3 flex justify-between gap-3 px-1 text-xs tabular-nums text-[var(--text-secondary)]">
                        <p>{counts.total} pending {counts.total === 1 ? "topic" : "topics"}</p>
                        {completed !== null && <p>{completed} completed</p>}
                    </div>
                </>
            )}
        </section>
    );
}