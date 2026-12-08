import { Check, Copy, Sparkles } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import AssistantMarkdown from "./AssistantMarkdown";
import type { ChatMessage } from "../../types/aiTypes";

function CopyButton({ text }: Readonly<{ text: string }>) {
    const [copied, setCopied] = useState(false);
    const timeoutRef = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.clearTimeout(timeoutRef.current);
            timeoutRef.current = window.setTimeout(() => setCopied(false), 1600);
        } catch {
            // Clipboard can be blocked; nothing useful to show.
        }
    };

    return (
        <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
            {copied ? (
                <Check className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            )}
            <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
    );
}

function ChatMessageItem({ message }: Readonly<{ message: ChatMessage }>) {
    if (message.role === "user") {
        return (
            <div className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-lg bg-[#14161F] px-5 py-3 text-[15px] leading-7 [overflow-wrap:anywhere] sm:max-w-[75%]">
                    {message.content}
                </p>
            </div>
        );
    }

    return (
        <div className="flex items-start gap-3">
            <span
                aria-hidden="true"
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600"
            >
                <Sparkles className="h-4 w-4" strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
                <AssistantMarkdown>{message.content}</AssistantMarkdown>
                {message.truncated && (
                    <p className="mt-2 text-xs text-slate-500">
                        This answer was cut short. Ask me to continue.
                    </p>
                )}
                <div className="-ml-3 mt-2">
                    <CopyButton text={message.content} />
                </div>
            </div>
        </div>
    );
}

export default memo(ChatMessageItem);