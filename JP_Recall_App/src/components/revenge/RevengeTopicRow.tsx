import { ExternalLink, RotateCcw, Trophy } from "lucide-react";
import { formatMemoryDate, getDateStatus, toInputDate } from "../../helpers/dateHelper";
import { normalizeExternalUrl } from "../../helpers/urlHelper";
import type { RevengeStatus, RevengeTopic } from "../../types/revengeTypes";
import RevengeActionMenu from "./RevengeActionMenu";

type RevengeTopicRowProps = {
    topic: RevengeTopic;
    isBusy: boolean;
    onStatusChange: (topic: RevengeTopic, status: RevengeStatus) => void;
    onTriedToday: (topic: RevengeTopic) => void;
    onEdit: (topic: RevengeTopic) => void;
    onDelete: (topic: RevengeTopic) => void;
};

export default function RevengeTopicRow({
    topic,
    isBusy,
    onStatusChange,
    onTriedToday,
    onEdit,
    onDelete,
}: Readonly<RevengeTopicRowProps>) {
    const isConquered = topic.revenge_status === "Conquered";
    const href = topic.link ? normalizeExternalUrl(topic.link) : null;
    const triedToday = topic.last_attempt === toInputDate(new Date());
    const nextStatus = topic.next_attempt ? getDateStatus(topic.next_attempt) : null;

    let nextText = "No rematch planned";
    let nextColor = "text-[var(--text-secondary)]";
    if (topic.next_attempt) {
        const date = formatMemoryDate(topic.next_attempt);
        if (nextStatus === "today") {
            nextText = "Rematch today";
            nextColor = "font-semibold text-[var(--status-today-text)]";
        } else if (nextStatus === "past") {
            nextText = `Overdue since ${date}`;
            nextColor = "font-semibold text-[var(--status-overdue-text)]";
        } else {
            nextText = `Rematch ${date}`;
        }
    }

    let lastText = "Never tried";
    if (topic.last_attempt) {
        lastText = triedToday ? "Last tried today" : `Last tried ${formatMemoryDate(topic.last_attempt)}`;
    }

    const logTry = !isConquered && (
        <button
            type="button"
            title="I tried today"
            aria-label={`I tried ${topic.topic} today`}
            onClick={() => onTriedToday(topic)}
            disabled={isBusy}
            className="-mt-1 rounded-md p-0 text-[10px] font-semibold text-[var(--accent-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-50"
        >
            + Log try
        </button>
    );

    const toggleLabel = isConquered ? "Reopen" : "Conquered";
    const ToggleIcon = isConquered ? RotateCcw : Trophy;

    return (
        <li className="group flex min-h-[60px] items-center gap-1 border-t border-[var(--border-subtle)] py-1.5 pl-4 pr-2 first:border-t-0 lg:gap-4">
            <div className="min-w-0 flex-1">
                {/* A settled score is struck off the list. */}
                <h2
                    className={`break-words text-[15px] font-semibold ${isConquered
                        ? "text-[var(--text-secondary)] line-through decoration-[var(--accent-fill)] decoration-2"
                        : "text-[var(--text-primary)]"
                        }`}
                >
                    {href ? (
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1.5 hover:text-[var(--accent-text)] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)]"
                        >
                            <span className="break-words">{topic.topic}</span>
                            <ExternalLink size={14} className="shrink-0" aria-hidden="true" />
                            <span className="sr-only">(opens in a new tab)</span>
                        </a>
                    ) : (
                        topic.topic
                    )}
                </h2>
                {/* Small screens: the details sit under the name. */}
                <div className="flex flex-wrap items-center gap-x-3 text-xs tabular-nums text-[var(--text-secondary)] lg:hidden">
                    {isConquered ? <span>{lastText}</span> : <span className={nextColor}>{nextText}</span>}
                    {!isConquered && logTry}
                </div>
            </div>

            <div className="hidden w-56 shrink-0 items-center justify-start gap-1 whitespace-nowrap text-xs tabular-nums text-[var(--text-secondary)] lg:flex">
                <span>{lastText}</span>
                {logTry}
            </div>
            <span className={`hidden w-48 shrink-0 whitespace-nowrap text-xs tabular-nums lg:block ${nextColor}`}>
                {!isConquered && nextText}
            </span>

            <div className="flex shrink-0 items-center">
                <button
                    type="button"
                    aria-label={isConquered ? `Reopen ${topic.topic}` : `Mark ${topic.topic} as conquered`}
                    onClick={() => onStatusChange(topic, isConquered ? "In Progress" : "Conquered")}
                    disabled={isBusy}
                    className="group/tip relative flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-50"
                >
                    <ToggleIcon size={16} aria-hidden="true" />
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-[var(--inverse-bg)] px-2 py-1 text-xs font-medium text-[var(--inverse-text)] opacity-0 group-hover/tip:opacity-100 group-focus-visible/tip:opacity-100"
                    >
                        {toggleLabel}
                    </span>
                </button>
                <RevengeActionMenu
                    name={topic.topic}
                    onEdit={() => onEdit(topic)}
                    onDelete={() => onDelete(topic)}
                />
            </div>
        </li>
    );
}