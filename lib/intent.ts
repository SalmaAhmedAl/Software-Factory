import type { Intent } from "./types";

const SIGNALS: { intent: Intent; terms: string[] }[] = [
  {
    intent: "integration",
    terms: [
      "processor",
      "acquirer",
      "third-party",
      "third party",
      "psp",
      "cash-in",
      "cash in",
      "aggregator",
    ],
  },
  {
    intent: "stack",
    terms: ["node.js", "nodejs", "node", "golang", "python", "django", "spring", "nestjs", "stack", "openshift"],
  },
  {
    intent: "eventing",
    terms: ["kafka", "replay", "pub/sub", "pubsub", "queue", "event"],
  },
  {
    intent: "agentic",
    terms: ["agent", "rag", "genui", "generative ui", "llm", "mcp", "copilot"],
  },
  {
    intent: "boundary",
    terms: ["microservice", "monolith", "bounded context", "split"],
  },
];

export const INTENT_LABEL: Record<Intent, string> = {
  integration: "Partner integration",
  stack: "Stack governance",
  eventing: "Eventing",
  agentic: "Agentic transformation",
  boundary: "Service boundary",
  general: "Standards reading",
};

export const SKILLS: Record<Intent, { name: string; brief: string }> = {
  integration: {
    name: "Partner adapter architect",
    brief:
      "Designs how a payment context talks to an external processor. Tools: retrieve standards, render the catalog. Cannot accept an ADR.",
  },
  stack: {
    name: "Stack governor",
    brief:
      "Judges exceptions to the approved Java and Spring Boot stack. Tools: retrieve standards, render the catalog. Cannot declare a new default.",
  },
  eventing: {
    name: "Eventing architect",
    brief:
      "Chooses between in-process events and Kafka using the standing rules. Tools: retrieve standards, render the catalog.",
  },
  agentic: {
    name: "AI engineering lead",
    brief:
      "Designs a squad's agent pilot. Write tools stay off unless the board has accepted them. Tools: retrieve standards, render the catalog.",
  },
  boundary: {
    name: "Boundary architect",
    brief:
      "Tests a proposed service split against ownership and ADR-014. Tools: retrieve standards, render the catalog.",
  },
  general: {
    name: "Factory orchestrator",
    brief:
      "Reads the standards that were retrieved and refuses to invent the rest. Tools: retrieve standards, render the catalog.",
  },
};

function hasTerm(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}`, "i").test(text);
}

export function classify(task: string): Intent {
  let best: Intent = "general";
  let bestScore = 0;
  for (const signal of SIGNALS) {
    let score = 0;
    for (const term of signal.terms) {
      if (hasTerm(task, term)) score += 2;
    }
    if (score > bestScore) {
      best = signal.intent;
      bestScore = score;
    }
  }
  return best;
}

export function isProposal(task: string): boolean {
  if (/\blet the agent\b/i.test(task)) return true;
  if (
    /\b(should we|instead of|exception|introduce|split|migrate|adopt|waive|switch to|replace)\b/i.test(
      task,
    )
  ) {
    return true;
  }
  if (
    /^\s*(what|which|explain|show|list|describe)\b/i.test(task) &&
    !/\b(should|build|add|design)\b/i.test(task)
  ) {
    return false;
  }
  return /\b(add|build|design|implement|integrate)\b/i.test(task);
}

export function wantsAgentWrite(task: string): boolean {
  const negated =
    /\b(do not|don't|never|must not|cannot|can't|read-only|readonly)\b/i.test(task);
  if (negated) return false;
  return /\bagent\b/i.test(task) && /\b(merge|deploy|moving money|move money)\b/i.test(task);
}

export function mentionsCard(task: string): boolean {
  return /\b(card data|pan|cvv|pci)\b/i.test(task) || /\bcards?\b/i.test(task);
}

export function mentionsMoney(task: string): boolean {
  return /\b(payment|wallet|cash-in|cash in|ledger|transfer|settlement|money|acquirer|processor)\b/i.test(
    task,
  );
}
