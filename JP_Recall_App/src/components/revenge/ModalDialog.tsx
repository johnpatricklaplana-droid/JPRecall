import { useEffect, useRef, type ReactNode } from "react";

type ModalDialogProps = {
    labelledBy: string;
    isBusy: boolean;
    onClose: () => void;
    children: ReactNode;
};

// The native dialog element handles the focus trap, Escape key and focus return.
export default function ModalDialog({ labelledBy, isBusy, onClose, children }: Readonly<ModalDialogProps>) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        const previousFocus = document.activeElement;
        dialog?.showModal();
        return () => {
            dialog?.close();
            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
                previousFocus.focus();
            }
        };
    }, []);

    return (
        <dialog
            ref={ref}
            aria-labelledby={labelledBy}
            onCancel={(event) => {
                event.preventDefault();
                if (!isBusy) onClose();
            }}
            className="m-auto w-[calc(100%-2rem)] max-w-[420px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 text-[var(--text-primary)] shadow-xl backdrop:bg-[var(--overlay)]"
        >
            {children}
        </dialog>
    );
}