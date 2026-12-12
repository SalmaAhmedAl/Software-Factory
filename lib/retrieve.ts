import { CORPUS } from "./corpus";
import type { Hit, Intent } from "./types";

export const MIN_SCORE = 8;

const STOP = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "into",
  "your",
  "our",
  "are",
  "was",
  "were",
  "will",
  "not",
  "but",
  "they",
  "them",
  "their",
  "what",
  "which",
  "when",
  "have",
  "has",
  "its",
  "via",
  "new",
  "out",
  "over",
  "than",
  "then",
  "also",
  "only",
  "does",
  "did",
  "can",
  "may",
  "how",
  "why",
  "who",
  "all",
  "any",
  "use",
  "using",
  "used",
  "about",
  "before",
  "after",
  "same",
  "both",
  "each",
  "want",
  "wants",
  "asked",
  "just",
  "inside",
  "through",
  "would",
  "could",
  "should",
  "there",
  "here",
  "been",
  "being",
  "such",
  "while",
  "where",
  "other",
  "another",
  "still",
  "faster",
  "separate",
  "without",
  "does",
  "let",
  "you",
  "your",
]);

function stem(token: string): string {
  if (token.length > 4 && token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1);
  return token;
}

export function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/-/g, " ")
    .replace(/[^a-z0-9+#.\s]/g, " ")
    .split(/\s+/)
    .map(stem)
    .filter((token) => token.length > 2 && !STOP.has(token));
}

function count(tokens: string[], term: string): number {
  let n = 0;
  for (const token of tokens) if (token === term) n += 1;
  return n;
}

export function excerpt(body: string, n = 240): string {
  const flat = body.replace(/\s+/g, " ").trim();
  if (flat.length <= n) return flat;
  return `${flat.slice(0, n - 1).trimEnd()}…`;
}

export function retrieve(query: string, intent: Intent): { hits: Hit[]; covered: boolean } {
  const terms = tokenize(query);
  const ranked = CORPUS.map((doc) => {
    const title = tokenize(doc.title);
    const tags = tokenize(doc.tags.join(" "));
    const body = tokenize(`${doc.summary} ${doc.body}`);
    let score = 0;
    for (const term of terms) {
      if (title.includes(term)) score += 4;
      if (tags.includes(term)) score += 3;
      score += Math.min(count(body, term), 3);
    }
    if (doc.tags.includes(intent)) score += 4;
    return {
      id: doc.id,
      title: doc.title,
      excerpt: excerpt(doc.body),
      score,
      kind: doc.kind,
    } satisfies Hit;
  })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

  const covered = (ranked[0]?.score ?? 0) >= MIN_SCORE;
  const hits = covered ? ranked.slice(0, 5) : ranked.slice(0, 2);
  return { hits, covered };
}
