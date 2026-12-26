import { useState, type FormEvent } from "react";
import { toInputDate } from "../../helpers/dateHelper";
import { normalizeExternalUrl } from "../../helpers/urlHelper";
import type { RevengeInput, RevengeStatus, RevengeTopic } from "../../types/revengeTypes";
import ModalDialog from "./ModalDialog";
import StatusControl from "./StatusControl";

type RevengeFormDialogProps = {
    /** Pass a topic to edit it. Leave it out to add a new one. */
    topic?: RevengeTopic;
    onSave: (input: RevengeInput) => Promise<void>;
    onClose: () => void;
};

const fieldClass =
    "mt-2 h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--page-bg)] px-3 text-sm font-normal text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-fill)] focus:outline-none";

export default function RevengeFormDialog({ topic, onSave, onClose }: Readonly<RevengeFormDialogProps>) {
    const [name, setName] = useState(topic?.topic ?? "");
    const [link, setLink] = useState(topic?.link ?? "");
    const [status, setStatus] = useState<RevengeStatus>(topic?.revenge_status ?? "In Progress");
    const [nextAttempt, setNextAttempt] = useState(topic?.next_attempt ?? "");
    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const today = toInputDate(new Date());

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isSaving) return;

        const trimmedName = name.trim();
        const normalizedLink = link.trim() ? normalizeExternalUrl(link) : null;

        if (!trimmedName) return setError("Enter a topic name.");
        if (link.trim() && !normalizedLink) return setError("Enter a valid website link.");
        // An old date that was already saved may stay; a new one must not be in the past.
        if (nextAttempt && nextAttempt !== topic?.next_attempt && nextAttempt < today) {
            return setError("Next attempt must be today or later.");
        }

        setError("");
        setIsSaving(true);
        try {
            await onSave({
                topic: trimmedName,
                link: normalizedLink,
                revenge_status: status,
                // Recorded by the app: conquering a topic counts as trying it today.
                last_attempt:
                    status === "Conquered" && topic?.revenge_status !== "Conquered"
                        ? today
                        : topic?.last_attempt ?? null,
                next_attempt: nextAttempt || null,
            });
            onClose();
        } catch (saveError) {
            console.error("Failed to save revenge topic:", saveError);
            setError("Couldn't save this topic. Please try again.");
            setIsSaving(false);
        }
    };

    return (
        <ModalDialog labelledBy="revenge-form-title" isBusy={isSaving} onClose={onClose}>
            <h2 id="revenge-form-title" className="text-lg font-semibold">
                {topic ? "Edit topic" : "Add to revenge list"}
            </h2>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                <label className="block text-sm font-medium">
                    Topic
                    <input
                        autoFocus
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="e.g. Recursion"
                        className={fieldClass}
                    />
                </label>
                <label className="block text-sm font-medium">
                    Link (optional)
                    <input
                        type="url"
                        value={link}
                        onChange={(event) => setLink(event.target.value)}
                        placeholder="Paste a link"
                        className={fieldClass}
                    />
                </label>
                <div>
                    <p className="mb-2 text-sm font-medium">Status</p>
                    <StatusControl value={status} label="Status" onChange={setStatus} />
                </div>
                <label className="block text-sm font-medium">
                    Next attempt
                    <input
                        type="date"
                        value={nextAttempt}
                        onChange={(event) => setNextAttempt(event.target.value)}
                        className={fieldClass}
                    />
                </label>

                {error && (
                    <p role="alert" className="text-sm text-[var(--rose-text)]">
                        {error}
                    </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                    <button
                        type="button"
                        onClick={onClose}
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
                        {isSaving ? "Saving..." : topic ? "Save changes" : "Add topic"}
                    </button>
                </div>
            </form>
        </ModalDialog>
    );
}