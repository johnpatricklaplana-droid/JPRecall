import {
    REVIEW_OPTIONS,
    addDays,
    formatDate,
    getMinimumReviewDate,
    type ReviewIntervalId,
} from "../helpers/dateHelper";

type ReviewSchedulePickerProps = {
    groupName: string;
    interval: ReviewIntervalId;
    customDate: string;
    dateError: string;
    onIntervalChange: (interval: ReviewIntervalId) => void;
    onCustomDateChange: (date: string) => void;
};

export default function ReviewSchedulePicker({
    groupName,
    interval,
    customDate,
    dateError,
    onIntervalChange,
    onCustomDateChange,
}: Readonly<ReviewSchedulePickerProps>) {
    const minDate = getMinimumReviewDate();

    const getOptionDateText = (
        option: (typeof REVIEW_OPTIONS)[number]
    ): string => {
        if (option.days !== null) {
            return formatDate(
                addDays(option.days),
                {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                }
            );
        }

        return customDate >= minDate
            ? formatDate(customDate, {
                weekday: "short",
                month: "short",
                day: "numeric",
            })
            : "Pick a date";
    };

    return (
        <fieldset>
            <legend className="text-sm font-medium text-slate-700">
                When should you review it?
            </legend>

            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {REVIEW_OPTIONS.map((option) => (
                    <label key={option.id} className="block cursor-pointer">
                        <input
                            type="radio"
                            name={groupName}
                            value={option.id}
                            checked={interval === option.id}
                            onChange={() => onIntervalChange(option.id)}
                            className="peer sr-only"
                        />
                        <span className="group relative flex h-full flex-col gap-1 rounded-lg border border-slate-200 bg-white px-4 py-4 transition-colors hover:border-blue-300 peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 [&_.dot]:peer-checked:border-blue-600 [&_.dot]:peer-checked:bg-blue-600 [&_.label]:peer-checked:text-blue-700 [&_.date]:peer-checked:text-slate-700">
                            <span
                                aria-hidden="true"
                                className="dot absolute right-3 top-3.5 h-2.5 w-2.5 rounded-full border border-slate-300"
                            />
                            <span className="label pr-5 text-sm font-medium text-slate-700">
                                {option.label}
                            </span>
                            <span className="date text-xs text-slate-500">
                                {getOptionDateText(option)}
                            </span>
                        </span>
                    </label>
                ))}
            </div>

            {interval === "custom" && (
                <div className="mt-5">
                    <label
                        htmlFor={`${groupName}-custom-date`}
                        className="block text-sm text-slate-600"
                    >
                        Review date
                    </label>
                    <input
                        id={`${groupName}-custom-date`}
                        type="date"
                        value={customDate}
                        min={minDate}
                        onChange={(event) => onCustomDateChange(event.target.value)}
                        aria-invalid={!!dateError}
                        aria-describedby={dateError ? `${groupName}-date-error` : undefined}
                        className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-1 sm:w-72 ${
                            dateError
                                ? "border-red-400 focus:border-red-400 focus:ring-red-400"
                                : "border-slate-200 focus:border-blue-600 focus:ring-blue-600"
                        }`}
                    />
                </div>
            )}

            {dateError && (
                <p
                    id={`${groupName}-date-error`}
                    role="alert"
                    className="mt-2 text-sm text-red-600"
                >
                    {dateError}
                </p>
            )}
        </fieldset>
    );
}
