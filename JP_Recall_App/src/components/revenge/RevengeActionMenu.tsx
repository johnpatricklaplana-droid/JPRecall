import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

type RevengeActionMenuProps = {
    name: string;
    onEdit: () => void;
    onDelete: () => void;
};

const item =
    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--hover-bg)] focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)]";

export default function RevengeActionMenu({ name, onEdit, onDelete }: Readonly<RevengeActionMenuProps>) {
    const [isOpen, setIsOpen] = useState(false);
    const [opensUp, setOpensUp] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!isOpen) return;

        const handlePointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setIsOpen(false);
            triggerRef.current?.focus();
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const toggle = () => {
        const rect = triggerRef.current?.getBoundingClientRect();
        if (rect) setOpensUp(window.innerHeight - rect.bottom < 160);
        setIsOpen((open) => !open);
    };

    const run = (action: () => void) => {
        setIsOpen(false);
        // Keeps focus on the row, so a dialog can return it here when it closes.
        triggerRef.current?.focus();
        action();
    };

    return (
        <div
            ref={rootRef}
            className="relative shrink-0"
            onBlur={(event) => {
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
            }}
        >
            <button
                ref={triggerRef}
                type="button"
                aria-label={`More actions for ${name}`}
                aria-expanded={isOpen}
                onClick={toggle}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] group-hover:opacity-100 [@media(hover:none)]:opacity-100 ${isOpen ? "opacity-100" : "opacity-0"}`}
            >
                <MoreHorizontal size={16} aria-hidden="true" />
            </button>

            {isOpen && (
                <div
                    className={`absolute right-0 z-20 w-44 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-1.5 shadow-xl ${opensUp ? "bottom-full mb-1" : "top-full mt-1"}`}
                >
                    <button type="button" onClick={() => run(onEdit)} className={item}>
                        <Pencil size={16} aria-hidden="true" />
                        Edit
                    </button>
                    <button type="button" onClick={() => run(onDelete)} className={`${item} hover:!text-[var(--danger-text)]`}>
                        <Trash2 size={16} aria-hidden="true" />
                        Delete
                    </button>
                </div>
            )}
        </div>
    );
}