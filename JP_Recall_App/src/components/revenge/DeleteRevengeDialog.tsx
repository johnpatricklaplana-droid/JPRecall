import { useState } from "react";
import type { RevengeTopic } from "../../types/revengeTypes";
import ModalDialog from "./ModalDialog";

type DeleteRevengeDialogProps = {
    topic: RevengeTopic;
    onConfirm: () => Promise<void>;
    onClose: () => void;
};

export default function DeleteRevengeDialog({ topic, onConfirm, onClose }: Readonly<DeleteRevengeDialogProps>) {
    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = async () => {
        setError("");
        setIsDeleting(true);
        try {
            await onConfirm();
            onClose();
        } catch (deleteError) {
            console.error("Failed to delete revenge topic:", deleteError);
            setError("Couldn't delete this topic. Please try again.");
            setIsDeleting(false);
        }
    };

    return (
        <ModalDialog labelledBy="delete-revenge-title" isBusy={isDeleting} onClose={onClose}>
            <h2 id="delete-revenge-title" className="text-lg font-semibold">
                Delete topic?
            </h2>
            <p className="mt-2 break-words text-sm leading-relaxed text-[var(--text-secondary)]">
                "{topic.topic}" will be permanently removed from your revenge list.
            </p>
            {error && (
                <p role="alert" className="mt-4 text-sm text-[var(--rose-text)]">
                    {error}
                </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
                <button
                    type="button"
                    autoFocus
                    onClick={onClose}
                    disabled={isDeleting}
                    className="h-10 rounded-lg px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-50"
                >
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={() => void handleDelete()}
                    disabled={isDeleting}
                    className="h-10 rounded-lg bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:opacity-60"
                >
                    {isDeleting ? "Deleting..." : "Delete"}
                </button>
            </div>
        </ModalDialog>
    );
}