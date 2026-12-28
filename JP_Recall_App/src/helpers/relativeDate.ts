// Whole calendar days between a stored timestamp and today, in local time.
export const getDaysAgo = (value: string): number => {
    // A plain date (YYYY-MM-DD) is read as a local day, not as UTC midnight.
    const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    const now = new Date();
    const then = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

    return Math.max(0, Math.round((today - then) / 86400000));
};

const plural = (count: number, unit: string) =>
    `${count} ${unit}${count === 1 ? "" : "s"} ago`;

export const formatRelativeDay = (value: string): string => {
    const days = getDaysAgo(value);

    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 14) return plural(days, "day");
    if (days < 30) return plural(Math.floor(days / 7), "week");
    if (days < 365) return plural(Math.floor(days / 30), "month");
    return plural(Math.floor(days / 365), "year");
};
