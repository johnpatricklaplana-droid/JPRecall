import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "../lib/supbase";
import ReviewSchedulePicker from "./ReviewSchedulePicker";
import {
    formatDate,
    getMinimumReviewDate,
    parseInputDate,
    resolveReviewDate,
    type ReviewIntervalId,
} from "../helpers/dateHelper";

type LogStudyModalProps = {
    onClose: () => void;
    onSaved: () => void;
};

export default function LogStudyModal({
    onClose,
    onSaved,
}: Readonly<LogStudyModalProps>) {
    const [topic, setTopic] = useState("");
    const [interval, setInterval] = useState<ReviewIntervalId>("1d");
    const [customDate, setCustomDate] = useState("");
    const [topicError, setTopicError] = useState("");
    const [dateError, setDateError] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [saveError, setSaveError] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const dialogRef = useRef<HTMLElement>(null);
    const topicInputRef = useRef<HTMLInputElement>(null);
    const onCloseRef = useRef(onClose);
    const isSavingRef = useRef(isSaving);
    const minDate = getMinimumReviewDate();

    onCloseRef.current = onClose;
    isSavingRef.current = isSaving;

    useEffect(() => {
        const previousActiveElement = document.activeElement;
        const previousBodyOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";
        topicInputRef.current?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !isSavingRef.current) {
                event.preventDefault();
                onCloseRef.current();
                return;
            }

            if (event.key !== "Tab") return;

            const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
                'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
            );
            if (!focusableElements?.length) return;

            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            if (event.shiftKey && document.activeElement === firstElement) {
                event.preventDefault();
                lastElement.focus();
            } else if (!event.shiftKey && document.activeElement === lastElement) {
                event.preventDefault();
                firstElement.focus();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousBodyOverflow;

            if (
                previousActiveElement instanceof HTMLElement &&
                previousActiveElement.isConnected
            ) {
                previousActiveElement.focus();
            }
        };
    }, []);

    const clearMessages = () => {
        setTopicError("");
        setDateError("");
        setConfirmation("");
        setSaveError("");
    };

    const requestClose = () => {
        if (!isSaving) onClose();
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isSaving) return;
        clearMessages();

        const trimmedTopic = topic.trim();
        if (!trimmedTopic) {
            setTopicError("Enter a topic to continue.");
            topicInputRef.current?.focus();
            return;
        }

        const reviewDate = resolveReviewDate(interval, customDate);
        if (!parseInputDate(reviewDate)) {
            setDateError("Choose a valid review date.");
            return;
        }

        if (reviewDate < minDate) {
            setDateError("Choose a date after today.");
            return;
        }

        setIsSaving(true);
        try {
            const { error } = await supabase
                .from("to_review")
                .insert({
                    name: trimmedTopic,
                    scheduled_at: reviewDate,
                });

            if (error) {
                console.error("Failed to save study topic:", error);
                setSaveError("Unable to save this topic. Please try again.");
                return;
            }

            setConfirmation(
                `Saved “${trimmedTopic}”. Review scheduled for ${formatDate(
                    reviewDate,
                    {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                    }
                )}.`
            );
            setTopic("");
            setInterval("1d");
            setCustomDate("");
            onSaved();
        } catch (error) {
            console.error("Unexpected topic save error:", error);
            setSaveError("An unexpected error occurred. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm sm:p-6"
            onClick={(event) => {
                if (event.target === event.currentTarget) requestClose();
            }}
        >
            <section
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="log-study-title"
                aria-describedby="log-study-description"
                className="flex max-h-[min(90vh,780px)] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-[#E1E4EC] bg-white shadow-2xl shadow-slate-900/25"
            >
                <header className="flex items-start justify-between gap-4 px-5 pb-1 pt-5 sm:px-6 sm:pt-6">
                    <div className="min-w-0 flex-1">
                        <h2
                            id="log-study-title"
                            className="text-xl font-semibold tracking-tight text-[#14161F]"
                        >
                            Log study
                        </h2>
                        <p
                            id="log-study-description"
                            className="mt-1 text-sm text-[#6B7185]"
                        >
                            Record a topic and choose when you want to review it.
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label="Close log study dialog"
                        onClick={requestClose}
                        disabled={isSaving}
                        className="shrink-0 rounded-lg p-1.5 text-[#8A90A2] transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <svg
                            aria-hidden="true"
                            className="h-5 w-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.8}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m6 6 12 12M18 6 6 18"
                            />
                        </svg>
                    </button>
                </header>

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
                        <div>
                            <label
                                htmlFor="log-study-topic"
                                className="block text-[13px] font-medium text-[#2B2F40]"
                            >
                                What topic did you study?
                            </label>
                            <input
                                ref={topicInputRef}
                                id="log-study-topic"
                                type="text"
                                required
                                value={topic}
                                onChange={(event) => {
                                    setTopic(event.target.value);
                                    setTopicError("");
                                    setConfirmation("");
                                    setSaveError("");
                                }}
                                placeholder="e.g. Two Pointers, Sliding Window, Binary Search"
                                aria-invalid={Boolean(topicError)}
                                aria-describedby={
                                    topicError ? "log-study-topic-error" : undefined
                                }
                                className={`mt-2 h-11 w-full rounded-[10px] border bg-white px-3.5 text-sm text-[#14161F] placeholder:text-[#9AA0B2] focus:outline-none focus:ring-[3px] ${topicError
                                        ? "border-rose-400 focus:border-rose-400 focus:ring-rose-400/20"
                                        : "border-[#D9DDE7] focus:border-indigo-600 focus:ring-indigo-600/15"
                                    }`}
                            />
                            {topicError && (
                                <p
                                    id="log-study-topic-error"
                                    className="mt-2 text-sm text-rose-600"
                                >
                                    {topicError}
                                </p>
                            )}
                        </div>

                        <ReviewSchedulePicker
                            groupName="log-study-review-interval"
                            interval={interval}
                            customDate={customDate}
                            dateError={dateError}
                            onIntervalChange={(nextInterval) => {
                                setInterval(nextInterval);
                                setDateError("");
                                setConfirmation("");
                                setSaveError("");
                            }}
                            onCustomDateChange={(nextDate) => {
                                setCustomDate(nextDate);
                                setDateError("");
                                setConfirmation("");
                                setSaveError("");
                            }}
                        />

                        <div className="flex items-center gap-2 text-[13px] text-[#6B7185]">
                            <svg
                                aria-hidden="true"
                                className="h-4 w-4 shrink-0 text-[#8A90A2]"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={1.75}
                            >
                                <circle cx="12" cy="12" r="9" />
                                <path
                                    strokeLinecap="round"
                                    d="M12 11v5m0-8h.01"
                                />
                            </svg>
                            <p>Missed reviews stay on your schedule until you revisit them.</p>
                        </div>

                        {saveError && (
                            <p
                                role="alert"
                                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600"
                            >
                                {saveError}
                            </p>
                        )}
                        {confirmation && (
                            <p
                                role="status"
                                aria-live="polite"
                                className="flex items-start gap-2 text-sm text-emerald-700"
                            >
                                <svg
                                    aria-hidden="true"
                                    className="mt-0.5 h-4 w-4 shrink-0"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="m5 12.5 4.5 4.5L19 7.5"
                                    />
                                </svg>
                                <span>{confirmation}</span>
                            </p>
                        )}
                    </div>

                    <footer className="flex flex-col-reverse gap-3 border-t border-[#E8EAF1] bg-[#FAFAFC] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                        <button
                            type="button"
                            onClick={requestClose}
                            disabled={isSaving}
                            className="h-[38px] rounded-[9px] border border-[#D9DDE7] bg-white px-4 text-sm font-medium text-[#475569] transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Close
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="h-[38px] rounded-[9px] bg-indigo-600 px-[18px] text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSaving ? "Saving..." : "Save topic"}
                        </button>
                    </footer>
                </form>
            </section>
        </div>
    );
}