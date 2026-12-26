import { REVENGE_STATUSES, STATUS_LABELS, type RevengeStatus } from "../../types/revengeTypes";

type StatusControlProps = {
    value: RevengeStatus;
    label: string;
    disabled?: boolean;
    onChange: (status: RevengeStatus) => void;
};

export default function StatusControl({ value, label, disabled, onChange }: Readonly<StatusControlProps>) {
    return (
        <div
            role="group"
            aria-label={label}
            className="flex w-fit gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--page-bg)] p-1"
        >
            {REVENGE_STATUSES.map((status) => (
                <button
                    key={status}
                    type="button"
                    aria-pressed={status === value}
                    disabled={disabled}
                    onClick={() => {
                        if (status !== value) onChange(status);
                    }}
                    className={`h-9 whitespace-nowrap rounded-full px-3 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-50 ${status === value
                        ? "bg-[var(--accent-fill)] font-semibold text-[#25120a]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--hover-bg)]"
                        }`}
                >
                    {STATUS_LABELS[status]}
                </button>
            ))}
        </div>
    );
}