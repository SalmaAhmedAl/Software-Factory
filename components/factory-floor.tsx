"use client";

import { useEffect, useState } from "react";
import { GenuiView } from "@/components/genui-view";
import { PyramidPanel } from "@/components/pyramid-panel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { filePacket } from "@/lib/desk";
import { packetFromRun, shouldFile } from "@/lib/packet";
import { previewPyramid } from "@/lib/pyramid";
import { SCENARIOS } from "@/lib/scenarios";
import type { DraftSource, FactoryRun } from "@/lib/types";

const preview = previewPyramid();

type OllamaProbe =
  | { ok: true; model: string; host: string }
  | { ok: false; model: string; host: string; error: string }
  | null;

export function FactoryFloor() {
  const [task, setTask] = useState("");
  const [run, setRun] = useState<FactoryRun | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filed, setFiled] = useState(false);
  const [drafter, setDrafter] = useState<DraftSource>("deterministic");
  const [ollama, setOllama] = useState<OllamaProbe>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/factory/ollama");
        const body = (await response.json()) as OllamaProbe;
        if (!cancelled) setOllama(body);
      } catch {
        if (!cancelled) {
          setOllama({
            ok: false,
            host: "http://127.0.0.1:11434",
            model: "qwen2.5",
            error: "Cannot reach the Ollama status endpoint.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit(nextTask = task) {
    const value = nextTask.trim();
    if (value.length < 8 || running) return;
    setRunning(true);
    setError(null);
    setFiled(false);
    try {
      const response = await fetch("/api/factory/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ task: value, drafter }),
      });
      const body = (await response.json()) as { run?: FactoryRun; error?: string };
      if (!response.ok || !body.run) {
        throw new Error(body.error ?? "The factory did not answer.");
      }
      setRun(body.run);
    } catch (cause) {
      setRun(null);
      setError(cause instanceof Error ? cause.message : "The factory did not answer.");
    } finally {
      setRunning(false);
    }
  }

  function file() {
    if (!run) return;
    filePacket(packetFromRun(run));
    setFiled(true);
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[18.5rem_minmax(0,1fr)] lg:px-6">
      <div className="order-2 lg:order-1">
        <PyramidPanel
          layers={run?.pyramid ?? preview.layers}
          prompt={run?.prompt ?? preview.prompt}
          live={Boolean(run)}
        />
      </div>
      <div className="order-1 flex flex-col gap-6 lg:order-2">
        <section>
          <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
            Architecture board, before the meeting
          </p>
          <h1 className="mt-2 max-w-xl font-display text-4xl leading-tight tracking-tight">
            A change comes in. A decision packet goes out.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Describe what a squad wants to build or to skip. The factory writes a spec, retrieves only
            the standards it may cite, and answers as a screen. The evaluator is code. The board still
            decides.
          </p>
        </section>

        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label htmlFor="change" className="text-sm font-medium">
            Change request
          </label>
          <Textarea
            id="change"
            value={task}
            maxLength={2000}
            placeholder="A squad wants a new processor, a second language, a topic, or an agent that can deploy."
            className="min-h-32 bg-card"
            onChange={(event) => setTask(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                void submit();
              }
            }}
          />
          <fieldset className="flex flex-wrap items-center gap-3 text-sm">
            <legend className="sr-only">Draft source</legend>
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="drafter"
                checked={drafter === "deterministic"}
                onChange={() => setDrafter("deterministic")}
              />
              Deterministic (no model)
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="drafter"
                checked={drafter === "ollama"}
                onChange={() => setDrafter("ollama")}
              />
              Local Ollama (qwen2.5)
            </label>
            <span className="text-xs text-muted-foreground">
              {ollama === null
                ? "Checking Ollama…"
                : ollama.ok
                  ? `Ready at ${ollama.host} · ${ollama.model}`
                  : ollama.error}
            </span>
          </fieldset>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="submit"
              disabled={
                running ||
                task.trim().length < 8 ||
                (drafter === "ollama" && ollama !== null && !ollama.ok)
              }
            >
              {running
                ? drafter === "ollama"
                  ? "Drafting with Ollama…"
                  : "Running the loop…"
                : "Run the factory"}
            </Button>
            <span className="text-xs text-muted-foreground">{task.length}/2000 · Ctrl+Enter</span>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Sample requests">
            {SCENARIOS.map((scenario) => (
              <Button
                key={scenario.id}
                type="button"
                size="sm"
                variant={task === scenario.task ? "secondary" : "outline"}
                aria-pressed={task === scenario.task}
                onClick={() => {
                  setTask(scenario.task);
                  void submit(scenario.task);
                }}
              >
                {scenario.label}
              </Button>
            ))}
          </div>
        </form>

        <p className="sr-only" aria-live="polite">
          {running ? "Running the factory loop." : error ? error : run ? "Packet ready." : ""}
        </p>
        {error ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm" role="alert">
            {error}
          </p>
        ) : null}

        {run ? (
          <>
            <ol className="grid gap-2 sm:grid-cols-5" aria-label="Factory loop">
              {run.steps.map((step, index) => (
                <li key={step.id} className="rounded-lg border bg-card px-2.5 py-2">
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <p className="text-sm font-medium">{step.name}</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{step.detail}</p>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>{run.skill}</span>
              <span aria-hidden>·</span>
              <span>{run.intentLabel}</span>
              <span aria-hidden>·</span>
              <span>{run.revised ? "Corrected once" : "First draft held"}</span>
              <span aria-hidden>·</span>
              <span>
                {run.draftSource === "ollama"
                  ? `Ollama · ${run.draftModel ?? "local"}`
                  : "No model call"}
              </span>
            </div>
            <GenuiView nodes={run.nodes} />
            {shouldFile(run) ? (
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" onClick={file} disabled={filed}>
                  {filed ? "Filed" : "File with the board"}
                </Button>
                {filed ? (
                  <a href="/board" className="text-sm underline-offset-2 hover:underline">
                    Open the queue
                  </a>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Filing keeps the packet in this browser. It does not accept the decision.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                This packet does not open a board item. The recommendation is the answer.
              </p>
            )}
          </>
        ) : (
          <section className="grid gap-3 sm:grid-cols-3">
            {[
              ["Spec before opinion", "The request becomes acceptance criteria and a stop rule."],
              ["Retrieve before citing", "A standard that was not retrieved cannot be quoted."],
              ["Evaluate before the board", "Shortcuts in the request do not survive the check."],
            ].map(([title, body]) => (
              <article key={title} className="rounded-xl border bg-card px-3 py-3">
                <h2 className="text-sm font-medium">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p>
              </article>
            ))}
          </section>
        )}

        <details className="rounded-xl border bg-card px-4 py-3 text-sm leading-6">
          <summary className="cursor-pointer font-medium">Where this shape comes from</summary>
          <div className="mt-3 space-y-3 text-muted-foreground">
            <p>
              Generative UI here means the answer is a closed catalog — callout, spec, evidence, choices,
              risks, a draft ADR, a plan, a board gate. The renderer drops anything else. That is the
              guardrail, the same idea as mapping a tool result to a component you already trust.
            </p>
            <p>
              The pyramid is the brief: mission, governance, skill, evidence, task, output contract.
              Governance is also code, so a sentence in the request cannot waive it. Copy the pyramid
              into Cursor when you want a coding agent to build from the same contract.
            </p>
            <p>
              The loop — spec, retrieve, draft, evaluate, revise, then a human — is the software factory
              from the modern-software course. The default drafter is a specialist in this repo. Flip to
              Local Ollama to draft with qwen2.5 on your machine (`ollama serve` + `ollama pull qwen2.5`).
              The Next app must run on the same host as Ollama. The evaluator stays in code either way.
            </p>
          </div>
        </details>
      </div>
    </div>
  );
}
