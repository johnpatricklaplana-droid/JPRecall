import { ExternalLink, Pencil, Swords, Trash2 } from "lucide-react";
import { formatMemoryDate, getDateStatus, toInputDate } from "../../helpers/dateHelper";
import { normalizeExternalUrl } from "../../helpers/urlHelper";
import type { RevengeStatus, RevengeTopic } from "../../types/revengeTypes";
import StatusControl from "./StatusControl";

type RevengeTopicRowProps = {
    topic: RevengeTopic;
    isBusy: boolean;
    onStatusChange: (topic: RevengeTopic, status: RevengeStatus) => void;
    onTriedToday: (topic: RevengeTopic) => void;
    onEdit: (topic: RevengeTopic) => void;
    onDelete: (topic: RevengeTopic) => void;
};

const iconButton =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)]";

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
    const isDue = !isConquered && (nextStatus === "today" || nextStatus === "past");

    let nextText = "No rematch planned";
    if (topic.next_attempt) {
        const date = formatMemoryDate(topic.next_attempt);
        if (nextStatus === "today") nextText = "Rematch today";
        else if (nextStatus === "past") nextText = `Rematch overdue since ${date}`;
        else nextText = `Rematch ${date}`;
    }

    return (
        <li className="rounded-[18px] bg-[var(--surface-muted)] px-[18px] py-3">
            <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1 py-1">
                    {/* A settled score is struck off the list. */}
                    <h2
                        className={`break-words text-[15px] font-semibold ${isConquered
                            ? "text-[var(--text-secondary)] line-through decoration-[var(--accent-fill)] decoration-2"
                            : "text-[var(--text-primary)]"
                            }`}
                    >
                        {topic.topic}
                    </h2>
                    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-[var(--text-secondary)]">
                        <span>
                            {topic.last_attempt
                                ? `Last tried ${formatMemoryDate(topic.last_attempt)}`
                                : "Never tried"}
                        </span>
                        {!isConquered && (
                            <span className={isDue ? "font-semibold text-[var(--accent-text)]" : ""}>
                                {nextText}
                            </span>
                        )}
                    </p>
                </div>

                <div className="flex shrink-0">
                    {href && (
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open link for ${topic.topic}`}
                            className={`${iconButton} hover:bg-[var(--hover-bg)]`}
                        >
                            <ExternalLink size={16} aria-hidden="true" />
                        </a>
                    )}
                    <button
                        type="button"
                        aria-label={`Edit ${topic.topic}`}
                        onClick={() => onEdit(topic)}
                        className={`${iconButton} hover:bg-[var(--hover-bg)]`}
                    >
                        <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        aria-label={`Delete ${topic.topic}`}
                        onClick={() => onDelete(topic)}
                        className={`${iconButton} hover:bg-[var(--danger-hover-bg)] hover:text-white`}
                    >
                        <Trash2 size={16} aria-hidden="true" />
                    </button>
                </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <StatusControl
                    value={topic.revenge_status}
                    label={`Status of ${topic.topic}`}
                    disabled={isBusy}
                    onChange={(status) => onStatusChange(topic, status)}
                />
                {!isConquered && (
                    <button
                        type="button"
                        onClick={() => onTriedToday(topic)}
                        disabled={isBusy || triedToday}
                        className="inline-flex h-11 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-[var(--accent-text)] transition-colors hover:bg-[var(--hover-bg)] focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent"
                    >
                        <Swords size={16} aria-hidden="true" />
                        {triedToday ? "Tried today" : "I tried today"}
                    </button>
                )}
            </div>
        </li>
    );
}