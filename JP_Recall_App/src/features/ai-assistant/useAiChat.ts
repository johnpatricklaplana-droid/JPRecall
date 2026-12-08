import { useCallback, useEffect, useRef, useState } from "react";
import { ChatError, type ChatMessage } from "../../types/aiTypes";
import { formatWait, MAX_INPUT_CHARS, sendChat } from "../../services/aiService";

const STORAGE_KEY = "jprecall-ai-chat";
const MAX_STORED_MESSAGES = 30;
const SEND_COOLDOWN_MS = 2000;

function createId() {
    return crypto.randomUUID();
}

function isChatMessage(value: unknown): value is ChatMessage {
    if (typeof value !== "object" || value === null) return false;
    const item = value as Record<string, unknown>;
    return (
        typeof item.id === "string" &&
        typeof item.content === "string" &&
        (item.role === "user" || item.role === "assistant")
    );
}

function readStoredMessages(): ChatMessage[] {
    try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(isChatMessage) : [];
    } catch {
        return [];
    }
}

function writeStoredMessages(messages: ChatMessage[]) {
    try {
        if (messages.length === 0) {
            window.sessionStorage.removeItem(STORAGE_KEY);
        } else {
            window.sessionStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(messages.slice(-MAX_STORED_MESSAGES)),
            );
        }
    } catch {
        // Storage can be unavailable (private mode); the chat still works in memory.
    }
}

function describeError(error: unknown): string {
    if (error instanceof ChatError) {
        if (error.kind === "rate_limit") {
            return error.retryAfterSeconds
                ? `You've reached the free usage limit. Try again in about ${formatWait(error.retryAfterSeconds)}.`
                : "You've reached the free usage limit. Please try again in a little while.";
        }
        return error.message;
    }
    return "Something went wrong. Please try again.";
}

export function useAiChat() {
    const [messages, setMessages] = useState<ChatMessage[]>(readStoredMessages);
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const messagesRef = useRef(messages);
    const isSendingRef = useRef(false);
    const lastSentAtRef = useRef(0);
    const isMountedRef = useRef(true);
    // Bumped by "New chat" so a reply that arrives afterwards is discarded.
    const generationRef = useRef(0);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        messagesRef.current = messages;
        writeStoredMessages(messages);
    }, [messages]);

    const request = useCallback(async (history: ChatMessage[]) => {
        const generation = generationRef.current;
        isSendingRef.current = true;
        lastSentAtRef.current = Date.now();
        setIsSending(true);
        setError(null);

        try {
            const reply = await sendChat(history);
            if (generation !== generationRef.current) return;

            setMessages((current) => [
                ...current,
                {
                    id: createId(),
                    role: "assistant",
                    content: reply.content,
                    truncated: reply.truncated,
                },
            ]);
        } catch (caught) {
            if (generation !== generationRef.current) return;
            if (isMountedRef.current) setError(describeError(caught));
        } finally {
            // A reset (new chat) already cleared the flags; don't clobber a newer request.
            if (generation === generationRef.current) {
                isSendingRef.current = false;
                if (isMountedRef.current) setIsSending(false);
            }
        }
    }, []);

    /** Returns true when the message was accepted (so the composer can clear). */
    const send = useCallback(
        (text: string): boolean => {
            const content = text.trim();
            if (!content || content.length > MAX_INPUT_CHARS || isSendingRef.current) {
                return false;
            }

            if (Date.now() - lastSentAtRef.current < SEND_COOLDOWN_MS) {
                setError("Give it a second before sending another message.");
                return false;
            }

            const history: ChatMessage[] = [
                ...messagesRef.current,
                { id: createId(), role: "user", content },
            ];
            messagesRef.current = history;
            setMessages(history);
            void request(history);
            return true;
        },
        [request],
    );

    /** Re-asks the last question after a failure. */
    const retry = useCallback(() => {
        const history = messagesRef.current;
        if (isSendingRef.current || history[history.length - 1]?.role !== "user") return;
        void request(history);
    }, [request]);

    const reset = useCallback(() => {
        generationRef.current += 1;
        isSendingRef.current = false;
        messagesRef.current = [];
        setMessages([]);
        setError(null);
        setIsSending(false);
    }, []);

    return { messages, isSending, error, send, retry, reset };
}