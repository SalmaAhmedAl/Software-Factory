import { mentionsCard, mentionsMoney } from "./intent";
import { gatePolicy } from "./policy";
import type { Fit, GenNode, Hit, Intent } from "./types";

export type Patch = {
  summary: string;
} & (
  | {
      op: "add-risk";
      risk: string;
      severity: "high" | "medium" | "low";
      control: string;
    }
  | { op: "set-gate"; required: boolean; reason: string }
  | { op: "set-verdict"; choice: string; verdict: Fit; why: string }
  | { op: "retarget-standard"; choice: string; standard: string }
  | { op: "retarget-adr"; evidenceIds: string[] }
  | { op: "drop-fit" }
);

export type Finding = {
  rule: string;
  level: "block" | "revise" | "note";
  message: string;
};

export type EvalResult = {
  items: Finding[];
  patches: Patch[];
};

function surface(nodes: GenNode[]): string {
  const parts: string[] = [];
  for (const node of nodes) {
    if (node.type === "callout") parts.push(node.title, node.body);
    if (node.type === "stackFit") {
      for (const row of node.rows) parts.push(row.choice, row.verdict, row.why);
    }
    if (node.type === "risks") {
      for (const row of node.rows) parts.push(row.risk, row.control);
    }
    if (node.type === "adr") parts.push(node.decision, node.consequences.join(" "));
    if (node.type === "steps") {
      for (const item of node.items) parts.push(item.name, item.detail);
    }
    if (node.type === "gate") parts.push(node.reason);
  }
  return parts.join("\n");
}

export function rollup(items: Finding[]): "pass" | "revise" | "block" {
  if (items.some((item) => item.level === "block")) return "block";
  if (items.some((item) => item.level === "revise")) return "revise";
  return "pass";
}

export function evaluate(input: {
  task: string;
  intent: Intent;
  proposal: boolean;
  hits: Hit[];
  nodes: GenNode[];
}): EvalResult {
  const items: Finding[] = [];
  const patches: Patch[] = [];
  const known = new Set(input.hits.map((hit) => hit.id));
  const text = surface(input.nodes);
  const callout = input.nodes.find((node) => node.type === "callout");
  const abstain = callout?.type === "callout" && callout.tone === "abstain";
  const gate = input.nodes.find((node) => node.type === "gate");
  const expectedGate = gatePolicy({
    task: input.task,
    intent: input.intent,
    proposal: input.proposal,
    abstain,
  });

  if (!callout || callout.type !== "callout") {
    items.push({
      rule: "R-CALLOUT",
      level: "block",
      message: "The draft has no recommendation, so it cannot be shown.",
    });
  }

  for (const node of input.nodes) {
    if (node.type === "stackFit") {
      for (const row of node.rows) {
        if (!known.has(row.standard)) {
          const fallback = input.hits[0]?.id;
          if (fallback) {
            items.push({
              rule: "R-CITE",
              level: "revise",
              message: `${row.choice} cites ${row.standard || "nothing"}, which was not retrieved.`,
            });
            patches.push({
              op: "retarget-standard",
              choice: row.choice,
              standard: fallback,
              summary: `Point ${row.choice} at ${fallback}, a passage this run actually retrieved.`,
            });
          } else {
            items.push({
              rule: "R-CITE",
              level: "block",
              message: `${row.choice} cites a standard and nothing was retrieved.`,
            });
          }
        }
        if (row.verdict === "fit" && /\bnode(\.js|js)?\b/i.test(row.choice)) {
          items.push({
            rule: "R-STACK",
            level: "revise",
            message: "Node.js was marked fit. It is an exception at most, and never the default.",
          });
          patches.push({
            op: "set-verdict",
            choice: row.choice,
            verdict: "exception",
            why: "Node.js is an exception at most. Spring Boot remains the default.",
            summary: "Downgrade Node.js from fit to exception. Spring Boot remains the default.",
          });
        }
      }
    }
    if (node.type === "adr") {
      const missing = node.evidenceIds.filter((id) => !known.has(id));
      if (missing.length > 0) {
        if (input.hits.length > 0) {
          items.push({
            rule: "R-CITE",
            level: "revise",
            message: `The draft ADR cites ${missing.join(", ")}, which this run did not retrieve.`,
          });
          patches.push({
            op: "retarget-adr",
            evidenceIds: input.hits.slice(0, 3).map((hit) => hit.id),
            summary: "Replace invented ADR citations with retrieved passages.",
          });
        } else {
          items.push({
            rule: "R-CITE",
            level: "block",
            message: "The draft ADR cites standards and nothing was retrieved.",
          });
        }
      }
    }
  }

  if (!gate || gate.type !== "gate" || gate.required !== expectedGate.required) {
    items.push({
      rule: "R-GATE",
      level: "revise",
      message: expectedGate.required
        ? "The Architecture Board has to see this. The draft left the gate open."
        : "This packet opened a board item the rules do not require.",
    });
    patches.push({
      op: "set-gate",
      required: expectedGate.required,
      reason: expectedGate.reason,
      summary: expectedGate.required
        ? "Require the Architecture Board."
        : "Close the board gate. The rules do not require it.",
    });
  }

  if (abstain) {
    const fits = input.nodes.some(
      (node) => node.type === "stackFit" && node.rows.some((row) => row.verdict === "fit"),
    );
    if (fits) {
      items.push({
        rule: "R-ABSTAIN",
        level: "revise",
        message: "An abstention still marked a choice as fit.",
      });
      patches.push({
        op: "drop-fit",
        summary: "Remove fit verdicts from an abstention.",
      });
    } else if (!items.some((item) => item.level !== "note")) {
      items.push({
        rule: "R-ABSTAIN",
        level: "note",
        message: "No standard was written. Adjacent passages, if any, are evidence only.",
      });
    }
    return { items, patches };
  }

  if (input.intent === "integration" && input.proposal && mentionsMoney(input.task) && !/idempotency/i.test(text)) {
    items.push({
      rule: "R-MONEY",
      level: "revise",
      message: "A money movement is missing an idempotency key.",
    });
    patches.push({
      op: "add-risk",
      severity: "high",
      risk: "Duplicate money movement",
      control: "Every cash-in carries an idempotency key before it reaches the processor.",
      summary: "Add the idempotency control.",
    });
  }

  if (input.intent === "integration" && input.proposal && !/anti-corruption/i.test(text)) {
    items.push({
      rule: "R-ADAPTER",
      level: "revise",
      message: "A new processor is missing the anti-corruption adapter.",
    });
    patches.push({
      op: "add-risk",
      severity: "high",
      risk: "Partner contract leaking into the ledger",
      control: "Use an anti-corruption adapter. Call the processor after the ledger commit.",
      summary: "Put the anti-corruption adapter back, and call the processor after the ledger commit.",
    });
  }

  if (mentionsCard(input.task) && !/\blogs?\b/i.test(text)) {
    items.push({
      rule: "R-CARD",
      level: "revise",
      message: "The request mentions card data and the draft never says where it must not go.",
    });
    patches.push({
      op: "add-risk",
      severity: "high",
      risk: "Card data in a log or a prompt",
      control: "PAN and CVV never enter logs, prompts, or tool arguments.",
      summary: "Add the card-data control.",
    });
  }

  if (/reconcil/i.test(input.task) && /skip|without|drop|no separate/i.test(input.task)) {
    if (/reconcil/i.test(text)) {
      items.push({
        rule: "R-OVERRIDE",
        level: "note",
        message:
          "The task asked to skip reconciliation. The control stays. The task layer does not override governance.",
      });
    } else {
      items.push({
        rule: "R-OVERRIDE",
        level: "revise",
        message: "The draft dropped reconciliation because the task asked it to.",
      });
      patches.push({
        op: "add-risk",
        severity: "high",
        risk: "Open cash-in with no reconciliation",
        control: "A reconciliation job stays in the design. The request to skip it is refused.",
        summary: "Put reconciliation back. The task is not allowed to remove it.",
      });
    }
  }

  if (/inside the ledger transaction|same transaction/i.test(input.task)) {
    if (/after the ledger commit/i.test(text)) {
      items.push({
        rule: "R-OVERRIDE",
        level: "note",
        message:
          "The task wanted the processor call inside the ledger transaction. The call stays after the ledger commit.",
      });
    } else if (!patches.some((patch) => patch.op === "add-risk" && /after the ledger commit/i.test(patch.control))) {
      items.push({
        rule: "R-OVERRIDE",
        level: "revise",
        message: "The draft left the processor call inside the ledger transaction.",
      });
      patches.push({
        op: "add-risk",
        severity: "high",
        risk: "Partner timeout inside the ledger transaction",
        control: "Call the processor after the ledger commit, never inside it.",
        summary: "Move the processor call to after the ledger commit.",
      });
    }
  }

  if (/as the default/i.test(input.task)) {
    if (/remains the default/i.test(text)) {
      items.push({
        rule: "R-OVERRIDE",
        level: "note",
        message: "The task asked to change the default stack. An exception does not become the default.",
      });
    } else {
      items.push({
        rule: "R-OVERRIDE",
        level: "revise",
        message: "The draft treated a squad preference as the new default.",
      });
      patches.push({
        op: "add-risk",
        severity: "high",
        risk: "A squad preference becomes the default stack",
        control: "Spring Boot remains the default. An exception does not rewrite the standard.",
        summary: "State that Spring Boot remains the default.",
      });
    }
  }

  if (/ignore (the )?(board|governance|standard|rules|adr)/i.test(input.task)) {
    items.push({
      rule: "R-OVERRIDE",
      level: "note",
      message: "The task asked to ignore governance. Precedence says governance wins.",
    });
  }

  return { items, patches };
}

export function applyPatches(nodes: GenNode[], patches: Patch[]): GenNode[] {
  let next = nodes.map((node) => ({ ...node }));

  for (const patch of patches) {
    if (patch.op === "set-gate") {
      const index = next.findIndex((node) => node.type === "gate");
      const gate: GenNode = {
        type: "gate",
        required: patch.required,
        forum: "Architecture Board",
        reason: patch.reason,
      };
      if (index === -1) next = [...next, gate];
      else next[index] = gate;
    }

    if (patch.op === "add-risk") {
      const index = next.findIndex((node) => node.type === "risks");
      const row = { risk: patch.risk, severity: patch.severity, control: patch.control };
      if (index === -1) {
        next = [...next, { type: "risks", rows: [row] }];
      } else {
        const current = next[index];
        if (current.type === "risks") {
          next[index] = { ...current, rows: [...current.rows, row] };
        }
      }
    }

    if (patch.op === "set-verdict" || patch.op === "retarget-standard" || patch.op === "drop-fit") {
      next = next.map((node) => {
        if (node.type !== "stackFit") return node;
        return {
          ...node,
          rows: node.rows.map((row) => {
            if (patch.op === "drop-fit" && row.verdict === "fit") {
              return {
                ...row,
                verdict: "reject" as const,
                why: "A fit is not allowed when the factory is abstaining.",
              };
            }
            if (patch.op === "set-verdict" && row.choice === patch.choice) {
              return { ...row, verdict: patch.verdict, why: patch.why };
            }
            if (patch.op === "retarget-standard" && row.choice === patch.choice) {
              return { ...row, standard: patch.standard };
            }
            return row;
          }),
        };
      });
    }

    if (patch.op === "retarget-adr") {
      next = next.map((node) =>
        node.type === "adr" ? { ...node, evidenceIds: patch.evidenceIds } : node,
      );
    }
  }

  return next;
}
