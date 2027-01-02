import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import SkeletonBlock from "../components/SkeletonBlock";
import { toInputDate } from "../helpers/dateHelper";
import { REVENGE_STATUSES, STATUS_LABELS, type RevengeInput, type RevengeStatus, type RevengeTopic } from "../types/revengeTypes";
import { useRevengeList } from "../features/revenge-list/useRevengeList";
import RevengeTopicRow from "../components/revenge/RevengeTopicRow";
import RevengeFormDialog from "../components/revenge/RevengeFormDialog";
import DeleteRevengeDialog from "../components/revenge/DeleteRevengeDialog";

type Filter = "All" | RevengeStatus;

const FILTERS: Filter[] = ["All", ...REVENGE_STATUSES];

export default function RevengeListPage() {
    const { topics, isLoading, fetchError, reload, create, update, remove } = useRevengeList();
    const [filter, setFilter] = useState<Filter>("All");
    const [search, setSearch] = useState("");
    // null = closed, "new" = adding, a topic = editing
    const [editing, setEditing] = useState<RevengeTopic | "new" | null>(null);
    const [deleting, setDeleting] = useState<RevengeTopic | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [actionError, setActionError] = useState("");
    // The topic as it was before it was marked conquered, so that can be undone.
    const [undoTopic, setUndoTopic] = useState<RevengeTopic | null>(null);

    useEffect(() => {
        if (!undoTopic) return;
        const timer = window.setTimeout(() => setUndoTopic(null), 6000);
        return () => window.clearTimeout(timer);
    }, [undoTopic]);

    const query = search.trim().toLowerCase();
    const visible = topics.filter(
        (topic) =>
            (filter === "All" || topic.revenge_status === filter) &&
            topic.topic.toLowerCase().includes(query)
    );

    const quickUpdate = async (topic: RevengeTopic, changes: Partial<RevengeInput>) => {
        setBusyId(topic.id);
        setActionError("");
        try {
            await update(topic.id, changes);
            return true;
        } catch (error) {
            console.error("Failed to update revenge topic:", error);
            setActionError(`Couldn't update "${topic.topic}". Please try again.`);
            return false;
        } finally {
            setBusyId(null);
        }
    };

    const changeStatus = async (topic: RevengeTopic, status: RevengeStatus) => {
        setUndoTopic(null);
        const saved = await quickUpdate(topic, {
            revenge_status: status,
            ...(status === "Conquered" && {
                last_attempt: toInputDate(new Date()),
            }),
        });
        if (saved && status === "Conquered") setUndoTopic(topic);
    };

    const undoConquered = () => {
        if (!undoTopic) return;
        setUndoTopic(null);
        void quickUpdate(undoTopic, {
            revenge_status: undoTopic.revenge_status,
            last_attempt: undoTopic.last_attempt,
        });
    };

    let emptyTitle = "Nothing to settle yet";
    let emptyText = "Add a topic you didn't understand or haven't finished.";
    if (topics.length > 0) {
        emptyTitle = "No matching topics";
        emptyText = "Try another filter or search.";
    }

    return (
        <div className="min-h-screen bg-[var(--page-bg)] font-content">
            <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
                <header className="flex flex-wrap items-center gap-3">
                    <h1 className="mr-auto font-sans text-[30px] font-bold tracking-tight text-[var(--text-primary)]">
                        Revenge list
                    </h1>
                    <div className="order-last flex h-10 w-full items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 focus-within:border-[var(--accent-fill)] sm:order-none sm:w-56">
                        <Search size={16} className="shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search topics"
                            aria-label="Search your revenge list"
                            className="h-full w-full min-w-0 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)]"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setEditing("new")}
                        className="h-10 rounded-lg bg-[var(--accent-fill)] px-4 text-sm font-semibold text-[#25120a] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)]"
                    >
                        Add topic
                    </button>
                </header>

                <div
                    role="group"
                    aria-label="Filter by status"
                    className="mt-5 flex flex-wrap gap-x-6 border-b border-[var(--border-subtle)]"
                >
                    {FILTERS.map((option) => {
                        const count =
                            option === "All"
                                ? topics.length
                                : topics.filter((topic) => topic.revenge_status === option).length;
                        return (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={filter === option}
                                onClick={() => setFilter(option)}
                                className={`h-10 border-b-2 text-sm font-medium tabular-nums transition-colors hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] ${filter === option
                                    ? "border-[var(--accent-fill)] text-[var(--text-primary)]"
                                    : "border-transparent text-[var(--text-secondary)]"
                                    }`}
                            >
                                {option === "All" ? "All" : STATUS_LABELS[option]}
                                {!isLoading && !fetchError && ` ${count}`}
                            </button>
                        );
                    })}
                </div>

                {actionError && (
                    <p role="alert" className="mt-4 text-sm text-[var(--rose-text)]">
                        {actionError}
                    </p>
                )}

                <div className="mt-4">
                    {isLoading ? (
                        <div role="status" className="space-y-1">
                            <span className="sr-only">Loading your revenge list</span>
                            {[0, 1, 2].map((index) => (
                                <SkeletonBlock key={index} className="block h-[60px] w-full rounded-[10px]" />
                            ))}
                        </div>
                    ) : fetchError ? (
                        <div role="alert" className="py-12 text-center text-sm text-[var(--rose-text)]">
                            <p>{fetchError}</p>
                            <button
                                type="button"
                                onClick={() => void reload()}
                                className="mt-3 h-10 rounded-lg px-4 font-semibold underline underline-offset-4 transition-colors hover:bg-[var(--hover-bg)]"
                            >
                                Try again
                            </button>
                        </div>
                    ) : visible.length === 0 ? (
                        <div className="px-4 py-12 text-center">
                            <p className="text-sm font-semibold text-[var(--text-primary)]">{emptyTitle}</p>
                            <p className="mt-1 text-sm text-[var(--text-secondary)]">{emptyText}</p>
                        </div>
                    ) : (
                        <ul className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-muted)]">
                            {visible.map((topic) => (
                                <RevengeTopicRow
                                    key={topic.id}
                                    topic={topic}
                                    isBusy={busyId === topic.id}
                                    onStatusChange={(row, status) => void changeStatus(row, status)}
                                    onTriedToday={(row) =>
                                        void quickUpdate(row, {
                                            last_attempt: toInputDate(new Date()),
                                            revenge_status: "In Progress",
                                        })
                                    }
                                    onEdit={setEditing}
                                    onDelete={setDeleting}
                                />
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            {undoTopic && (
                <div
                    role="status"
                    className="fixed bottom-5 left-1/2 z-30 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-lg bg-[var(--inverse-bg)] py-1.5 pl-4 pr-2 text-sm text-[var(--inverse-text)] shadow-xl"
                >
                    <span className="min-w-0 truncate">{undoTopic.topic} conquered</span>
                    <button
                        type="button"
                        onClick={undoConquered}
                        className="h-8 rounded-md px-3 font-semibold underline underline-offset-4 transition-colors hover:bg-[var(--inverse-hover)]"
                    >
                        Undo
                    </button>
                </div>
            )}

            {editing && (
                <RevengeFormDialog
                    topic={editing === "new" ? undefined : editing}
                    onSave={(input) =>
                        editing === "new" ? create(input) : update(editing.id, input)
                    }
                    onClose={() => setEditing(null)}
                />
            )}
            {deleting && (
                <DeleteRevengeDialog
                    topic={deleting}
                    onConfirm={() => remove(deleting.id)}
                    onClose={() => setDeleting(null)}
                />
            )}
        </div>
    );
}