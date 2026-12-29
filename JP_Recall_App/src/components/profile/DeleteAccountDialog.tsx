import { useState, type FormEvent } from "react";
import { deleteAccount } from "../../services/auth";
import ModalDialog from "../revenge/ModalDialog";

const CONFIRM_WORD = "DELETE";

type DeleteAccountDialogProps = {
    onClose: () => void;
};

export default function DeleteAccountDialog({ onClose }: Readonly<DeleteAccountDialogProps>) {
    const [confirmation, setConfirmation] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState("");
    const isConfirmed = confirmation.trim() === CONFIRM_WORD;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!isConfirmed || isDeleting) return;

        setIsDeleting(true);
        setError("");

        try {
            await deleteAccount();
            // A full reload drops any user data still held in memory.
            window.location.replace("/login");
        } catch (deleteError) {
            console.error("Failed to delete account:", deleteError);
            setError("Couldn't delete your account. Check your connection and try again.");
            setIsDeleting(false);
        }
    };

    return (
        <ModalDialog labelledBy="delete-account-title" isBusy={isDeleting} onClose={onClose}>
            <form onSubmit={(event) => void handleSubmit(event)}>
                <h2 id="delete-account-title" className="text-lg font-semibold">
                    Delete your account?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Your account, topics, long-term memory, revenge list and roadmaps will be
                    permanently deleted. This can't be undone.
                </p>

                <label htmlFor="delete-account-confirmation" className="mt-4 block text-sm font-medium">
                    Type {CONFIRM_WORD} to confirm
                </label>
                <input
                    id="delete-account-confirmation"
                    type="text"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    disabled={isDeleting}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="mt-1.5 h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 text-sm focus:border-[var(--danger-hover-bg)] focus:outline-none focus:ring-1 focus:ring-[var(--danger-hover-bg)]"
                />

                {error && (
                    <p role="alert" className="mt-3 text-sm text-[var(--danger-text)]">
                        {error}
                    </p>
                )}

                <div className="mt-6 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isDeleting}
                        className="h-10 rounded-lg px-4 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={!isConfirmed || isDeleting}
                        className="h-10 rounded-lg bg-[var(--danger-hover-bg)] px-5 text-sm font-semibold text-white enabled:hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--danger-text)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isDeleting ? "Deleting..." : "Delete account"}
                    </button>
                </div>
            </form>
        </ModalDialog>
    );
}