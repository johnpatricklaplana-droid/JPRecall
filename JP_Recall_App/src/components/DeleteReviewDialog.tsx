import type { Review } from "../types/types";

type DeleteReviewDialogProps = {
    review: Review;
    error: string | null;
    isDeleting: boolean;
    onCancel: () => void;
    onConfirm: () => void;
};

export default function DeleteReviewDialog({
    review,
    error,
    isDeleting,
    onCancel,
    onConfirm,
}: Readonly<DeleteReviewDialogProps>) {
    return (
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
                        <h2 id="delete-dialog-title" className="text-lg font-bold text-slate-900">
                            Delete topic?
                        </h2>
                        <p className="mt-0.5 text-sm text-slate-500">
                            This action cannot be undone.
                        </p>
                    </div>
                </div>

                <p id="delete-dialog-description" className="mt-5 text-sm leading-relaxed text-slate-600">
                    Are you sure you want to delete this topic?
                </p>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="break-words text-sm font-semibold text-slate-800">
                        {review.name}
                    </p>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    This will permanently remove the topic from your review schedule. It will not be moved to Long-Term Memory.
                </p>

                {error && (
                    <div
                        role="alert"
                        className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600"
                    >
                        {error}
                    </div>
                )}

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isDeleting}
                        className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isDeleting}
                        className="flex items-center justify-center gap-2 rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isDeleting ? "Deleting..." : "Delete topic"}
                    </button>
                </div>
            </section>
        </div>
    );
}
