// import { RotateCcw, SquarePen } from "lucide-react";
// import { useCallback, useEffect, useRef, useState } from "react";
// import { useAiChat } from "../features/ai-assistant/useAiChat";
// import ChatMessageItem from "../components/ai/ChatMessageItem";
// import TypingIndicator from "../components/ai/TypingIndicator";
// import ChatEmptyState from "../components/ai/ChatEmptyState";
// import ChatComposer from "../components/ai/ChatComposer";

// export default function AiAssistantPage() {
//     const { messages, isSending, error, send, retry, reset } = useAiChat();
//     const [draft, setDraft] = useState("");
//     const textareaRef = useRef<HTMLTextAreaElement>(null);
//     const bottomRef = useRef<HTMLDivElement>(null);
//     const hasScrolledRef = useRef(false);

//     const hasMessages = messages.length > 0;
//     const canRetry = Boolean(error) && messages[messages.length - 1]?.role === "user";

//     // Keep the newest message in view. The first scroll (restoring a saved chat) is instant.
//     useEffect(() => {
//         if (!hasMessages) return;
//         const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
//         bottomRef.current?.scrollIntoView({
//             behavior: hasScrolledRef.current && !prefersReducedMotion ? "smooth" : "auto",
//             block: "end",
//         });
//         hasScrolledRef.current = true;
//     }, [messages, isSending, error, hasMessages]);

//     const handleSubmit = useCallback(() => {
//         if (send(draft)) setDraft("");
//     }, [send, draft]);

//     const handlePick = useCallback((prompt: string) => {
//         setDraft(prompt);
//         const element = textareaRef.current;
//         if (!element) return;
//         element.focus();
//         // Wait for the controlled value to land, then put the cursor at the end.
//         requestAnimationFrame(() => {
//             element.setSelectionRange(prompt.length, prompt.length);
//         });
//     }, []);

//     const handleReset = () => {
//         reset();
//         setDraft("");
//         hasScrolledRef.current = false;
//         textareaRef.current?.focus();
//     };

//     return (
//         <div className="flex h-[calc(100dvh-3.5rem)] flex-col bg-[#F6F7FC] font-sans md:h-screen">
//             {hasMessages && (
//                 <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-5 sm:px-8">
//                     <h1 className="text-lg font-bold tracking-tight text-slate-900">Ask JPRecall</h1>
//                     <button
//                         type="button"
//                         onClick={handleReset}
//                         className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
//                     >
//                         <SquarePen className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
//                         New chat
//                     </button>
//                 </header>
//             )}

//             <div className="min-h-0 flex-1 overflow-y-auto">
//                 <div className="mx-auto h-full w-full max-w-3xl px-4 sm:px-8">
//                     {hasMessages ? (
//                         <div
//                             role="log"
//                             aria-label="Conversation"
//                             aria-live="polite"
//                             className="space-y-7 py-8"
//                         >
//                             {messages.map((message) => (
//                                 <ChatMessageItem key={message.id} message={message} />
//                             ))}
//                             {isSending && <TypingIndicator />}
//                             <div ref={bottomRef} />
//                         </div>
//                     ) : (
//                         <ChatEmptyState onPick={handlePick} />
//                     )}
//                 </div>
//             </div>

//             <div className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-8 sm:pb-6">
//                 {error && (
//                     <div
//                         role="alert"
//                         className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600"
//                     >
//                         <span className="min-w-0">{error}</span>
//                         {canRetry && (
//                             <button
//                                 type="button"
//                                 onClick={retry}
//                                 disabled={isSending}
//                                 className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold text-rose-600 transition-colors hover:bg-rose-100/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
//                             >
//                                 <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
//                                 Retry
//                             </button>
//                         )}
//                     </div>
//                 )}

//                 <ChatComposer
//                     value={draft}
//                     onChange={setDraft}
//                     onSubmit={handleSubmit}
//                     isSending={isSending}
//                     textareaRef={textareaRef}
//                 />
//             </div>
//         </div>
//     );
// }

import { Link } from "react-router-dom";

// The AI assistant is switched off for now (usage budget).
// To bring it back, restore the previous version of this file from git history.

/* --- Memory curve: how recall fades, and how each review resets it --- */

const VIEW_W = 560;
const VIEW_H = 300;
const PAD = { top: 28, right: 24, bottom: 36, left: 24 };
const SPAN_DAYS = 16;
const REVIEW_DAYS = [0, 1, 4, 11]; // study day, then reviews 1 day, 3 days and 1 week apart
const STABILITY = [1.5, 4, 10, 25]; // each review makes the memory last longer
const STEPS_PER_SEGMENT = 32;
const MIN_RECALL = 0.3; // bottom of the chart

const innerW = VIEW_W - PAD.left - PAD.right;
const innerH = VIEW_H - PAD.top - PAD.bottom;
const toX = (day: number) => PAD.left + (day / SPAN_DAYS) * innerW;
const toY = (recall: number) =>
    PAD.top + (1 - (recall - MIN_RECALL) / (1 - MIN_RECALL)) * innerH;
const round = (value: number) => Math.round(value * 10) / 10;

function buildCurve() {
    const points: string[] = [];

    REVIEW_DAYS.forEach((start, index) => {
        const end = REVIEW_DAYS[index + 1] ?? SPAN_DAYS;
        for (let step = 0; step <= STEPS_PER_SEGMENT; step++) {
            const day = start + ((end - start) * step) / STEPS_PER_SEGMENT;
            const recall = Math.exp(-(day - start) / STABILITY[index]);
            points.push(`${round(toX(day))} ${round(toY(recall))}`);
        }
    });

    return `M${points.join(" L")}`;
}

const CURVE = buildCurve();

function MemoryCurve() {
    return (
        <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            role="img"
            aria-label="Recall fades over time and resets with every review, with longer gaps between reviews"
            className="block h-auto w-full"
        >
            {/* grid */}
            <line x1={PAD.left} x2={VIEW_W - PAD.right} y1={toY(1)} y2={toY(1)} stroke="var(--border-subtle)" strokeWidth="1" />
            <line x1={PAD.left} x2={VIEW_W - PAD.right} y1={toY(0.5)} y2={toY(0.5)} stroke="var(--border-subtle)" strokeWidth="1" strokeDasharray="2 5" />
            <line x1={PAD.left} x2={VIEW_W - PAD.right} y1={toY(MIN_RECALL)} y2={toY(MIN_RECALL)} stroke="var(--border-subtle)" strokeWidth="1" />

            {/* the curve */}
            <path
                d={CURVE}
                fill="none"
                stroke="var(--accent-fill)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* study day and reviews */}
            {REVIEW_DAYS.map((day) => (
                <circle
                    key={day}
                    cx={toX(day)}
                    cy={toY(1)}
                    r="5"
                    fill="var(--surface)"
                    stroke="var(--accent-fill)"
                    strokeWidth="2.5"
                />
            ))}
        </svg>
    );
}

export default function AiAssistantPage() {
    return (
        <div className="flex min-h-[calc(100dvh-3.5rem)] items-center bg-[#F6F7FC] font-sans md:min-h-screen">
            <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-12 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
                <div className="max-w-md">
                    <p className="flex items-center gap-2 text-[13px] font-medium leading-5 text-slate-500">
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                        Paused
                    </p>

                    <h1 className="mt-3 text-3xl font-semibold leading-[1.15] tracking-tight text-slate-900 sm:text-4xl lg:text-[44px]">
                        AI Assistant is paused
                    </h1>
                    <p className="mt-4 text-base leading-7 text-slate-500">
                        We turned it off while we sort out usage costs. Everything else works as usual, so keep your reviews going.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <Link
                            to="/review"
                            className="inline-flex h-12 items-center rounded-full bg-[#14161F] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#2B2F40] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        >
                            Go to Review Schedule
                        </Link>
                        <Link
                            to="/long-term-memory"
                            className="inline-flex h-12 items-center rounded-full border border-slate-200 px-6 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                            Long-term memory
                        </Link>
                    </div>
                </div>

                <figure className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                    <MemoryCurve />
                    <figcaption className="mt-4 text-[13px] leading-5 text-slate-500">
                        Every review resets the curve, and the gaps get longer.
                    </figcaption>
                </figure>
            </div>
        </div>
    );
}