import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import { supabase } from "../lib/supbase";
import { getDateStatus } from "../helpers/dateHelper";
import DynamicBox from "../components/DynamicBox";
import LogStudyModal from "../components/LogStudyModal";
import SkeletonBlock from "../components/SkeletonBlock";
import type { Review } from "../types/types";

type ActionMessage = {
    type: "success" | "error";
    text: string;
};

// How many rows the schedule card shows before "View all".
const PREVIEW_COUNT = 7;

const COLORS = {
    today: "#6366F1",
    overdue: "#F4687C",
    upcoming: "#4CC38A",
};

type StatTone = "indigo" | "green" | "rose";

const TONES: Record<
    StatTone,
    { card: string; icon: string; stroke: string; fill: string; line: string; area: string }
> = {
    indigo: {
        card: "from-[#EEF0FF] via-[#F5F6FF] to-white",
        icon: "bg-indigo-100/80 text-indigo-600",
        stroke: "#818CF8",
        fill: "#818CF8",
        line: "M0 50 C18 46 28 34 48 40 S82 54 102 36 S146 12 166 26 S190 18 200 8",
        area: "M0 50 C18 46 28 34 48 40 S82 54 102 36 S146 12 166 26 S190 18 200 8 L200 64 L0 64 Z",
    },
    green: {
        card: "from-[#E9F9F1] via-[#F3FCF8] to-white",
        icon: "bg-emerald-100/80 text-emerald-600",
        stroke: "#4CC38A",
        fill: "#4CC38A",
        line: "M0 52 C20 50 32 42 54 44 S92 34 112 40 S150 22 170 30 S192 20 200 14",
        area: "M0 52 C20 50 32 42 54 44 S92 34 112 40 S150 22 170 30 S192 20 200 14 L200 64 L0 64 Z",
    },
    rose: {
        card: "from-[#FFEFF1] via-[#FFF6F7] to-white",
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

function StatCard({ id, label, value, tone, icon, isLoading, hasError }: Readonly<StatCardProps>) {
    const t = TONES[tone];

    return (
        <div
            className={`relative min-h-[172px] overflow-hidden rounded-2xl border border-white bg-gradient-to-b p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_28px_-16px_rgba(79,70,229,0.25)] sm:p-5 ${t.card}`}
        >
            <div className="relative z-10">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${t.icon}`}>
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
                        <stop offset="0%" stopColor={t.fill} stopOpacity="0.28" />
                        <stop offset="100%" stopColor={t.fill} stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path d={t.area} fill={`url(#wave-${id})`} />
                <path
                    d={t.line}
                    fill="none"
                    stroke={t.stroke}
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
                    stroke="#EEF0F6"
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

export default function ReviewSchedulePage() {
    const [reviews, setReviews] = useState<Review[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [selectedReview, setSelectedReview] = useState<Review | null>(null);
    const [isLogStudyOpen, setIsLogStudyOpen] = useState(false);
    const [reviewsRefreshKey, setReviewsRefreshKey] = useState(0);

    const [isDeleting, setIsDeleting] = useState(false);
    const [markingReviewId, setMarkingReviewId] = useState<string | null>(null);

    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [actionMessage, setActionMessage] = useState<ActionMessage | null>(null);
    const [showAll, setShowAll] = useState(false);

    // Fetch active review topics.
    useEffect(() => {
        let isMounted = true;

        const fetchReviews = async () => {
            setIsLoading(true);
            setFetchError(null);

            try {
                const { data, error } = await supabase
                    .from("to_review")
                    .select("*")
                    .eq("is_reviewed", false);

                if (error) {
                    console.error("Failed to fetch reviews:", error);
                    if (isMounted) {
                        setFetchError("Unable to load your review schedule.");
                        setReviews([]);
                    }
                    return;
                }

                if (isMounted) setReviews(data ?? []);
            } catch (error) {
                console.error("Unexpected review fetch error:", error);
                if (isMounted) {
                    setFetchError("An unexpected error occurred while loading reviews.");
                    setReviews([]);
                }
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        void fetchReviews();

        return () => {
            isMounted = false;
        };
    }, [reviewsRefreshKey]);

    // Mark a topic as reviewed.
    const handleMarkReviewed = async (review: Review) => {
        if (markingReviewId !== null) return;

        setMarkingReviewId(review.id);
        setActionMessage(null);

        try {
            const { data, error } = await supabase
                .from("to_review")
                .update({ is_reviewed: true })
                .eq("id", review.id)
                .eq("is_reviewed", false)
                .select("id")
                .maybeSingle();

            if (error) {
                console.error("Failed to mark topic as reviewed:", error);

                setActionMessage({
                    type: "error",
                    text: "Failed to mark topic as reviewed. Please try again.",
                });

                return;
            }

            if (!data) {
                setActionMessage({
                    type: "error",
                    text: "Topic was not found or has already been reviewed.",
                });

                return;
            }

            setReviews(currentReviews =>
                currentReviews.filter(item => item.id !== review.id)
            );

            setActionMessage({
                type: "success",
                text: `"${review.name}" marked as reviewed.`,
            });
        } catch (error) {
            console.error("Unexpected review update error:", error);

            setActionMessage({
                type: "error",
                text: "An unexpected error occurred. Please try again.",
            });
        } finally {
            setMarkingReviewId(null);
        }
    };

    // Open delete confirmation.
    const requestDeleteReview = (review: Review) => {
        setDeleteError(null);
        setActionMessage(null);
        setSelectedReview(review);
    };

    // Close delete confirmation.
    const closeDeleteDialog = () => {
        if (isDeleting) return;

        setSelectedReview(null);
        setDeleteError(null);
    };

    // Permanently delete a topic.
    const handleDeleteReview = async () => {
        if (!selectedReview || isDeleting) return;

        const reviewToDelete = selectedReview;

        setIsDeleting(true);
        setDeleteError(null);

        try {
            const { data, error } = await supabase
                .from("to_review")
                .delete()
                .eq("id", reviewToDelete.id)
                .select("id")
                .maybeSingle();

            if (error) {
                console.error("Failed to delete review:", error);

                setDeleteError(
                    "Something went wrong. Please try again."
                );

                return;
            }

            if (!data) {
                setDeleteError(
                    "This topic could not be found or you don't have permission to delete it."
                );

                return;
            }

            setReviews(currentReviews =>
                currentReviews.filter(
                    review => review.id !== reviewToDelete.id
                )
            );

            setSelectedReview(null);

            setActionMessage({
                type: "success",
                text: "Topic deleted successfully.",
            });
        } catch (error) {
            console.error("Unexpected deletion error:", error);

            setDeleteError(
                "An unexpected error occurred. Please try again."
            );
        } finally {
            setIsDeleting(false);
        }
    };

    // Categorize active reviews.
    const today = useMemo(
        () => reviews.filter(r => getDateStatus(r.scheduled_at) === "today"),
        [reviews]
    );

    const past = useMemo(
        () => reviews.filter(r => getDateStatus(r.scheduled_at) === "past"),
        [reviews]
    );

    const future = useMemo(
        () => reviews.filter(r => getDateStatus(r.scheduled_at) === "future"),
        [reviews]
    );

    // One continuous list, grouped by status order.
    const activeReviews = useMemo(
        () => [...today, ...past, ...future],
        [today, past, future]
    );

    const visibleReviews = showAll
        ? activeReviews
        : activeReviews.slice(0, PREVIEW_COUNT);

    const breakdown: BreakdownItem[] = [
        { label: "Today", count: today.length, color: COLORS.today },
        { label: "Overdue", count: past.length, color: COLORS.overdue },
        { label: "Upcoming", count: future.length, color: COLORS.upcoming },
    ];

    return (
        <>
            <div className="relative min-h-screen overflow-hidden bg-[#F6F7FC] font-sans">
                {/* Decorative background swoosh */}
                <svg
                    aria-hidden="true"
                    viewBox="0 0 760 360"
                    fill="none"
                    className="pointer-events-none absolute -right-20 -top-16 h-[360px] w-[760px] max-w-none"
                >
                    <defs>
                        <linearGradient id="bg-swoosh" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#C7CCFF" stopOpacity="0.55" />
                            <stop offset="100%" stopColor="#E9EBFF" stopOpacity="0.15" />
                        </linearGradient>
                    </defs>
                    <path
                        d="M760 0V250C660 300 560 190 430 150C330 120 220 150 160 0H760Z"
                        fill="url(#bg-swoosh)"
                    />
                    <path
                        d="M760 0V190C690 230 600 140 500 110C420 86 340 100 290 0H760Z"
                        fill="#C7CCFF"
                        fillOpacity="0.18"
                    />
                </svg>

                <div className="relative mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
                    {/* Header */}
                    <header className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-500">
                                Welcome back
                            </p>

                            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-[40px] sm:leading-[1.1]">
                                Review Overview
                            </h1>

                            <p className="mt-2 text-sm text-slate-500 sm:text-[15px]">
                                Keep your knowledge fresh, one review at a time.
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                aria-label="Search"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <Search className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsLogStudyOpen(true)}
                                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(79,70,229,0.7)] transition-colors hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F7FC]"
                            >
                                <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                                Log study
                            </button>
                        </div>
                    </header>

                    <div className="mt-8 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
                        {/* Left column: stats + breakdown */}
                        <div className="min-w-0 space-y-5">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <StatCard
                                    id="total"
                                    label="Total topics"
                                    value={reviews.length}
                                    tone="indigo"
                                    isLoading={isLoading}
                                    hasError={!!fetchError}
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
                                    value={today.length}
                                    tone="green"
                                    isLoading={isLoading}
                                    hasError={!!fetchError}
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
                                    value={past.length}
                                    tone="rose"
                                    isLoading={isLoading}
                                    hasError={!!fetchError}
                                    icon={
                                        <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <circle cx="12" cy="13" r="7" />
                                            <path d="M12 10v3l2 1.5M5 3 2 6M19 3l3 3" />
                                        </svg>
                                    }
                                />
                            </div>

                            {/* Schedule breakdown */}
                            <section className="rounded-2xl border border-white bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_28px_-16px_rgba(79,70,229,0.18)] sm:p-6">
                                <div className="flex items-center justify-between gap-3">
                                    <h2 className="text-base font-bold text-slate-900">
                                        Schedule Breakdown
                                    </h2>

                                    {isLoading ? (
                                        <SkeletonBlock className="h-3 w-12" />
                                    ) : (
                                        <span className="text-xs text-slate-400">
                                            {fetchError ? "— total" : `${reviews.length} total`}
                                        </span>
                                    )}
                                </div>

                                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-6 sm:justify-start">
                                    <BreakdownDonut items={breakdown} isLoading={isLoading} />

                                    <ul className="min-w-[180px] flex-1 space-y-4 sm:max-w-[260px]">
                                        {breakdown.map(item => (
                                            <li
                                                key={item.label}
                                                className="flex items-center justify-between gap-4"
                                            >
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
                                                        {fetchError ? "—" : item.count}
                                                    </span>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </section>
                        </div>

                        {/* Right column: review schedule */}
                        <section className="min-w-0 rounded-2xl border border-white bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_28px_-16px_rgba(79,70,229,0.18)] sm:p-6">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                                    Review Schedule
                                </h2>

                                {!isLoading &&
                                    !fetchError &&
                                    activeReviews.length > PREVIEW_COUNT && (
                                        <button
                                            type="button"
                                            onClick={() => setShowAll(current => !current)}
                                            className="inline-flex items-center gap-1 rounded-md text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        >
                                            {showAll ? "Show less" : "View all"}
                                            {!showAll && (
                                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                                            )}
                                        </button>
                                    )}
                            </div>

                            <div className="mt-3">
                                {isLoading ? (
                                    <div
                                        role="status"
                                        aria-label="Loading review schedule"
                                        className="divide-y divide-slate-100"
                                    >
                                        <span className="sr-only">Loading review schedule...</span>
                                        {Array.from({ length: 5 }, (_, index) => (
                                            <div
                                                key={index}
                                                aria-hidden="true"
                                                className="flex min-w-0 items-center gap-3 px-3 py-4"
                                            >
                                                <SkeletonBlock className="h-2 w-2 shrink-0 rounded-full" />
                                                <div className="min-w-0 flex-1">
                                                    <SkeletonBlock className="h-4 w-2/5 max-w-48" />
                                                    <SkeletonBlock className="mt-2 h-3 w-28" />
                                                </div>
                                                <SkeletonBlock className="h-3 w-16 shrink-0" />
                                            </div>
                                        ))}
                                    </div>
                                ) : fetchError ? (
                                    <div
                                        role="alert"
                                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-600"
                                    >
                                        <p>{fetchError}</p>
                                        <button
                                            type="button"
                                            onClick={() => setReviewsRefreshKey(current => current + 1)}
                                            className="mt-3 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                                        >
                                            Try again
                                        </button>
                                    </div>
                                ) : activeReviews.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
                                        <p className="text-sm font-medium text-slate-700">
                                            No topics to review.
                                        </p>

                                        <p className="mt-1 text-xs text-slate-400">
                                            Your review schedule is currently empty.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-100">
                                        {visibleReviews.map(review => (
                                            <DynamicBox
                                                key={review.id}
                                                review={review}
                                                onRequestDelete={requestDeleteReview}
                                                onMarkReviewed={handleMarkReviewed}
                                                markingReviewId={markingReviewId}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>
                </div>
            </div>

            {isLogStudyOpen && (
                <LogStudyModal
                    onClose={() => setIsLogStudyOpen(false)}
                    onSaved={() => setReviewsRefreshKey(current => current + 1)}
                />
            )}

            {/* Delete confirmation dialog */}
            {selectedReview && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/40 px-4 py-6 backdrop-blur-sm">
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-dialog-title"
                        aria-describedby="delete-dialog-description"
                        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/20"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                                <svg
                                    className="h-5 w-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={1.8}
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v5m4-5v5"
                                    />
                                </svg>
                            </div>

                            <div>
                                <h2
                                    id="delete-dialog-title"
                                    className="text-lg font-bold text-slate-900"
                                >
                                    Delete topic?
                                </h2>

                                <p className="mt-0.5 text-sm text-slate-500">
                                    This action cannot be undone.
                                </p>
                            </div>
                        </div>

                        <p
                            id="delete-dialog-description"
                            className="mt-5 text-sm leading-relaxed text-slate-600"
                        >
                            Are you sure you want to delete this topic?
                        </p>

                        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                            <p className="break-words text-sm font-semibold text-slate-800">
                                {selectedReview.name}
                            </p>
                        </div>

                        <p className="mt-3 text-xs leading-relaxed text-slate-500">
                            This will permanently remove the topic from your review schedule. It will not be moved to Long-Term Memory.
                        </p>

                        {deleteError && (
                            <div
                                role="alert"
                                className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600"
                            >
                                {deleteError}
                            </div>
                        )}

                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={closeDeleteDialog}
                                disabled={isDeleting}
                                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleDeleteReview}
                                disabled={isDeleting}
                                className="flex items-center justify-center gap-2 rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </section>
                </div>
            )}

            {/* Action notification */}
            {actionMessage && (
                <div
                    role="status"
                    className={`fixed bottom-5 right-5 z-[110] flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-xl border bg-white px-4 py-3 shadow-xl shadow-slate-900/10 ${actionMessage.type === "success"
                        ? "border-emerald-200 text-emerald-700"
                        : "border-rose-200 text-rose-600"
                        }`}
                >
                    <svg
                        className="h-5 w-5 shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        {actionMessage.type === "success" ? (
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m5 12 4 4L19 6"
                            />
                        ) : (
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 9v4m0 4h.01M10.3 3.9 2.7 17.2A2 2 0 0 0 4.4 20h15.2a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"
                            />
                        )}
                    </svg>

                    <p className="min-w-0 text-sm font-medium">
                        {actionMessage.text}
                    </p>

                    <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setActionMessage(null)}
                        className="ml-2 shrink-0 rounded p-1 opacity-60 transition hover:bg-slate-100 hover:opacity-100"
                    >
                        ×
                    </button>
                </div>
            )}
        </>
    );
}