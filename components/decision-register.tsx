"use client";

import { Button } from "@/components/ui/button";
import { STANDING_DECISIONS } from "@/lib/corpus";
import { clearDecisions } from "@/lib/desk";
import { useHydrated, usePackets } from "@/lib/use-desk";

export function DecisionRegister() {
  const packets = usePackets();
  const ready = useHydrated();

  const accepted = packets.filter((packet) => packet.outcome === "accepted" && packet.adrId);
  const gaps = packets.filter((packet) => packet.outcome === "abstained");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6 lg:px-6">
      <header>
        <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
          Decision register
        </p>
        <h1 className="mt-2 font-display text-4xl tracking-tight">What is already decided</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Two ADRs ship with the sample corpus. Decisions you accept stay in this browser, on this
          device, until you clear them.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">On the books</h2>
        {STANDING_DECISIONS.map((decision) => (
          <article key={decision.id} className="rounded-xl border bg-card px-4 py-4">
            <p className="font-mono text-xs text-muted-foreground">{decision.id} · standing</p>
            <h3 className="mt-1 text-lg font-medium">{decision.title}</h3>
            <p className="mt-2 text-sm leading-6">{decision.summary}</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{decision.body}</p>
            <a href={`/standards#${decision.id}`} className="mt-2 inline-block text-sm underline-offset-2 hover:underline">
              Open in the corpus
            </a>
          </article>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium">Accepted in this browser</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!ready || accepted.length + gaps.length === 0}
            onClick={() => {
              if (
                window.confirm(
                  "Remove decisions stored in this browser? The sample corpus stays. Packets still waiting on the board stay.",
                )
              ) {
                clearDecisions();
              }
            }}
          >
            Clear local decisions
          </Button>
        </div>
        {!ready ? (
          <p className="text-sm text-muted-foreground">Reading this browser…</p>
        ) : accepted.length === 0 ? (
          <p className="rounded-xl border border-dashed px-4 py-6 text-sm leading-6 text-muted-foreground">
            None yet. Accept a recommendation on the board and it lands here with a number from ADR-030
            upward.
          </p>
        ) : (
          accepted.map((packet) => (
            <article key={packet.runId} className="rounded-xl border bg-card px-4 py-4">
              <p className="font-mono text-xs text-muted-foreground">
                {packet.adrId} · accepted in this browser
              </p>
              <h3 className="mt-1 text-lg font-medium">{packet.title}</h3>
              <p className="mt-2 text-sm leading-6">{packet.summary}</p>
              {packet.note ? <p className="mt-2 text-sm text-muted-foreground">{packet.note}</p> : null}
            </article>
          ))
        )}
      </section>

      {gaps.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Confirmed gaps</h2>
          <p className="text-sm text-muted-foreground">
            The board agreed the corpus does not cover these. They are not standards.
          </p>
          {gaps.map((packet) => (
            <article key={packet.runId} className="rounded-xl border px-4 py-4">
              <h3 className="text-base font-medium">{packet.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{packet.summary}</p>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
