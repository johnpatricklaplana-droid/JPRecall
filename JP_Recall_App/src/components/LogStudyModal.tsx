import { CircleCheck, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { normalizeExternalUrl } from "../helpers/urlHelper";
import { supabase } from "../lib/supbase";
import {
    REVIEW_OPTIONS,
    formatDate,
    getMinimumReviewDate,
    parseInputDate,
    resolveReviewDate,
    type ReviewIntervalId,
} from "../helpers/dateHelper";
import type { Review } from "../types/types";

type LogStudyModalProps = {
    onClose: () => void;
    onSaved: () => void;
    /** Pass a review to edit it. Leave it out to log a new study. */
    review?: Review;
};

export default function LogStudyModal({
    onClose,
    onSaved,
    review,
}: Readonly<LogStudyModalProps>) {
    const isEditing = review !== undefined;
    const originalDate = review?.scheduled_at.slice(0, 10) ?? "";
    const [topic, setTopic] = useState(review?.name ?? "");
    const [link, setLink] = useState(review?.link ?? "");
    // Editing starts on "Custom" with the current date, so nothing moves by accident.
    const [interval, setInterval] = useState<ReviewIntervalId>(isEditing ? "custom" : "1d");
    const [customDate, setCustomDate] = useState(originalDate);
    const [topicError, setTopicError] = useState("");
    const [linkError, setLinkError] = useState("");
    const [dateError, setDateError] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [saveError, setSaveError] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const dialogRef = useRef<HTMLElement>(null);
    const topicInputRef = useRef<HTMLInputElement>(null);
    const linkInputRef = useRef<HTMLInputElement>(null);
    const onCloseRef = useRef(onClose);
    const isSavingRef = useRef(isSaving);
    const minDate = getMinimumReviewDate();
    const reviewDate = resolveReviewDate(interval, customDate);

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
        setLinkError("");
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
        const trimmedLink = link.trim();
        if (!trimmedTopic) {
            setTopicError("Enter a topic to continue.");
            topicInputRef.current?.focus();
            return;
        }

        const normalizedLink = trimmedLink
            ? normalizeExternalUrl(trimmedLink)
            : null;
        if (trimmedLink && !normalizedLink) {
            setLinkError("Enter a valid website link.");
            linkInputRef.current?.focus();
            return;
        }

        if (!parseInputDate(reviewDate)) {
            setDateError("Choose a valid review date.");
            return;
        }

        // An unchanged date may be today or overdue; only a new date must be later.
        if (reviewDate !== originalDate && reviewDate < minDate) {
            setDateError("Choose a date after today.");
            return;
        }

        setIsSaving(true);
        try {
            if (review) {
                const { data, error } = await supabase
                    .from("to_review")
                    .update({
                        name: trimmedTopic,
                        scheduled_at: reviewDate,
                        link: normalizedLink,
                    })
                    .eq("id", review.id)
                    .eq("is_reviewed", false)
                    .select("id")
                    .maybeSingle();

                if (error || !data) {
                    console.error("Failed to update study topic:", error);
                    setSaveError("Unable to save your changes. Please try again.");
                    return;
                }

                onSaved();
                onClose();
                return;
            }

            const { error } = await supabase
                .from("to_review")
                .insert({
                    name: trimmedTopic,
                    scheduled_at: reviewDate,
                    link: normalizedLink,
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
            setLink("");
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

    const fieldClass =
        "h-11 w-full rounded-lg border bg-[var(--page-bg)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-fill)]";

    return (
        <div
            className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-[var(--overlay)] p-4"
            onClick={(event) => {
                if (event.target === event.currentTarget) requestClose();
            }}
        >
            <section
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="log-study-title"
                className="my-auto w-full max-w-[420px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 text-[var(--text-primary)] shadow-xl"
            >
                <header className="flex items-center justify-between">
                    <h2 id="log-study-title" className="text-lg font-semibold">
                        {isEditing ? "Edit review" : "Log study"}
                    </h2>
                    <button
                        type="button"
                        aria-label="Close dialog"
                        onClick={requestClose}
                        disabled={isSaving}
                        className="-mr-1.5 rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-50"
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </header>

                <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
                    <div>
                        <label htmlFor="log-study-topic" className="mb-2 block text-sm font-medium">
                            Topic
                        </label>
                        <input
                            ref={topicInputRef}
                            id="log-study-topic"
                            type="text"
                            required
                            value={topic}
                            onChange={(event) => {
                                setTopic(event.target.value);
                                clearMessages();
                            }}
                            placeholder="e.g. Binary Search"
                            aria-invalid={Boolean(topicError)}
                            aria-describedby={topicError ? "log-study-topic-error" : undefined}
                            className={`${fieldClass} ${topicError ? "border-rose-500" : "border-[var(--border-subtle)]"}`}
                        />
                        {topicError && (
                            <p id="log-study-topic-error" role="alert" className="mt-2 text-sm text-[var(--rose-text)]">
                                {topicError}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="log-study-link" className="mb-2 block text-sm font-medium">
                            Link <span className="font-normal text-[var(--text-secondary)]">(optional)</span>
                        </label>
                        <input
                            ref={linkInputRef}
                            id="log-study-link"
                            type="url"
                            inputMode="url"
                            value={link}
                            onChange={(event) => {
                                setLink(event.target.value);
                                clearMessages();
                            }}
                            placeholder="e.g. youtube.com/watch?v=..."
                            aria-invalid={Boolean(linkError)}
                            aria-describedby={linkError ? "log-study-link-error" : undefined}
                            className={`${fieldClass} ${linkError ? "border-rose-500" : "border-[var(--border-subtle)]"}`}
                        />
                        {linkError && (
                            <p id="log-study-link-error" role="alert" className="mt-2 text-sm text-[var(--rose-text)]">
                                {linkError}
                            </p>
                        )}
                    </div>

                    <fieldset>
                        <legend className="mb-2 text-sm font-medium">
                            {isEditing ? "Move review to" : "Review in"}
                        </legend>
                        <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--page-bg)] p-1">
                            {REVIEW_OPTIONS.map((option) => (
                                <label key={option.id} className="cursor-pointer">
                                    <input
                                        type="radio"
                                        name="log-study-review-interval"
                                        value={option.id}
                                        checked={interval === option.id}
                                        onChange={() => {
                                            setInterval(option.id);
                                            clearMessages();
                                        }}
                                        className="peer sr-only"
                                    />
                                    {/* A div, so the global radio-card style in index.css does not apply. */}
                                    <div className="rounded-md py-2 text-center text-sm text-[var(--text-secondary)] peer-checked:bg-[var(--accent-fill)] peer-checked:font-semibold peer-checked:text-[#25120a] peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--text-primary)]">
                                        {option.id === "custom" ? "Custom" : option.label}
                                    </div>
                                </label>
                            ))}
                        </div>

                        {interval === "custom" ? (
                            <input
                                type="date"
                                aria-label="Review date"
                                value={customDate}
                                min={minDate}
                                onChange={(event) => {
                                    setCustomDate(event.target.value);
                                    clearMessages();
                                }}
                                aria-invalid={Boolean(dateError)}
                                aria-describedby={dateError ? "log-study-date-error" : undefined}
                                className={`mt-3 ${fieldClass} ${dateError ? "border-rose-500" : "border-[var(--border-subtle)]"}`}
                            />
                        ) : (
                            <p className="mt-2 text-xs text-[var(--text-secondary)]">
                                Next review: {formatDate(reviewDate, { weekday: "short", month: "short", day: "numeric" })}
                            </p>
                        )}
                        {dateError && (
                            <p id="log-study-date-error" role="alert" className="mt-2 text-sm text-[var(--rose-text)]">
                                {dateError}
                            </p>
                        )}
                    </fieldset>

                    {saveError && (
                        <p role="alert" className="text-sm text-[var(--rose-text)]">
                            {saveError}
                        </p>
                    )}
                    {confirmation && (
                        <p role="status" className="flex items-start gap-2 text-sm text-[var(--green-text)]">
                            <CircleCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                            <span>{confirmation}</span>
                        </p>
                    )}

                    <footer className="flex justify-end gap-2 pt-1">
                        <button
                            type="button"
                            onClick={requestClose}
                            disabled={isSaving}
                            className="h-10 rounded-lg px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="h-10 rounded-lg bg-[var(--accent-fill)] px-5 text-sm font-semibold text-[#25120a] hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-60"
                        >
                            {isSaving ? "Saving..." : isEditing ? "Save changes" : "Save topic"}
                        </button>
                    </footer>
                </form>
            </section>
        </div>
    );
}