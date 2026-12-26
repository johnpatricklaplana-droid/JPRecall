import { useState } from "react";
import { Plus, Search } from "lucide-react";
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
        } catch (error) {
            console.error("Failed to update revenge topic:", error);
            setActionError(`Couldn't update "${topic.topic}". Please try again.`);
        } finally {
            setBusyId(null);
        }
    };

    let emptyTitle = "Nothing to settle yet";
    let emptyText = "Add a topic you didn't understand or haven't finished.";
    if (topics.length > 0) {
        emptyTitle = "No matching topics";
        emptyText = "Try another filter or search.";
    }

    return (
        <div className="min-h-screen bg-[var(--page-bg)] font-sans">
            <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
                <header className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-[30px] font-bold tracking-tight text-[var(--text-primary)]">
                        Revenge list
                    </h1>
                    <button
                        type="button"
                        onClick={() => setEditing("new")}
                        className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--accent-fill)] px-5 text-sm font-semibold text-[#25120a] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)]"
                    >
                        <Plus size={18} aria-hidden="true" />
                        Add topic
                    </button>
                </header>

                <div className="mt-6 flex h-12 items-center gap-3 rounded-full border border-[var(--border-subtle)] px-5 focus-within:border-[var(--accent-fill)]">
                    <Search size={18} className="shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search"
                        aria-label="Search your revenge list"
                        className="h-full w-full min-w-0 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)]"
                    />
                </div>

                <div role="group" aria-label="Filter by status" className="mt-4 flex flex-wrap gap-2">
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
                                className={`h-10 rounded-full border px-4 text-[13px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] ${filter === option
                                    ? "border-[var(--text-primary)] bg-[var(--text-primary)] font-semibold text-[var(--page-bg)]"
                                    : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--hover-bg)]"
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
                        <div role="status" className="space-y-2">
                            <span className="sr-only">Loading your revenge list</span>
                            {[0, 1, 2].map((index) => (
                                <SkeletonBlock key={index} className="block h-28 w-full rounded-[18px]" />
                            ))}
                        </div>
                    ) : fetchError ? (
                        <div role="alert" className="py-12 text-center text-sm text-[var(--rose-text)]">
                            <p>{fetchError}</p>
                            <button
                                type="button"
                                onClick={() => void reload()}
                                className="mt-3 h-10 rounded-full px-4 font-semibold underline underline-offset-4"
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
                        <ul className="space-y-2">
                            {visible.map((topic) => (
                                <RevengeTopicRow
                                    key={topic.id}
                                    topic={topic}
                                    isBusy={busyId === topic.id}
                                    onStatusChange={(row, status) =>
                                        void quickUpdate(row, {
                                            revenge_status: status,
                                            ...(status === "Conquered" && {
                                                last_attempt: toInputDate(new Date()),
                                            }),
                                        })
                                    }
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