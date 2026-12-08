import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "../lib/supbase";
import { ChatError, type ChatMessage, type ChatPayloadMessage, type ChatReply } from "../types/aiTypes";

/** Must match the folder name under supabase/functions/. */
export const AI_FUNCTION_NAME = "ai-assistant";

/**
 * Free-tier budget (Groq, openai/gpt-oss-120b): 30 requests/min, 8K tokens/min,
 * 200K tokens/day. These caps keep every request small so the daily budget
 * stretches across many questions.
 */
export const MAX_INPUT_CHARS = 1500;
const MAX_HISTORY_MESSAGES = 6;
const MAX_HISTORY_ASSISTANT_CHARS = 1200;

type GroqResponse = {
    choices?: {
        message?: { content?: string | null };
        finish_reason?: string | null;
    }[];
    error?: { message?: string; retry_after?: number | null } | string;
};

/** Keeps only the recent turns and trims long assistant replies to save tokens. */
export function buildPayload(messages: ChatMessage[]): ChatPayloadMessage[] {
    return messages.slice(-MAX_HISTORY_MESSAGES).map(({ role, content }) => ({
        role,
        content:
            role === "assistant" && content.length > MAX_HISTORY_ASSISTANT_CHARS
                ? `${content.slice(0, MAX_HISTORY_ASSISTANT_CHARS)}…`
                : content,
    }));
}

function readErrorMessage(body: GroqResponse | null): string | null {
    if (!body?.error) return null;
    return typeof body.error === "string" ? body.error : body.error.message ?? null;
}

async function toChatError(error: unknown): Promise<ChatError> {
    if (error instanceof FunctionsFetchError) {
        return new ChatError("network", "Can't reach the assistant. Check your connection and try again.");
    }

    if (error instanceof FunctionsHttpError) {
        const response = error.context as Response;
        let body: GroqResponse | null = null;
        try {
            body = (await response.json()) as GroqResponse;
        } catch {
            body = null;
        }

        if (response.status === 429) {
            const retryAfter =
                typeof body?.error === "object" ? body.error.retry_after ?? null : null;
            return new ChatError("rate_limit", "Usage limit reached.", retryAfter);
        }

        if (response.status === 401 || response.status === 403) {
            return new ChatError("auth", "Your session has expired. Please sign in again.");
        }

        console.error("AI function error:", response.status, readErrorMessage(body));
        return new ChatError("unknown", "The assistant ran into a problem. Please try again.");
    }

    console.error("Unexpected AI error:", error);
    return new ChatError("unknown", "Something went wrong. Please try again.");
}

export async function sendChat(messages: ChatMessage[]): Promise<ChatReply> {
    const { data, error } = await supabase.functions.invoke<GroqResponse>(
        AI_FUNCTION_NAME,
        { body: { messages: buildPayload(messages) } },
    );

    if (error) throw await toChatError(error);

    const choice = data?.choices?.[0];
    const content = choice?.message?.content?.trim() ?? "";

    if (!content) {
        throw new ChatError(
            "empty",
            "The assistant didn't return an answer. Try rephrasing or asking something shorter.",
        );
    }

    return { content, truncated: choice?.finish_reason === "length" };
}

/** "45 seconds", "3 minutes", "2 hours" */
export function formatWait(seconds: number): string {
    if (seconds < 60) return `${Math.max(1, Math.ceil(seconds))} seconds`;
    if (seconds < 3600) {
        const minutes = Math.ceil(seconds / 60);
        return `${minutes} minute${minutes === 1 ? "" : "s"}`;
    }
    const hours = Math.ceil(seconds / 3600);
    return `${hours} hour${hours === 1 ? "" : "s"}`;
}