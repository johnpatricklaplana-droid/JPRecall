import { CalendarCheck, HelpCircle, Lightbulb, ListChecks, Sparkles, type LucideIcon } from "lucide-react";

type Suggestion = {
    icon: LucideIcon;
    title: string;
    hint: string;
    prompt: string;
};

const SUGGESTIONS: Suggestion[] = [
    {
        icon: HelpCircle,
        title: "Quiz me",
        hint: "Test what you know",
        prompt: "Give me 5 quiz questions on ",
    },
    {
        icon: Lightbulb,
        title: "Explain simply",
        hint: "Plain words, real examples",
        prompt: "Explain this simply, as if I'm new to it: ",
    },
    {
        icon: CalendarCheck,
        title: "Plan my study",
        hint: "A short, realistic schedule",
        prompt: "Make a 3-day study plan for ",
    },
    {
        icon: ListChecks,
        title: "Key points",
        hint: "Boil a topic down",
        prompt: "Summarize the key points of ",
    },
];

type ChatEmptyStateProps = Readonly<{
    onPick: (prompt: string) => void;
}>;

export default function ChatEmptyState({ onPick }: ChatEmptyStateProps) {
    return (
        <div className="flex min-h-full flex-col items-center justify-center py-10 text-center">
            <span
                aria-hidden="true"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600"
            >
                <Sparkles className="h-6 w-6" strokeWidth={1.9} />
            </span>
            <h1 className="mt-6 text-[28px] font-bold tracking-tight text-slate-900 sm:text-[32px]">
                What are we studying?
            </h1>
            <p className="mt-2 max-w-md text-[15px] leading-7 text-slate-500">
                Ask for a quiz, a clear explanation, or a study plan.
            </p>

            <ul className="mt-9 grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
                {SUGGESTIONS.map(({ icon: Icon, title, hint, prompt }) => (
                    <li key={title}>
                        <button
                            type="button"
                            onClick={() => onPick(prompt)}
                            className="flex w-full items-center gap-4 rounded-3xl border border-slate-200 bg-white px-5 py-4 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                            <span
                                aria-hidden="true"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-900"
                            >
                                <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                            </span>
                            <span className="min-w-0">
                                <span className="block text-sm font-semibold text-slate-900">{title}</span>
                                <span className="block truncate text-[13px] text-slate-500">{hint}</span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}