import { Sparkles } from "lucide-react";

export default function TypingIndicator() {
    return (
        <div className="flex items-center gap-3" role="status" aria-label="JPRecall is thinking">
            <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600"
            >
                <Sparkles className="h-4 w-4" strokeWidth={2} />
            </span>
            <span className="flex items-center gap-1.5" aria-hidden="true">
                {[0, 150, 300].map((delay) => (
                    <span
                        key={delay}
                        style={{ animationDelay: `${delay}ms` }}
                        className="h-2 w-2 animate-pulse rounded-full bg-slate-400 motion-reduce:animate-none"
                    />
                ))}
            </span>
        </div>
    );
}