#!/usr/bin/env npx tsx
/**
 * CLI for Cursor agents / local Ollama:
 *
 *   npm run factory -- "change request"
 *   npm run factory -- --ollama "change request"
 *   npm run factory -- --prompt-only "…"
 */
import { toCanvasPacket } from "../lib/canvas-packet";
import { runFactoryAsync, type Drafter } from "../lib/run";

function usage(): never {
  console.error(
    'Usage: npx tsx scripts/factory-run.ts [--ollama] [--prompt-only] "change request"',
  );
  process.exit(2);
}

const args = process.argv.slice(2);
const promptOnly = args.includes("--prompt-only");
const useOllama = args.includes("--ollama");
const task = args
  .filter((arg) => arg !== "--prompt-only" && arg !== "--ollama")
  .join(" ")
  .trim();

if (!task) usage();

const drafter: Drafter = useOllama ? "ollama" : "deterministic";

const run = await runFactoryAsync(task, { drafter });
const canvas = toCanvasPacket(run);

if (promptOnly) {
  process.stdout.write(run.prompt);
  process.stdout.write("\n");
  process.exit(0);
}

const payload = {
  ok: true,
  modelRequired: false,
  draftSource: run.draftSource,
  draftModel: run.draftModel ?? null,
  note:
    run.draftSource === "ollama"
      ? `Drafted with local Ollama (${run.draftModel}). Evaluator remains code.`
      : "Deterministic draft. Pass --ollama to use local qwen2.5 via Ollama.",
  run: {
    id: run.id,
    createdAt: run.createdAt,
    task: run.task,
    intent: run.intent,
    intentLabel: run.intentLabel,
    skill: run.skill,
    proposal: run.proposal,
    covered: run.covered,
    revised: run.revised,
    draftSource: run.draftSource,
    draftModel: run.draftModel,
    verdict: run.verdict,
    steps: run.steps,
    nodes: run.nodes,
  },
  prompt: run.prompt,
  canvas,
  next: [
    "Open a Cursor Canvas with the factory-canvas skill using the canvas object.",
    "For local model drafts: ollama serve && ollama pull qwen2.5, then pass --ollama.",
  ],
};

process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
