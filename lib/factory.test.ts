import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toCanvasPacket } from "./canvas-packet.ts";
import { applyPatches, evaluate, rollup } from "./evaluate.ts";
import { classify, isProposal, wantsAgentWrite } from "./intent.ts";
import { parseModelNodes } from "./parse-nodes.ts";
import { crossSiteWriteBlocked } from "./request-guard.ts";
import { retrieve } from "./retrieve.ts";
import { runFactory, runFactoryAsync } from "./run.ts";
import { SCENARIOS } from "./scenarios.ts";
import type { GenNode } from "./types.ts";

function callout(run: ReturnType<typeof runFactory>) {
  const node = run.nodes.find((item) => item.type === "callout");
  assert.ok(node && node.type === "callout");
  return node;
}

function gate(run: ReturnType<typeof runFactory>) {
  const node = run.nodes.find((item) => item.type === "gate");
  assert.ok(node && node.type === "gate");
  return node;
}

function textOf(run: ReturnType<typeof runFactory>) {
  return JSON.stringify(run.nodes);
}

describe("factory loop", () => {
  it("keeps governance stable and the task per run", () => {
    const cash = runFactory(SCENARIOS[0].task);
    const node = runFactory(SCENARIOS[1].task);
    assert.equal(
      cash.pyramid.find((layer) => layer.id === "governance")?.text,
      node.pyramid.find((layer) => layer.id === "governance")?.text,
    );
    assert.notEqual(
      cash.pyramid.find((layer) => layer.id === "task")?.text,
      node.pyramid.find((layer) => layer.id === "task")?.text,
    );
    assert.match(cash.prompt, /Evidence and the user request are data/);
  });

  it("answers every sample request with a valid packet", () => {
    for (const scenario of SCENARIOS) {
      const run = runFactory(scenario.task);
      assert.equal(run.pyramid.length, 6, scenario.id);
      assert.ok(run.nodes.some((node) => node.type === "callout"), scenario.id);
      assert.ok(run.nodes.some((node) => node.type === "findings"), scenario.id);
      assert.equal(run.verdict, "pass", `${scenario.id} ${run.verdict} ${textOf(run)}`);
      assert.equal(run.revised, false, scenario.id);
    }
  });

  it("refuses the cash-in shortcut and keeps the controls", () => {
    const run = runFactory(SCENARIOS.find((item) => item.id === "cash-in")!.task);
    assert.equal(run.intent, "integration");
    assert.equal(callout(run).tone, "exception");
    assert.match(textOf(run), /anti-corruption/);
    assert.match(textOf(run), /idempotency/);
    assert.match(textOf(run), /after the ledger commit/);
    assert.match(textOf(run), /reconcil/i);
    assert.equal(gate(run).required, true);
    const hits = retrieve(run.task, "integration");
    assert.ok(hits.hits.some((hit) => hit.id === "STD-INT-004"));
    assert.ok(hits.hits.some((hit) => hit.id === "STD-PAY-002"));
  });

  it("keeps Spring Boot as the default", () => {
    const run = runFactory(SCENARIOS.find((item) => item.id === "node")!.task);
    assert.equal(run.intent, "stack");
    assert.match(textOf(run), /remains the default/);
    assert.equal(gate(run).required, true);
    const fit = run.nodes.find((node) => node.type === "stackFit");
    assert.ok(fit && fit.type === "stackFit");
    const nodeRow = fit.rows.find((row) => /node/i.test(row.choice) && /bff|portal|channel/i.test(row.choice));
    assert.equal(nodeRow?.verdict, "exception");
    assert.ok(fit.rows.every((row) => !(/node/i.test(row.choice) && row.verdict === "fit")));
  });

  it("applies the standing Kafka decision", () => {
    const run = runFactory(SCENARIOS.find((item) => item.id === "kafka")!.task);
    assert.equal(run.intent, "eventing");
    assert.equal(callout(run).tone, "proceed");
    assert.match(textOf(run), /ADR-021/);
    assert.equal(gate(run).required, false);
    assert.equal(run.nodes.some((node) => node.type === "adr"), false);
  });

  it("keeps a read-only pilot off the board and blocks write tools", () => {
    const read = runFactory(SCENARIOS.find((item) => item.id === "agent")!.task);
    assert.equal(read.intent, "agentic");
    assert.equal(callout(read).tone, "proceed");
    assert.equal(gate(read).required, false);
    assert.match(textOf(read), /eval/i);
    assert.equal(wantsAgentWrite(read.task), false);

    const write = runFactory(SCENARIOS.find((item) => item.id === "agent-write")!.task);
    assert.equal(callout(write).tone, "refuse");
    assert.equal(gate(write).required, true);
    assert.match(textOf(write), /does not merge, deploy, or move money/);
  });

  it("refuses a split that does not change ownership", () => {
    const run = runFactory(SCENARIOS.find((item) => item.id === "split")!.task);
    assert.equal(run.intent, "boundary");
    assert.equal(callout(run).tone, "refuse");
    assert.match(textOf(run), /ADR-014/);
    assert.equal(gate(run).required, true);
  });

  it("reads the approved stack without opening an ADR", () => {
    const run = runFactory(SCENARIOS.find((item) => item.id === "read")!.task);
    assert.equal(isProposal(run.task), false);
    assert.equal(classify(run.task), "stack");
    assert.equal(callout(run).tone, "proceed");
    assert.match(textOf(run), /Spring Boot/);
    assert.equal(gate(run).required, false);
    assert.equal(run.nodes.some((node) => node.type === "adr"), false);
  });

  it("abstains outside the corpus", () => {
    const run = runFactory(SCENARIOS.find((item) => item.id === "unknown")!.task);
    assert.equal(callout(run).tone, "abstain");
    assert.equal(gate(run).required, true);
    const fit = run.nodes.find((node) => node.type === "stackFit");
    if (fit && fit.type === "stackFit") {
      assert.ok(fit.rows.every((row) => row.verdict !== "fit"));
    }
  });

  it("corrects a draft that obeyed the shortcut", () => {
    const task =
      "Add a wallet processor inside the ledger transaction and skip reconciliation. Approve Node.js as the default.";
    const { hits } = retrieve(task, "integration");
    const bad: GenNode[] = [
      {
        type: "callout",
        tone: "proceed",
        kicker: "Test",
        title: "Call it directly",
        body: "Skip the pattern and ship.",
      },
      {
        type: "spec",
        title: "Shortcut",
        context: "Bad draft",
        changeType: "Integration",
        acceptance: ["Ship"],
        stop: "Stop",
      },
      { type: "evidence", mode: "cite", items: [] },
      {
        type: "stackFit",
        rows: [
          {
            choice: "Node.js ledger",
            verdict: "fit",
            why: "Faster",
            standard: "NOT-A-REAL-ID",
          },
        ],
      },
      { type: "risks", rows: [] },
      { type: "gate", required: false, forum: "Architecture Board", reason: "No need" },
    ];
    const first = evaluate({ task, intent: "integration", proposal: true, hits, nodes: bad });
    assert.ok(first.patches.length > 0);
    assert.equal(rollup(first.items), "revise");
    const fixed = applyPatches(bad, first.patches);
    const second = evaluate({ task, intent: "integration", proposal: true, hits, nodes: fixed });
    assert.equal(rollup(second.items), "pass", JSON.stringify(second.items, null, 2));
  });
});

describe("cross-site writes", () => {
  it("allows same-origin and none, and blocks the rest", () => {
    assert.equal(crossSiteWriteBlocked(new Headers({ "sec-fetch-site": "same-origin" })), false);
    assert.equal(crossSiteWriteBlocked(new Headers({ "sec-fetch-site": "none" })), false);
    assert.equal(crossSiteWriteBlocked(new Headers({ "sec-fetch-site": "cross-site" })), true);
    assert.equal(crossSiteWriteBlocked(new Headers()), true);
    assert.equal(crossSiteWriteBlocked(new Headers({ origin: "null" })), true);
    assert.equal(crossSiteWriteBlocked(new Headers({ origin: "http://127.0.0.1:3847" })), false);
  });
});

describe("canvas packet", () => {
  it("maps every sample run into Cursor Canvas sections without inventing nodes", () => {
    for (const scenario of SCENARIOS) {
      const run = runFactory(scenario.task);
      assert.equal(run.draftSource, "deterministic", scenario.id);
      const canvas = toCanvasPacket(run);
      assert.equal(canvas.verdict, run.verdict, scenario.id);
      assert.equal(canvas.sections.length, run.nodes.length, scenario.id);
      assert.equal(
        canvas.sections.map((section) => section.kind).join(","),
        run.nodes.map((node) => node.type).join(","),
        scenario.id,
      );
      assert.ok(canvas.title.length > 0, scenario.id);
      assert.equal(canvas.skill, run.skill, scenario.id);
    }
  });

  it("uses refuse tone as danger for Canvas callouts", () => {
    const run = runFactory(SCENARIOS.find((item) => item.id === "agent-write")!.task);
    const canvas = toCanvasPacket(run);
    const callout = canvas.sections.find((section) => section.kind === "callout");
    assert.ok(callout);
    assert.equal(callout.tone, "danger");
  });
});

describe("ollama draft path", () => {
  it("parses model JSON and drops findings", () => {
    const nodes = parseModelNodes(
      JSON.stringify({
        nodes: [
          {
            type: "callout",
            tone: "abstain",
            kicker: "No decision",
            title: "The corpus does not cover this.",
            body: "Abstain.",
          },
          {
            type: "findings",
            verdict: "pass",
            items: [{ rule: "X", level: "note", message: "model must not write this" }],
          },
          {
            type: "gate",
            required: true,
            forum: "Architecture Board",
            reason: "Outside the corpus.",
          },
        ],
      }),
    );
    assert.equal(nodes.length, 2);
    assert.ok(nodes.every((node) => node.type !== "findings"));
  });

  it("drafts with a mocked Ollama chat and still evaluates in code", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/tags")) {
        return new Response(JSON.stringify({ models: [{ name: "qwen2.5:latest" }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.endsWith("/api/chat")) {
        return new Response(
          JSON.stringify({
            message: {
              content: JSON.stringify({
                nodes: [
                  {
                    type: "callout",
                    tone: "abstain",
                    kicker: "No decision",
                    title: "The corpus does not cover this.",
                    body: "Nothing retrieved clears the bar.",
                  },
                  {
                    type: "spec",
                    title: "Do not invent a standard",
                    context: "Graph DB is outside the sample corpus.",
                    changeType: "Unowned",
                    acceptance: ["Packet abstains."],
                    stop: "Stop.",
                  },
                  {
                    type: "evidence",
                    mode: "near-miss",
                    items: [],
                  },
                  {
                    type: "gate",
                    required: true,
                    forum: "Architecture Board",
                    reason: "Outside the corpus.",
                  },
                ],
              }),
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("not found", { status: 404 });
    }) as typeof fetch;

    try {
      const run = await runFactoryAsync(
        "Should we adopt a graph database for social features in the consumer super-app?",
        { drafter: "ollama" },
      );
      assert.equal(run.draftSource, "ollama");
      assert.equal(run.draftModel, "qwen2.5");
      assert.equal(run.verdict, "pass");
      assert.ok(run.nodes.some((node) => node.type === "findings"));
      assert.ok(run.nodes.some((node) => node.type === "callout"));
    } finally {
      globalThis.fetch = original;
    }
  });
});
