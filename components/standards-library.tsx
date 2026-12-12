"use client";

import { useEffect, useMemo, useState } from "react";
import { CORPUS } from "@/lib/corpus";

const KIND: Record<string, string> = {
  standard: "Standard",
  pattern: "Pattern",
  decision: "Standing decision",
  reference: "Reference",
};

export function StandardsLibrary() {
  const [query, setQuery] = useState("");

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);

  const documents = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return CORPUS;
    return CORPUS.filter((doc) =>
      [doc.id, doc.title, doc.summary, doc.body, doc.tags.join(" "), doc.kind]
        .join("\n")
        .toLowerCase()
        .includes(needle),
    );
  }, [query]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 lg:px-6">
      <header>
        <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
          Retrieval corpus
        </p>
        <h1 className="mt-2 font-display text-4xl tracking-tight">Standards the factory may cite</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Sample data, standing in for the Architecture Board&apos;s real standards, patterns, and ADRs.
          Passages are evidence. They do not outrank governance. Replace{" "}
          <span className="font-mono text-xs">lib/corpus.ts</span> to point the factory at your own rules.
        </p>
      </header>
      <label className="flex flex-col gap-2 text-sm font-medium">
        Search the corpus
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Kafka, ledger, OpenShift, agent"
          className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>
      {documents.length === 0 ? (
        <p className="rounded-xl border bg-card px-4 py-6 text-sm">
          Nothing in the sample corpus matches that.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {documents.map((doc) => (
            <article
              key={doc.id}
              id={doc.id}
              className="scroll-mt-24 rounded-xl border bg-card px-4 py-4"
            >
              <p className="font-mono text-xs text-muted-foreground">
                {doc.id} · {KIND[doc.kind] ?? doc.kind}
              </p>
              <h2 className="mt-1 text-lg font-medium">{doc.title}</h2>
              <p className="mt-2 text-sm leading-6">{doc.summary}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{doc.body}</p>
              <p className="mt-3 text-xs text-muted-foreground">{doc.tags.join(" · ")}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
