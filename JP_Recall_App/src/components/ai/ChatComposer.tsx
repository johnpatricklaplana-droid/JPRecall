import { ArrowUp } from "lucide-react";
import { useLayoutEffect, type KeyboardEvent, type RefObject } from "react";
import { MAX_INPUT_CHARS } from "../../services/aiService";

const MAX_HEIGHT_PX = 200;
const COUNTER_THRESHOLD = Math.floor(MAX_INPUT_CHARS * 0.8);

type ChatComposerProps = Readonly<{
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    isSending: boolean;
    textareaRef: RefObject<HTMLTextAreaElement | null>;
}>;

export default function ChatComposer({
    value,
    onChange,
    onSubmit,
    isSending,
    textareaRef,
}: ChatComposerProps) {
    const length = value.length;
    const isTooLong = length > MAX_INPUT_CHARS;
    const canSend = value.trim().length > 0 && !isTooLong && !isSending;

    // Grow with the content, up to a cap, then scroll.
    useLayoutEffect(() => {
        const element = textareaRef.current;
        if (!element) return;
        element.style.height = "auto";
        element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT_PX)}px`;
    }, [value, textareaRef]);

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
        event.preventDefault();
        if (canSend) onSubmit();
    };

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                if (canSend) onSubmit();
            }}
            className="rounded-[28px] border border-slate-200 bg-white p-2 pl-5 shadow-sm transition-colors focus-within:border-blue-500"
        >
            <div className="flex items-end gap-2">
                <label htmlFor="ai-composer" className="sr-only">
                    Message JPRecall
                </label>
                <textarea
                    id="ai-composer"
                    ref={textareaRef}
                    rows={1}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask anything about what you're learning…"
                    aria-invalid={isTooLong}
                    aria-describedby="ai-composer-hint"
                    className="max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-6 text-slate-900 outline-none placeholder:text-slate-400"
                />
                <button
                    type="submit"
                    disabled={!canSend}
                    aria-label="Send message"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${canSend
                        ? "cursor-pointer bg-blue-600 text-white hover:bg-blue-500"
                        : "cursor-not-allowed bg-slate-100 text-slate-400"
                        }`}
                >
                    <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden="true" />
                </button>
            </div>

            <p
                id="ai-composer-hint"
                className="flex items-center justify-between gap-3 pb-1 pr-3 pt-1 text-[11px] text-slate-400"
            >
                <span className="hidden sm:inline">Enter to send · Shift + Enter for a new line</span>
                <span className="sm:hidden">AI can make mistakes</span>
                {length >= COUNTER_THRESHOLD && (
                    <span
                        role={isTooLong ? "alert" : undefined}
                        className={isTooLong ? "font-semibold text-rose-600" : ""}
                    >
                        {length}/{MAX_INPUT_CHARS}
                    </span>
                )}
            </p>
        </form>
    );
}