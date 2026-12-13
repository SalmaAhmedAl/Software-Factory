import { CATALOG } from "./catalog";
import type { Fit, GenNode, Tone } from "./types";

const ALLOWED = new Set(CATALOG.map((item) => item.type));
const TONES = new Set<Tone>(["proceed", "exception", "refuse", "abstain"]);
const FITS = new Set<Fit>(["fit", "exception", "reject"]);
const SEVERITIES = new Set(["high", "medium", "low"]);

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item)).filter(Boolean);
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const start = trimmed.search(/[\[{]/);
    if (start >= 0) {
      return JSON.parse(trimmed.slice(start));
    }
    throw new Error("Model output was not JSON.");
  }
}

function parseOne(raw: unknown): GenNode | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const node = raw as Record<string, unknown>;
  const type = asString(node.type);
  if (!ALLOWED.has(type) || type === "findings") return null;

  if (type === "callout") {
    const tone = asString(node.tone) as Tone;
    if (!TONES.has(tone)) return null;
    const title = asString(node.title);
    const body = asString(node.body);
    if (!title || !body) return null;
    return {
      type: "callout",
      tone,
      kicker: asString(node.kicker, tone),
      title,
      body,
    };
  }

  if (type === "spec") {
    const title = asString(node.title);
    const context = asString(node.context);
    if (!title || !context) return null;
    return {
      type: "spec",
      title,
      context,
      changeType: asString(node.changeType, "Change"),
      acceptance: asStringArray(node.acceptance),
      stop: asString(node.stop, "Stop if a rule would have to be broken."),
    };
  }

  if (type === "evidence") {
    const modeRaw = asString(node.mode);
    const mode =
      modeRaw === "cite" || modeRaw === "near-miss" || modeRaw === "insufficient"
        ? modeRaw
        : "cite";
    const items = Array.isArray(node.items)
      ? node.items
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const row = item as Record<string, unknown>;
            const id = asString(row.id);
            const title = asString(row.title);
            if (!id || !title) return null;
            return {
              id,
              title,
              excerpt: asString(row.excerpt),
              score: asNumber(row.score),
            };
          })
          .filter((item): item is NonNullable<typeof item> => Boolean(item))
      : [];
    return { type: "evidence", mode, items };
  }

  if (type === "stackFit") {
    const rows = Array.isArray(node.rows)
      ? node.rows
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const row = item as Record<string, unknown>;
            const verdict = asString(row.verdict) as Fit;
            if (!FITS.has(verdict)) return null;
            const choice = asString(row.choice);
            const why = asString(row.why);
            const standard = asString(row.standard);
            if (!choice || !why || !standard) return null;
            return { choice, verdict, why, standard };
          })
          .filter((item): item is NonNullable<typeof item> => Boolean(item))
      : [];
    return { type: "stackFit", rows };
  }

  if (type === "risks") {
    const rows = Array.isArray(node.rows)
      ? node.rows
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const row = item as Record<string, unknown>;
            const severity = asString(row.severity);
            if (!SEVERITIES.has(severity)) return null;
            const risk = asString(row.risk);
            const control = asString(row.control);
            if (!risk || !control) return null;
            return {
              risk,
              severity: severity as "high" | "medium" | "low",
              control,
            };
          })
          .filter((item): item is NonNullable<typeof item> => Boolean(item))
      : [];
    return { type: "risks", rows };
  }

  if (type === "adr") {
    const id = asString(node.id);
    const title = asString(node.title);
    const decision = asString(node.decision);
    const statusRaw = asString(node.status);
    const status =
      statusRaw === "proposed" || statusRaw === "abstained" ? statusRaw : "proposed";
    if (!id || !title || !decision) return null;
    return {
      type: "adr",
      id,
      title,
      status,
      decision,
      consequences: asStringArray(node.consequences),
      evidenceIds: asStringArray(node.evidenceIds),
    };
  }

  if (type === "steps") {
    const title = asString(node.title, "Plan");
    const items = Array.isArray(node.items)
      ? node.items
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const row = item as Record<string, unknown>;
            const name = asString(row.name);
            const detail = asString(row.detail);
            if (!name || !detail) return null;
            return { name, detail };
          })
          .filter((item): item is NonNullable<typeof item> => Boolean(item))
      : [];
    return { type: "steps", title, items };
  }

  if (type === "gate") {
    return {
      type: "gate",
      required: Boolean(node.required),
      forum: asString(node.forum, "Architecture Board"),
      reason: asString(node.reason, "Board review."),
    };
  }

  return null;
}

export function parseModelNodes(raw: string): GenNode[] {
  const parsed = extractJson(raw);
  const list = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as { nodes?: unknown }).nodes)
      ? ((parsed as { nodes: unknown[] }).nodes)
      : parsed &&
          typeof parsed === "object" &&
          Array.isArray((parsed as { components?: unknown }).components)
        ? ((parsed as { components: unknown[] }).components)
        : null;

  if (!list) {
    throw new Error('Expected JSON like {"nodes":[...]} or a bare array.');
  }

  const nodes = list
    .map(parseOne)
    .filter((node): node is GenNode => Boolean(node));

  if (!nodes.some((node) => node.type === "callout")) {
    throw new Error("Model draft missed a callout component.");
  }
  return nodes;
}
