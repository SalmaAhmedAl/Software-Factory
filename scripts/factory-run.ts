#!/usr/bin/env npx tsx
/**
 * CLI for Cursor agents: run the deterministic factory and emit JSON
 * for chat + Cursor Canvas. No local model required.
 *
 *   npx tsx scripts/factory-run.ts "add a new payment processor"
 *   npx tsx scripts/factory-run.ts --prompt-only "…"
 */
import { toCanvasPacket } from "../lib/canvas-packet";
import { runFactory } from "../lib/run";

function usage(): never {
  console.error(
    'Usage: npx tsx scripts/factory-run.ts [--prompt-only] "change request"',
  );
  process.exit(2);
}

const args = process.argv.slice(2);
const promptOnly = args.includes("--prompt-only");
const task = args.filter((arg) => arg !== "--prompt-only").join(" ").trim();

if (!task) usage();

const run = runFactory(task);
const canvas = toCanvasPacket(run);

if (promptOnly) {
  process.stdout.write(run.prompt);
  process.stdout.write("\n");
  process.exit(0);
}

const payload = {
  ok: true,
  modelRequired: false,
  note: "Deterministic draft. Cursor hosted models are optional for experimental drafting; never required to run this CLI.",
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
    verdict: run.verdict,
    steps: run.steps,
    nodes: run.nodes,
  },
  prompt: run.prompt,
  canvas,
  next: [
    "Open a Cursor Canvas with the factory-canvas skill using the canvas object.",
    "Or paste prompt into a hosted Cursor model only if you need an alternate draft — then re-run evaluate.",
  ],
};

process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
