/**
 * Forgiving topic search. Handles typos, partial words, any word order,
 * initials ("bst" for Binary Search Tree), joined words and simple word endings.
 * It matches spelling, not meaning: synonyms are not understood.
 */

/** Start and end (exclusive) positions in the original name, for highlighting. */
export type MatchRange = [number, number];

export type SearchResult<T> = {
    item: T;
    score: number;
    ranges: MatchRange[];
    matchedInLink: boolean;
};

type Searchable = {
    name: string;
    scheduled_at: string;
    link?: string | null;
};

type Folded = {
    text: string;
    /** For each character in `text`, its slice of the original string. */
    starts: number[];
    ends: number[];
};

type Word = { text: string; start: number };

type TokenMatch = { score: number; spans: MatchRange[] };

// Words people add when describing a topic. They help ranking but are never required.
const FILLER_WORDS = new Set([
    "a", "an", "the", "of", "to", "in", "on", "for", "and", "or", "with",
    "about", "my", "that", "this", "is", "how",
]);

const WORD_PATTERN = /[\p{L}\p{M}\p{N}+#]+/gu;

/** Lowercases and drops Latin accents, remembering where each character came from. */
function fold(value: string): Folded {
    let text = "";
    const starts: number[] = [];
    const ends: number[] = [];
    let offset = 0;

    for (const char of value) {
        const folded = char.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
        for (let i = 0; i < folded.length; i += 1) {
            starts.push(offset);
            ends.push(offset + char.length);
        }
        text += folded;
        offset += char.length;
    }

    return { text, starts, ends };
}

function splitWords(text: string): Word[] {
    return Array.from(text.matchAll(WORD_PATTERN), match => ({
        text: match[0],
        start: match.index,
    }));
}

/** Edit distance where swapping two neighbouring letters counts as one mistake. */
function editDistance(a: string, b: string): number {
    let beforePrevious: number[] = [];
    let previous = Array.from({ length: b.length + 1 }, (_, i) => i);

    for (let i = 1; i <= a.length; i += 1) {
        const current = [i];
        for (let j = 1; j <= b.length; j += 1) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            let best = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                best = Math.min(best, beforePrevious[j - 2] + 1);
            }
            current.push(best);
        }
        beforePrevious = previous;
        previous = current;
    }

    return previous[b.length];
}

/** Scores one typed word against one word of the topic. */
function matchWord(token: string, word: Word): TokenMatch | null {
    const { text, start } = word;
    const whole: MatchRange[] = [[start, start + text.length]];
    const leading: MatchRange[] = [[start, start + token.length]];

    if (text === token) return { score: 1, spans: whole };
    if (text.startsWith(token)) return { score: 0.9, spans: leading };

    const index = token.length >= 2 ? text.indexOf(token) : -1;
    if (index > 0) {
        return { score: 0.7, spans: [[start + index, start + index + token.length]] };
    }

    // "searching" finds "search", "trees" finds "tree".
    if (text.length >= 4 && token.startsWith(text) && token.length - text.length <= 3) {
        return { score: 0.75, spans: whole };
    }

    // Numbers are never fuzzy: "2023" must not find "2024".
    if (/\d/.test(token)) return null;

    if (token.length >= 4) {
        // Short words need the right first letter, or everything looks similar.
        const sameStart =
            token[0] === text[0] || (token[0] === text[1] && token[1] === text[0]);
        if (token.length >= 5 || sameStart) {
            const allowed = token.length >= 8 ? 2 : 1;
            let distance = editDistance(token, text);

            // Also compare with the start of the word, for typos made mid-typing.
            if (token.length >= 5) {
                for (let size = token.length - 1; size <= token.length + 1; size += 1) {
                    if (size < text.length) {
                        distance = Math.min(distance, editDistance(token, text.slice(0, size)));
                    }
                }
            }

            if (distance <= allowed) return { score: 0.65 - distance * 0.1, spans: whole };
        }
    }

    // Skipped letters: "algrthm" finds "algorithm".
    if (token.length >= 3 && token[0] === text[0] && token.length / text.length >= 0.5) {
        let next = 0;
        for (const char of text) {
            if (char === token[next]) next += 1;
        }
        if (next === token.length) return { score: 0.45, spans: whole };
    }

    return null;
}

/** Scores one typed word against the whole topic name. */
function matchToken(token: string, words: Word[]): TokenMatch | null {
    let best: TokenMatch | null = null;
    const consider = (match: TokenMatch | null) => {
        if (match && (!best || match.score > best.score)) best = match;
    };

    words.forEach(word => consider(matchWord(token, word)));

    if (token.length >= 2) {
        // Initials: "bst" finds "Binary Search Tree".
        const initials = words.map(word => word.text[0]).join("");
        const at = initials.indexOf(token);
        if (at >= 0) {
            consider({
                score: 0.72,
                spans: words
                    .slice(at, at + token.length)
                    .map(word => [word.start, word.start + 1] as MatchRange),
            });
        }
    }

    // Joined words: "binarysearch" finds "Binary Search".
    for (let first = 0; first < words.length; first += 1) {
        let joined = words[first].text;
        for (let last = first + 1; last < words.length; last += 1) {
            joined += words[last].text;
            if (joined.startsWith(token) && token.length > words[first].text.length) {
                consider({
                    score: 0.8,
                    spans: words
                        .slice(first, last + 1)
                        .map(word => [word.start, word.start + word.text.length] as MatchRange),
                });
                break;
            }
        }
    }

    return best;
}

function toOriginalRanges(spans: MatchRange[], folded: Folded): MatchRange[] {
    const merged: MatchRange[] = [];
    const ranges = spans
        .map(([from, to]): MatchRange => {
            const last = Math.min(to, folded.text.length) - 1;
            return [folded.starts[from], folded.ends[last]];
        })
        .sort((a, b) => a[0] - b[0]);

    for (const [from, to] of ranges) {
        const previous = merged[merged.length - 1];
        if (previous && from <= previous[1]) previous[1] = Math.max(previous[1], to);
        else merged.push([from, to]);
    }

    return merged;
}

/** Returns matching items, best first. An empty query returns nothing. */
export function searchTopics<T extends Searchable>(
    items: readonly T[],
    query: string
): SearchResult<T>[] {
    const foldedQuery = fold(query)
        .text.trim()
        .replace(/^https?:\/\/(www\.)?/, "")
        .replace(/\/$/, "");
    if (!foldedQuery) return [];

    const allTokens = splitWords(foldedQuery).map(word => word.text);
    const meaningful = allTokens.filter(token => !FILLER_WORDS.has(token));
    const tokens = meaningful.length > 0 ? meaningful : allTokens;
    const fillers = meaningful.length > 0 ? allTokens.filter(token => FILLER_WORDS.has(token)) : [];
    // With three or more words, one may be wrong and the topic is still found.
    const required = tokens.length >= 3 ? Math.ceil((tokens.length * 2) / 3) : tokens.length;

    const results: SearchResult<T>[] = [];

    for (const item of items) {
        const folded = fold(item.name);
        const words = splitWords(folded.text);
        const link = item.link ? fold(item.link.replace(/^https?:\/\/(www\.)?/i, "")).text : "";

        const spans: MatchRange[] = [];
        let total = 0;
        let matched = 0;
        let matchedInLink = false;

        for (const token of tokens) {
            const inName = matchToken(token, words);
            if (inName) {
                total += inName.score;
                matched += 1;
                spans.push(...inName.spans);
            } else if (token.length >= 3 && link.includes(token)) {
                total += 0.4;
                matched += 1;
                matchedInLink = true;
            }
        }

        const phraseAt = folded.text.indexOf(foldedQuery);
        // A typed or pasted address ("kubernetes.io") matches the link as a whole.
        const isAddress = foldedQuery.length >= 4 && link.includes(foldedQuery);
        // Symbols alone ("->", "()") have no words, so only the exact text can match.
        const foundInName = tokens.length === 0 ? phraseAt >= 0 : matched >= required;
        if (!foundInName && !isAddress) continue;
        if (isAddress && phraseAt < 0) matchedInLink = true;

        let score = tokens.length > 0 ? total / tokens.length : 0;
        if (isAddress) score = Math.max(score, 0.6);
        if (phraseAt >= 0) {
            score += folded.text === foldedQuery ? 1 : 0.5;
            spans.push([phraseAt, phraseAt + foldedQuery.length]);
        }
        for (const filler of fillers) {
            if (words.some(word => word.text === filler)) score += 0.02;
        }

        results.push({
            item,
            score,
            ranges: toOriginalRanges(spans, folded),
            matchedInLink,
        });
    }

    return results.sort(
        (a, b) =>
            b.score - a.score ||
            a.item.scheduled_at.localeCompare(b.item.scheduled_at) ||
            a.item.name.localeCompare(b.item.name)
    );
}