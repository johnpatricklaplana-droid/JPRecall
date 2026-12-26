export const REVENGE_STATUSES = ["In Progress", "Conquered"] as const;

export type RevengeStatus = (typeof REVENGE_STATUSES)[number];

// The stored values must match the database check constraint; these are only for display.
export const STATUS_LABELS: Record<RevengeStatus, string> = {
    "In Progress": "Preparing for revenge",
    Conquered: "Conquered",
};

export interface RevengeTopic {
    id: string;
    topic: string;
    link: string | null;
    last_attempt: string | null;
    revenge_status: RevengeStatus;
    next_attempt: string | null;
    created_at: string;
}

export type RevengeInput = Pick<
    RevengeTopic,
    "topic" | "link" | "last_attempt" | "revenge_status" | "next_attempt"
>;