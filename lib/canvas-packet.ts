import type { FactoryRun, GenNode } from "./types";

export type CanvasTone = "success" | "warning" | "danger" | "neutral" | "info";

export type CanvasSection = {
  kind: GenNode["type"];
  title: string;
  tone?: CanvasTone;
  body?: string;
  rows?: { cells: string[]; tone?: CanvasTone }[];
  columns?: string[];
  items?: string[];
  meta?: Record<string, string | boolean | number>;
};

export type CanvasPacket = {
  title: string;
  subtitle: string;
  verdict: FactoryRun["verdict"];
  verdictTone: CanvasTone;
  intentLabel: string;
  skill: string;
  revised: boolean;
  sections: CanvasSection[];
};

const CALLOUT_TONE: Record<
  Extract<GenNode, { type: "callout" }>["tone"],
  CanvasTone
> = {
  proceed: "success",
  exception: "warning",
  refuse: "danger",
  abstain: "neutral",
};

const FIT_TONE: Record<string, CanvasTone> = {
  fit: "success",
  exception: "warning",
  reject: "danger",
};

const VERDICT_TONE: Record<FactoryRun["verdict"], CanvasTone> = {
  pass: "success",
  revise: "warning",
  block: "danger",
};

function sectionFromNode(node: GenNode): CanvasSection {
  if (node.type === "callout") {
    return {
      kind: "callout",
      title: node.title,
      tone: CALLOUT_TONE[node.tone],
      body: node.body,
      meta: { kicker: node.kicker, recommendation: node.tone },
    };
  }

  if (node.type === "spec") {
    return {
      kind: "spec",
      title: node.title,
      body: node.context,
      items: node.acceptance,
      meta: { changeType: node.changeType, stop: node.stop },
    };
  }

  if (node.type === "evidence") {
    return {
      kind: "evidence",
      title: "Evidence",
      body:
        node.mode === "cite"
          ? "Cited for this run."
          : node.mode === "near-miss"
            ? "Below the retrieval bar."
            : "Retrieved, still insufficient.",
      columns: ["id", "title", "score", "excerpt"],
      rows: node.items.map((item) => ({
        cells: [item.id, item.title, String(item.score), item.excerpt],
      })),
      meta: { mode: node.mode },
    };
  }

  if (node.type === "stackFit") {
    return {
      kind: "stackFit",
      title: "Stack fit",
      columns: ["choice", "verdict", "why", "standard"],
      rows: node.rows.map((row) => ({
        cells: [row.choice, row.verdict, row.why, row.standard],
        tone: FIT_TONE[row.verdict] ?? "neutral",
      })),
    };
  }

  if (node.type === "risks") {
    return {
      kind: "risks",
      title: "Risks",
      columns: ["risk", "severity", "control"],
      rows: node.rows.map((row) => ({
        cells: [row.risk, row.severity, row.control],
        tone:
          row.severity === "high"
            ? "danger"
            : row.severity === "medium"
              ? "warning"
              : "neutral",
      })),
    };
  }

  if (node.type === "adr") {
    return {
      kind: "adr",
      title: `${node.id} — ${node.title}`,
      body: node.decision,
      items: node.consequences,
      meta: {
        status: node.status,
        evidenceIds: node.evidenceIds.join(", "),
      },
    };
  }

  if (node.type === "steps") {
    return {
      kind: "steps",
      title: node.title,
      items: node.items.map((item) => `${item.name}: ${item.detail}`),
    };
  }

  if (node.type === "gate") {
    return {
      kind: "gate",
      title: node.required ? "Board gate required" : "Board gate not required",
      tone: node.required ? "warning" : "neutral",
      body: node.reason,
      meta: { forum: node.forum, required: node.required },
    };
  }

  return {
    kind: "findings",
    title: `Findings — ${node.verdict}`,
    tone: VERDICT_TONE[node.verdict],
    columns: ["rule", "level", "message"],
    rows: node.items.map((item) => ({
      cells: [item.rule, item.level, item.message],
      tone:
        item.level === "block"
          ? "danger"
          : item.level === "revise"
            ? "warning"
            : "neutral",
    })),
  };
}

export function toCanvasPacket(run: FactoryRun): CanvasPacket {
  const callout = run.nodes.find((node) => node.type === "callout");
  const title =
    callout?.type === "callout" ? callout.title : "Factory packet";

  return {
    title,
    subtitle: run.task,
    verdict: run.verdict,
    verdictTone: VERDICT_TONE[run.verdict],
    intentLabel: run.intentLabel,
    skill: run.skill,
    revised: run.revised,
    sections: run.nodes.map(sectionFromNode),
  };
}
