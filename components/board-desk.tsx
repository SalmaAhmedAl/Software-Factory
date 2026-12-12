"use client";

import { useState } from "react";
import { GenuiView } from "@/components/genui-view";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { decidePacket } from "@/lib/desk";
import { useHydrated, usePackets } from "@/lib/use-desk";
import type { BoardPacket } from "@/lib/types";

function when(iso: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function BoardDesk() {
  const packets = usePackets();
  const ready = useHydrated();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const waiting = packets.filter((packet) => !packet.outcome || packet.outcome === "changes");
  const decided = packets.filter((packet) => packet.outcome && packet.outcome !== "changes");

  function act(packet: BoardPacket, outcome: NonNullable<BoardPacket["outcome"]>) {
    decidePacket(packet.runId, outcome, notes[packet.runId] ?? "");
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 lg:px-6">
      <header>
        <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
          Architecture Board
        </p>
        <h1 className="mt-2 font-display text-4xl tracking-tight">The queue a human still owns</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Packets filed from the floor wait here. Accepting one records it in this browser. It does not
          deploy anything, and it does not update the sample corpus.
        </p>
      </header>

      {!ready ? (
        <p className="text-sm text-muted-foreground">Reading this browser&apos;s queue…</p>
      ) : waiting.length === 0 ? (
        <p className="rounded-xl border bg-card px-4 py-6 text-sm leading-6">
          Nothing is waiting. Run a change on the floor and file it when the gate says the board should
          see it.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {waiting.map((packet) => (
            <PacketCard
              key={packet.runId}
              packet={packet}
              note={notes[packet.runId] ?? ""}
              onNote={(value) => setNotes((current) => ({ ...current, [packet.runId]: value }))}
              onAct={(outcome) => act(packet, outcome)}
            />
          ))}
        </div>
      )}

      {decided.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Already decided in this browser</h2>
          <ul className="flex flex-col gap-2">
            {decided.map((packet) => (
              <li key={packet.runId} className="rounded-lg border px-3 py-2 text-sm">
                <span className="font-medium">{packet.title}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · {packet.outcome}
                  {packet.adrId ? ` · ${packet.adrId}` : ""} · {packet.decidedAt ? when(packet.decidedAt) : ""}
                </span>
                {packet.note ? <p className="mt-1 text-muted-foreground">{packet.note}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function PacketCard({
  packet,
  note,
  onNote,
  onAct,
}: {
  packet: BoardPacket;
  note: string;
  onNote: (value: string) => void;
  onAct: (outcome: NonNullable<BoardPacket["outcome"]>) => void;
}) {
  const abstain = packet.tone === "abstain";
  return (
    <article className="rounded-xl border bg-card px-4 py-4">
      <p className="text-xs text-muted-foreground">
        {packet.intentLabel} · filed {when(packet.filedAt)}
        {packet.outcome === "changes" ? " · changes requested" : ""}
      </p>
      <h2 className="mt-1 text-lg font-medium">{packet.title}</h2>
      <p className="mt-2 text-sm leading-6">{packet.summary}</p>
      <p className="mt-2 text-xs text-muted-foreground">Request: {packet.task}</p>
      <div className="mt-4 flex flex-col gap-2">
        <label className="text-xs text-muted-foreground" htmlFor={`note-${packet.runId}`}>
          Note for the record
        </label>
        <Textarea
          id={`note-${packet.runId}`}
          value={note}
          onChange={(event) => onNote(event.target.value)}
          placeholder={abstain ? "Optional. What the board wants commissioned." : "Optional. What must change, or why this stands."}
          className="min-h-16 bg-background"
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {abstain ? (
          <Button type="button" onClick={() => onAct("abstained")}>
            Confirm there is no standard
          </Button>
        ) : (
          <Button type="button" onClick={() => onAct("accepted")}>
            Accept recommendation
          </Button>
        )}
        <Button type="button" variant="outline" onClick={() => onAct("changes")}>
          Request changes
        </Button>
        <Button type="button" variant="ghost" onClick={() => onAct("rejected")}>
          Reject
        </Button>
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer text-sm">Packet and pyramid</summary>
        <div className="mt-3 flex flex-col gap-3">
          <GenuiView nodes={packet.nodes} />
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-muted px-3 py-3 font-sans text-xs leading-5">
            {packet.prompt}
          </pre>
        </div>
      </details>
    </article>
  );
}
