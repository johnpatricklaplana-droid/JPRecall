export interface Review {
    id: string;
    name: string;
    scheduled_at: string;
    created_at: string;
    is_reviewed?: boolean;
    link?: string | null;
}