export function normalizeExternalUrl(value: string): string | null {
    const trimmedValue = value.trim();
    const valueWithProtocol = /^[a-z][a-z\d+.-]*:/i.test(trimmedValue)
        ? trimmedValue
        : `https://${trimmedValue}`;

    try {
        const url = new URL(valueWithProtocol);
        if (url.protocol !== "http:" && url.protocol !== "https:") return null;
        return url.href;
    } catch {
        return null;
    }
}
