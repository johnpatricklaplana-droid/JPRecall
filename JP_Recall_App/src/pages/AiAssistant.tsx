import { RotateCcw, SquarePen } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAiChat } from "../features/ai-assistant/useAiChat";
import ChatMessageItem from "../components/ai/ChatMessageItem";
import TypingIndicator from "../components/ai/TypingIndicator";
import ChatEmptyState from "../components/ai/ChatEmptyState";
import ChatComposer from "../components/ai/ChatComposer";

export default function AiAssistantPage() {
    const { messages, isSending, error, send, retry, reset } = useAiChat();
    const [draft, setDraft] = useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const hasScrolledRef = useRef(false);

    const hasMessages = messages.length > 0;
    const canRetry = Boolean(error) && messages[messages.length - 1]?.role === "user";

    // Keep the newest message in view. The first scroll (restoring a saved chat) is instant.
    useEffect(() => {
        if (!hasMessages) return;
        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        bottomRef.current?.scrollIntoView({
            behavior: hasScrolledRef.current && !prefersReducedMotion ? "smooth" : "auto",
            block: "end",
        });
        hasScrolledRef.current = true;
    }, [messages, isSending, error, hasMessages]);

    const handleSubmit = useCallback(() => {
        if (send(draft)) setDraft("");
    }, [send, draft]);

    const handlePick = useCallback((prompt: string) => {
        setDraft(prompt);
        const element = textareaRef.current;
        if (!element) return;
        element.focus();
        // Wait for the controlled value to land, then put the cursor at the end.
        requestAnimationFrame(() => {
            element.setSelectionRange(prompt.length, prompt.length);
        });
    }, []);

    const handleReset = () => {
        reset();
        setDraft("");
        hasScrolledRef.current = false;
        textareaRef.current?.focus();
    };

    return (
        <div className="flex h-[calc(100dvh-3.5rem)] flex-col bg-[#F6F7FC] font-sans md:h-screen">
            {hasMessages && (
                <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-5 sm:px-8">
                    <h1 className="text-lg font-bold tracking-tight text-slate-900">Ask JPRecall</h1>
                    <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                        <SquarePen className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        New chat
                    </button>
                </header>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="mx-auto h-full w-full max-w-3xl px-4 sm:px-8">
                    {hasMessages ? (
                        <div
                            role="log"
                            aria-label="Conversation"
                            aria-live="polite"
                            className="space-y-7 py-8"
                        >
                            {messages.map((message) => (
                                <ChatMessageItem key={message.id} message={message} />
                            ))}
                            {isSending && <TypingIndicator />}
                            <div ref={bottomRef} />
                        </div>
                    ) : (
                        <ChatEmptyState onPick={handlePick} />
                    )}
                </div>
            </div>

            <div className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-8 sm:pb-6">
                {error && (
                    <div
                        role="alert"
                        className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600"
                    >
                        <span className="min-w-0">{error}</span>
                        {canRetry && (
                            <button
                                type="button"
                                onClick={retry}
                                disabled={isSending}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold text-rose-600 transition-colors hover:bg-rose-100/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                                Retry
                            </button>
                        )}
                    </div>
                )}

                <ChatComposer
                    value={draft}
                    onChange={setDraft}
                    onSubmit={handleSubmit}
                    isSending={isSending}
                    textareaRef={textareaRef}
                />
            </div>
        </div>
    );
}