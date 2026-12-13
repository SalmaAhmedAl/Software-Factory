export type Intent =
  | "integration"
  | "stack"
  | "eventing"
  | "agentic"
  | "boundary"
  | "general";

export type Tone = "proceed" | "exception" | "refuse" | "abstain";

export type Fit = "fit" | "exception" | "reject";

export type EvidenceMode = "cite" | "near-miss" | "insufficient";

export type GenNode =
  | {
      type: "callout";
      tone: Tone;
      kicker: string;
      title: string;
      body: string;
    }
  | {
      type: "spec";
      title: string;
      context: string;
      changeType: string;
      acceptance: string[];
      stop: string;
    }
  | {
      type: "evidence";
      mode: EvidenceMode;
      items: { id: string; title: string; excerpt: string; score: number }[];
    }
  | {
      type: "stackFit";
      rows: { choice: string; verdict: Fit; why: string; standard: string }[];
    }
  | {
      type: "risks";
      rows: { risk: string; severity: "high" | "medium" | "low"; control: string }[];
    }
  | {
      type: "adr";
      id: string;
      title: string;
      status: "proposed" | "abstained";
      decision: string;
      consequences: string[];
      evidenceIds: string[];
    }
  | {
      type: "steps";
      title: string;
      items: { name: string; detail: string }[];
    }
  | {
      type: "gate";
      required: boolean;
      forum: string;
      reason: string;
    }
  | {
      type: "findings";
      verdict: "pass" | "revise" | "block";
      items: { rule: string; level: "block" | "revise" | "note"; message: string }[];
    };

export type PyramidLayer = {
  id: "mission" | "governance" | "skills" | "evidence" | "task" | "contract";
  name: string;
  stability: "stable" | "per skill" | "per run";
  text: string;
  tokens: number;
};

export type LoopStep = {
  id: "spec" | "retrieve" | "draft" | "evaluate" | "revise";
  name: string;
  detail: string;
};

export type DraftSource = "deterministic" | "ollama";

export type FactoryRun = {
  id: string;
  createdAt: string;
  task: string;
  intent: Intent;
  intentLabel: string;
  skill: string;
  proposal: boolean;
  covered: boolean;
  revised: boolean;
  draftSource: DraftSource;
  draftModel?: string;
  pyramid: PyramidLayer[];
  prompt: string;
  steps: LoopStep[];
  nodes: GenNode[];
  verdict: "pass" | "revise" | "block";
};

export type BoardOutcome = "accepted" | "changes" | "rejected" | "abstained";

export type BoardPacket = {
  runId: string;
  filedAt: string;
  task: string;
  title: string;
  intentLabel: string;
  tone: Tone;
  verdict: FactoryRun["verdict"];
  summary: string;
  prompt: string;
  nodes: GenNode[];
  outcome?: BoardOutcome;
  note?: string;
  adrId?: string;
  decidedAt?: string;
};

export type Standard = {
  id: string;
  kind: "standard" | "pattern" | "decision" | "reference";
  title: string;
  summary: string;
  body: string;
  tags: string[];
};

export type Hit = {
  id: string;
  title: string;
  excerpt: string;
  score: number;
  kind: Standard["kind"];
};
