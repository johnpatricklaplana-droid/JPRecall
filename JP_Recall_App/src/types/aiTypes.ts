export type ChatRole = "user" | "assistant";

export interface ChatMessage {
    id: string;
    role: ChatRole;
    content: string;
    /** True when the model stopped because it hit the token limit. */
    truncated?: boolean;
}

/** The shape sent to the edge function (no ids or UI flags). */
export interface ChatPayloadMessage {
    role: ChatRole;
    content: string;
}

export interface ChatReply {
    content: string;
    truncated: boolean;
}

export type ChatErrorKind = "rate_limit" | "auth" | "network" | "empty" | "unknown";

export class ChatError extends Error {
    kind: ChatErrorKind;
    retryAfterSeconds: number | null;

    constructor(kind: ChatErrorKind, message: string, retryAfterSeconds: number | null = null) {
        super(message);
        this.name = "ChatError";
        this.kind = kind;
        this.retryAfterSeconds = retryAfterSeconds;
    }
}