import type { Review } from "../../types/types";

type DeleteMemoryTopicDialogProps = {
    topic: Review;
    error: string | null;
    isDeleting: boolean;
    onCancel: () => void;
    onConfirm: () => void;
};

export default function DeleteMemoryTopicDialog({
    topic,
    error,
    isDeleting,
    onCancel,
    onConfirm,
}: Readonly<DeleteMemoryTopicDialogProps>) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/40 px-4 py-6 backdrop-blur-sm">
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-memory-title"
                aria-describedby="delete-memory-description"
                className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/20"
            >
                <h2 id="delete-memory-title" className="text-lg font-semibold text-slate-900">
                    Delete topic?
                </h2>
                <p id="delete-memory-description" className="mt-2 text-sm leading-relaxed text-slate-600">
                    This permanently removes the topic from your memory library.
                </p>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="break-words text-sm font-semibold text-slate-800">
                        {topic.name}
                    </p>
                </div>
                {error && (
                    <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600">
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
                        className="rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                </div>
            </section>
        </div>
    );
}
