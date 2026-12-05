import { useRef, useState } from "react";
import { CalendarDays, Check, MoreVertical, Pencil, Trash2 } from "lucide-react";
import type { Review } from "../types/types";

type ReviewActionMenuProps = {
    review: Review;
    onDelete: (review: Review) => void;
    onMarkReviewed: (review: Review) => void;
    isMarking: boolean;
};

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
                <MoreVertical className="h-5 w-5" aria-hidden="true" />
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
                        <Pencil className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        Edit
                    </button>

                    <button
                        type="button"
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                    >
                        <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                        Reschedule
                    </button>

                    <button
                        type="button"
                        disabled={isMarking}
                        onClick={() => onMarkReviewed(review)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-emerald-600 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {isMarking ? "Marking..." : "Mark as reviewed"}
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                        type="button"
                        onClick={() => onDelete(review)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50 hover:text-red-700"
                    >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}
