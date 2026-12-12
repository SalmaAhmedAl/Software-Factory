"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { PyramidLayer } from "@/lib/types";

const WIDTHS = ["78%", "84%", "89%", "94%", "97%", "100%"];

export function PyramidPanel({
  layers,
  prompt,
  live,
}: {
  layers: PyramidLayer[];
  prompt: string;
  live: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const total = layers.reduce((sum, layer) => sum + layer.tokens, 0);
  const stable = layers
    .filter((layer) => layer.stability === "stable")
    .reduce((sum, layer) => sum + layer.tokens, 0);
  const stableShare = total === 0 ? 0 : Math.round((stable / total) * 100);

  async function copy() {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <aside className="flex flex-col gap-4">
      <div>
        <h2 className="font-display text-2xl tracking-tight">Prompt pyramid</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {live
            ? "This is the contract for the run you are looking at. Higher layers win. Evidence is data."
            : "Mission and governance stay put. Evidence and the task are filled when you run."}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        {layers.map((layer, index) => (
          <details
            key={layer.id}
            className="group mx-auto rounded-md border bg-card px-3 py-2"
            style={{ width: WIDTHS[index] ?? "100%" }}
          >
            <summary className="cursor-pointer list-none text-sm [&::-webkit-details-marker]:hidden">
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{layer.name}</span>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {layer.stability} · ≈{layer.tokens}
                </span>
              </span>
            </summary>
            <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap font-sans text-xs leading-5 text-muted-foreground">
              {layer.text}
            </pre>
          </details>
        ))}
      </div>
      <div>
        <div className="flex h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="bg-primary" style={{ width: `${stableShare}%` }} />
        </div>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Stable prefix ≈ {stable} tokens ({stableShare}%). This run adds ≈ {total - stable}. Coding-agent
          shells measured on trademark.dev often carry tens or hundreds of thousands before the request
          starts. Keep the prefix cacheable, and keep retrieved pages in a layer that cannot give orders.
        </p>
      </div>
      <Button type="button" variant="outline" onClick={copy}>
        {copied ? "Copied" : "Copy pyramid"}
      </Button>
    </aside>
  );
}
