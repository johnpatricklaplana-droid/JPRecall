import type { ReactNode } from "react";
import SkeletonBlock from "./SkeletonBlock";

type ReviewCounts = {
    total: number;
    today: number;
    past: number;
    future: number;
};

type StatTone = "blue" | "green" | "rose";

const COLORS = {
    today: "#2563EB",
    overdue: "#F4687C",
    upcoming: "#4CC38A",
};

const TONES: Record<
    StatTone,
    { icon: string; stroke: string; fill: string; line: string; area: string }
> = {
    blue: {
        icon: "bg-blue-100/80 text-blue-600",
        stroke: "#60A5FA",
        fill: "#60A5FA",
        line: "M0 50 C18 46 28 34 48 40 S82 54 102 36 S146 12 166 26 S190 18 200 8",
        area: "M0 50 C18 46 28 34 48 40 S82 54 102 36 S146 12 166 26 S190 18 200 8 L200 64 L0 64 Z",
    },
    green: {
        icon: "bg-emerald-100/80 text-emerald-600",
        stroke: "#4CC38A",
        fill: "#4CC38A",
        line: "M0 52 C20 50 32 42 54 44 S92 34 112 40 S150 22 170 30 S192 20 200 14",
        area: "M0 52 C20 50 32 42 54 44 S92 34 112 40 S150 22 170 30 S192 20 200 14 L200 64 L0 64 Z",
    },
    rose: {
        icon: "bg-rose-100/80 text-rose-500",
        stroke: "#F4687C",
        fill: "#F4687C",
        line: "M0 54 C18 52 30 48 50 50 S84 40 104 44 S140 30 160 24 S190 10 200 4",
        area: "M0 54 C18 52 30 48 50 50 S84 40 104 44 S140 30 160 24 S190 10 200 4 L200 64 L0 64 Z",
    },
};

type StatCardProps = {
    id: string;
    label: string;
    value: number;
    tone: StatTone;
    icon: ReactNode;
    isLoading: boolean;
    hasError: boolean;
};

function StatCard({
    id,
    label,
    value,
    tone,
    icon,
    isLoading,
    hasError,
}: Readonly<StatCardProps>) {
    const toneStyle = TONES[tone];

    return (
        <div
            data-tone={tone}
            className="theme-stat-card relative min-h-[172px] overflow-hidden rounded-2xl border p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_28px_-16px_rgba(37,99,235,0.25)] sm:p-5"
        >
            <div className="relative z-10">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${toneStyle.icon}`}>
                    {icon}
                </div>
                <div className="mt-3 text-[32px] font-bold leading-none tracking-tight text-slate-900">
                    {isLoading ? (
                        <SkeletonBlock className="h-8 w-12" />
                    ) : hasError ? (
                        "—"
                    ) : (
                        value
                    )}
                </div>
                <p className="mt-1.5 text-[13px] font-medium text-slate-500">{label}</p>
            </div>

            <svg
                aria-hidden="true"
                viewBox="0 0 200 64"
                preserveAspectRatio="none"
                className="absolute inset-x-0 bottom-0 h-16 w-full"
            >
                <defs>
                    <linearGradient id={`wave-${id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={toneStyle.fill} stopOpacity="0.28" />
                        <stop offset="100%" stopColor={toneStyle.fill} stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path d={toneStyle.area} fill={`url(#wave-${id})`} />
                <path
                    d={toneStyle.line}
                    fill="none"
                    stroke={toneStyle.stroke}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
        </div>
    );
}

type BreakdownItem = { label: string; count: number; color: string };

function BreakdownDonut({
    items,
    isLoading,
}: Readonly<{ items: BreakdownItem[]; isLoading: boolean }>) {
    if (isLoading) {
        return <SkeletonBlock className="h-36 w-36 shrink-0 rounded-full" />;
    }

    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const total = items.reduce((sum, item) => sum + item.count, 0);
    const visible = items.filter(item => item.count > 0);
    const gap = visible.length > 1 ? 5 : 0;

    let offset = 0;
    const arcs = visible.map(item => {
        const length = (item.count / total) * circumference;
        const arc = {
            ...item,
            dash: Math.max(length - gap, 0.5),
            offset: offset + gap / 2,
        };
        offset += length;
        return arc;
    });

    return (
        <svg
            role="img"
            aria-label="Schedule breakdown chart"
            viewBox="0 0 140 140"
            className="h-36 w-36 shrink-0 sm:h-40 sm:w-40"
        >
            <g transform="rotate(-90 70 70)">
                <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="var(--chart-track)"
                    strokeWidth="22"
                />
                {arcs.map(arc => (
                    <circle
                        key={arc.label}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke={arc.color}
                        strokeWidth="22"
                        strokeDasharray={`${arc.dash} ${circumference - arc.dash}`}
                        strokeDashoffset={-arc.offset}
                    />
                ))}
            </g>
        </svg>
    );
}

type ReviewScheduleSummaryProps = {
    counts: ReviewCounts;
    isLoading: boolean;
    hasError: boolean;
};

export default function ReviewScheduleSummary({
    counts,
    isLoading,
    hasError,
}: Readonly<ReviewScheduleSummaryProps>) {
    const breakdown: BreakdownItem[] = [
        { label: "Today", count: counts.today, color: COLORS.today },
        { label: "Overdue", count: counts.past, color: COLORS.overdue },
        { label: "Upcoming", count: counts.future, color: COLORS.upcoming },
    ];

    return (
        <div className="min-w-0 sticky top-8 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard
                    id="total"
                    label="Total topics"
                    value={counts.total}
                    tone="green"
                    isLoading={isLoading}
                    hasError={hasError}
                    icon={
                        <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="m12 3 9 5-9 5-9-5 9-5Z" />
                            <path d="m3 13 9 5 9-5" />
                        </svg>
                    }
                />
                <StatCard
                    id="today"
                    label="Today"
                    value={counts.today}
                    tone="blue"
                    isLoading={isLoading}
                    hasError={hasError}
                    icon={
                        <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="3" y="5" width="18" height="16" rx="2" />
                            <path d="M16 3v4M8 3v4M3 10h18" />
                        </svg>
                    }
                />
                <StatCard
                    id="overdue"
                    label="Overdue"
                    value={counts.past}
                    tone="rose"
                    isLoading={isLoading}
                    hasError={hasError}
                    icon={
                        <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="12" cy="13" r="7" />
                            <path d="M12 10v3l2 1.5M5 3 2 6M19 3l3 3" />
                        </svg>
                    }
                />
            </div>

            <section className="rounded-2xl border border-white bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_28px_-16px_rgba(37,99,235,0.18)] sm:p-6">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-base font-bold text-slate-900">Schedule Breakdown</h2>
                    {isLoading ? (
                        <SkeletonBlock className="h-3 w-12" />
                    ) : (
                        <span className="text-xs text-slate-400">
                            {hasError ? "— total" : `${counts.total} total`}
                        </span>
                    )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-6 sm:justify-start">
                    <BreakdownDonut items={breakdown} isLoading={isLoading} />
                    <ul className="min-w-[180px] flex-1 space-y-4 sm:max-w-[260px]">
                        {breakdown.map(item => (
                            <li key={item.label} className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{ backgroundColor: item.color }}
                                    />
                                    <span className="text-sm font-medium text-slate-600">
                                        {item.label}
                                    </span>
                                </div>
                                {isLoading ? (
                                    <SkeletonBlock className="h-5 w-6" />
                                ) : (
                                    <span className="text-sm font-bold tabular-nums text-slate-900">
                                        {hasError ? "—" : item.count}
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            </section>
        </div>
    );
}
