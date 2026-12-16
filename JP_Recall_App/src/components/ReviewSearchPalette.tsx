import { Search, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { MatchRange, SearchResult } from "../features/review-schedule/smartSearch";
import { formatMemoryDate, parseInputDate, toInputDate } from "../helpers/dateHelper";
import type { Review } from "../types/types";
import SkeletonBlock from "./SkeletonBlock";

const MAX_RESULTS = 50;
const DUE_FIRST_COUNT = 6;

type ReviewSearchPaletteProps = {
    query: string;
    onQueryChange: (query: string) => void;
    /** All active topics, earliest due first. */
    topics: Review[] | null;
    results: SearchResult<Review>[];
    error: string | null;
    onRetry: () => void;
    onClose: () => void;
    /** Called with the clicked result. */
    onSelect: (review: Review) => void;
};

function highlight(text: string, ranges: MatchRange[]) {
    const parts: ReactNode[] = [];
    let end = 0;

    for (const [from, to] of ranges) {
        parts.push(
            text.slice(end, from),
            <mark key={from} className="bg-transparent text-[var(--accent-text)]">
                {text.slice(from, to)}
            </mark>
        );
        end = to;
    }

    parts.push(text.slice(end));
    return parts;
}

function dueLabel(scheduledAt: string) {
    const date = scheduledAt.slice(0, 10);
    const today = toInputDate(new Date());
    if (date === today) return { text: "Today", isLate: false };
    if (date > today) return { text: formatMemoryDate(date), isLate: false };

    const days = Math.round(
        (parseInputDate(today)!.getTime() - parseInputDate(date)!.getTime()) / 86400000
    );
    return { text: `${days} ${days === 1 ? "day" : "days"} overdue`, isLate: true };
}

export default function ReviewSearchPalette({
    query,
    onQueryChange,
    topics,
    results,
    error,
    onRetry,
    onClose,
    onSelect,
}: Readonly<ReviewSearchPaletteProps>) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const [selected, setSelected] = useState(0);

    const hasQuery = query.trim().length > 0;
    // Before typing, offer the most urgent topics.
    const rows = hasQuery
        ? results.slice(0, MAX_RESULTS)
        : (topics ?? [])
            .slice(0, DUE_FIRST_COUNT)
            .map(item => ({ item, ranges: [] as MatchRange[], matchedInLink: false }));
    const active = Math.min(selected, rows.length - 1);
    const activeId = rows[active] ? `search-row-${rows[active].item.id}` : undefined;

    // A layout effect, so the dialog closes and returns focus before it leaves the page.
    useLayoutEffect(() => {
        const dialog = dialogRef.current!;
        const previousFocus = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;

        dialog.showModal();
        inputRef.current?.focus();
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
            dialog.close();
            previousFocus?.focus();
        };
    }, []);

    useEffect(() => {
        if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
    }, [activeId]);

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing) return;

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (rows.length === 0) return;
            const step = event.key === "ArrowDown" ? 1 : -1;
            setSelected((active + step + rows.length) % rows.length);
        } else if (event.key === "Enter" && rows[active]) {
            event.preventDefault();
            onSelect(rows[active].item);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-label="Search topics"
            onCancel={event => {
                event.preventDefault();
                onClose();
            }}
            onClick={event => {
                if (event.target === event.currentTarget) onClose();
            }}
            className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-[var(--surface)] p-0 font-sans text-[var(--text-primary)] backdrop:bg-[var(--overlay)] sm:mx-auto sm:mt-[12vh] sm:h-fit sm:w-[calc(100%-2rem)] sm:max-w-[640px] sm:rounded-2xl sm:border sm:border-[var(--border-subtle)] sm:shadow-2xl sm:shadow-black/25 motion-safe:transition-[opacity,transform] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:starting:translate-y-2 motion-safe:starting:opacity-0"
        >
            <div className="flex h-full flex-col sm:max-h-[min(520px,70dvh)]">
                <div className="flex h-16 shrink-0 items-center gap-3 border-b border-[var(--border-subtle)] pl-5 pr-3">
                    <Search className="h-[18px] w-[18px] shrink-0 text-[var(--text-secondary)]" strokeWidth={1.5} aria-hidden="true" />
                    <input
                        ref={inputRef}
                        type="text"
                        role="combobox"
                        aria-label="Search topics"
                        aria-haspopup="listbox"
                        aria-expanded={rows.length > 0}
                        aria-controls="search-results"
                        aria-activedescendant={activeId}
                        autoComplete="off"
                        spellCheck={false}
                        enterKeyHint="go"
                        value={query}
                        onChange={event => {
                            setSelected(0);
                            onQueryChange(event.target.value);
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder="Search topics"
                        className="h-full w-full min-w-0 bg-transparent text-base caret-[var(--accent-fill)] outline-none placeholder:text-[var(--text-secondary)]"
                    />
                    <button type="button" onClick={onClose} aria-label="Close search" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--hover-bg)] focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)]">
                        <kbd className="hidden rounded-md border border-[var(--border-subtle)] px-1.5 py-0.5 font-sans text-[11px] pointer-fine:block">
                            Esc
                        </kbd>
                        <X className="h-[18px] w-[18px] pointer-fine:hidden" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
                    {error ? (
                        <div role="alert" className="px-3 py-8 text-center text-sm text-[var(--rose-text)]">
                            <p>{error}</p>
                            <button type="button" onClick={onRetry} className="mt-2 font-semibold underline underline-offset-2">
                                Try again
                            </button>
                        </div>
                    ) : topics === null ? (
                        <div role="status">
                            <span className="sr-only">Loading topics</span>
                            {Array.from({ length: 4 }, (_, index) => (
                                <div key={index} aria-hidden="true" className="flex h-14 flex-col justify-center gap-2 px-3">
                                    <SkeletonBlock className="h-3.5 w-2/5" />
                                    <SkeletonBlock className="h-3 w-24" />
                                </div>
                            ))}
                        </div>
                    ) : rows.length === 0 ? (
                        <p className="break-words px-3 py-10 text-center text-sm text-[var(--text-secondary)]">
                            {hasQuery ? `No topics match “${query.trim()}”` : "No topics to review"}
                        </p>
                    ) : (
                        <>
                            {!hasQuery && (
                                <p className="px-3 pb-2 pt-1 text-xs text-[var(--text-secondary)]">Due first</p>
                            )}
                            <div role="listbox" id="search-results" aria-label="Topics">
                                {rows.map(({ item, ranges, matchedInLink }, index) => {
                                    const due = dueLabel(item.scheduled_at);

                                    return (
                                        <button
                                            key={item.id}
                                            id={`search-row-${item.id}`}
                                            type="button"
                                            role="option"
                                            tabIndex={-1}
                                            aria-selected={index === active}
                                            onMouseMove={() => setSelected(index)}
                                            onClick={() => onSelect(item)}
                                            className={`flex h-14 w-full flex-col justify-center gap-0.5 rounded-lg px-3 text-left ${index === active ? "bg-[var(--hover-bg)]" : ""}`}
                                        >
                                            <span className="max-w-full truncate text-sm font-medium">
                                                {highlight(item.name, ranges)}
                                            </span>
                                            <span className={`max-w-full truncate text-xs tabular-nums ${due.isLate ? "text-[light-dark(#c81e1e,#ff8a8a)]" : "text-[var(--text-secondary)]"}`}>
                                                {due.text}
                                                {matchedInLink && " · found in link"}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>

                <p role="status" className="sr-only">
                    {hasQuery && topics ? `${results.length} ${results.length === 1 ? "match" : "matches"}` : ""}
                </p>
            </div>
        </dialog>
    );
}