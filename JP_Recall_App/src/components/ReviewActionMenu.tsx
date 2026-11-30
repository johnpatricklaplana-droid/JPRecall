import { useRef, useState } from "react";
import type { Review } from "../types/types";

type ReviewActionMenuProps = {
    review: Review;
    onDelete: (review: Review) => void;
    onMarkReviewed: (review: Review) => void;
    isMarking: boolean;
};

function CalendarIcon() {
    return (
        <svg
            className="h-4 w-4 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
        >
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path strokeLinecap="round" d="M16 3v4M8 3v4M3 10h18" />
        </svg>
    );
}

export default function ReviewActionMenu({
    review,
    onDelete,
    onMarkReviewed,
    isMarking,
}: Readonly<ReviewActionMenuProps>) {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const [opensUp, setOpensUp] = useState(false);

    const updateMenuPosition = () => {
        const trigger = triggerRef.current;
        if (!trigger) return;

        const rect = trigger.getBoundingClientRect();
        const spaceAbove = rect.top;
        const spaceBelow = window.innerHeight - rect.bottom;
        const menuHeight = 200;
        const gap = 8;

        setOpensUp(spaceBelow < menuHeight + gap && spaceAbove > spaceBelow);
    };

    return (
        <div className="group/menu relative z-20 shrink-0 focus-within:z-40 hover:z-40">
            <button
                ref={triggerRef}
                type="button"
                aria-label="Review actions"
                aria-haspopup="true"
                onMouseEnter={updateMenuPosition}
                onFocus={updateMenuPosition}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                    <circle cx="12" cy="5" r="1.6" />
                    <circle cx="12" cy="12" r="1.6" />
                    <circle cx="12" cy="19" r="1.6" />
                </svg>
            </button>

            <div
                className={`absolute right-0 z-50 hidden w-48 group-hover/menu:block group-focus-within/menu:block ${
                    opensUp ? "bottom-full pb-2" : "top-full pt-2"
                }`}
            >
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10">
                    <button
                        type="button"
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                    >
                        <svg
                            className="h-4 w-4 text-slate-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.8}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m16.862 4.487 2.651 2.651M4 20l4.5-1 11-11a2.121 2.121 0 0 0-3-3l-11 11L4 20Z"
                            />
                        </svg>
                        Edit
                    </button>

                    <button
                        type="button"
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                    >
                        <span className="text-slate-400">
                            <CalendarIcon />
                        </span>
                        Reschedule
                    </button>

                    <button
                        type="button"
                        disabled={isMarking}
                        onClick={() => onMarkReviewed(review)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-emerald-600 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <svg
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.8}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m5 12 4 4L19 6"
                            />
                        </svg>
                        {isMarking ? "Marking..." : "Mark as reviewed"}
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                        type="button"
                        onClick={() => onDelete(review)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-rose-500 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                        <svg
                            className="h-4 w-4"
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
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}
