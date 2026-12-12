import type { ReactNode } from "react";
import type { GenNode } from "@/lib/types";
import { cn } from "cn";

const TONE: Record<
  Extract<GenNode, { type: "callout" }>["tone"],
  { label: string; className: string }
> = {
  proceed: {
    label: "Proceed",
    className: "border-emerald-800/30 bg-emerald-800/5 dark:border-emerald-300/30 dark:bg-emerald-300/10",
  },
  exception: {
    label: "Exception",
    className: "border-amber-800/40 bg-amber-500/10 dark:border-amber-200/30",
  },
  refuse: {
    label: "Do not do this",
    className: "border-red-800/40 bg-red-800/5 dark:border-red-300/30 dark:bg-red-300/10",
  },
  abstain: {
    label: "No decision",
    className: "border-stone-500/50 bg-stone-500/10",
  },
};

const FIT: Record<string, string> = {
  fit: "text-emerald-800 dark:text-emerald-200",
  exception: "text-amber-900 dark:text-amber-200",
  reject: "text-red-800 dark:text-red-200",
};

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h3 className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
      {children}
    </h3>
  );
}

export function GenuiView({ nodes }: { nodes: GenNode[] }) {
  return (
    <div className="flex flex-col gap-4" data-testid="factory-canvas">
      {nodes.map((node, index) => (
        <NodeView key={`${node.type}-${index}`} node={node} />
      ))}
    </div>
  );
}

function NodeView({ node }: { node: GenNode }) {
  if (node.type === "callout") {
    const tone = TONE[node.tone];
    return (
      <article className={cn("rounded-xl border border-l-4 px-4 py-4", tone.className)}>
        <p className="text-[11px] font-medium tracking-[0.16em] uppercase">{tone.label}</p>
        <h2 className="mt-2 font-display text-3xl leading-tight tracking-tight">{node.title}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6">{node.body}</p>
      </article>
    );
  }

  if (node.type === "spec") {
    return (
      <section className="rounded-xl border bg-card px-4 py-4">
        <SectionLabel>Spec</SectionLabel>
        <h3 className="mt-2 text-base font-medium">{node.title}</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{node.context}</p>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Change</dt>
            <dd>{node.changeType}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Stop</dt>
            <dd>{node.stop}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">Done when</p>
        <ul className="mt-1 list-disc space-y-1 pl-4 text-sm">
          {node.acceptance.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    );
  }

  if (node.type === "evidence") {
    const intro =
      node.mode === "cite"
        ? "Cited for this run. A passage the factory did not retrieve cannot appear here."
        : node.mode === "near-miss"
          ? "Below the retrieval bar. Not sufficient to decide."
          : "Retrieved, and still not the standard this decision needs.";
    return (
      <section className="rounded-xl border bg-card px-4 py-4">
        <SectionLabel>Evidence</SectionLabel>
        <p className="mt-2 text-sm text-muted-foreground">{intro}</p>
        {node.items.length === 0 ? (
          <p className="mt-3 text-sm">No passage overlapped this request.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {node.items.map((item) => (
              <li key={item.id} className="border-t pt-3 first:border-t-0 first:pt-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <a
                    href={`/standards#${item.id}`}
                    className="font-mono text-xs underline-offset-2 hover:underline"
                  >
                    {item.id}
                  </a>
                  <span className="text-sm font-medium">{item.title}</span>
                  <span className="text-xs text-muted-foreground">overlap {item.score}</span>
                </div>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.excerpt}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  if (node.type === "stackFit") {
    return (
      <section className="rounded-xl border bg-card px-4 py-4">
        <SectionLabel>Choices</SectionLabel>
        <ul className="mt-3 divide-y">
          {node.rows.map((row) => (
            <li key={row.choice} className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
              <p className={cn("text-xs font-medium tracking-wide uppercase", FIT[row.verdict])}>
                {row.verdict}
              </p>
              <div>
                <p className="text-sm font-medium">{row.choice}</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{row.why}</p>
                <a
                  href={`/standards#${row.standard}`}
                  className="mt-1 inline-block font-mono text-xs underline-offset-2 hover:underline"
                >
                  {row.standard}
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (node.type === "risks") {
    return (
      <section className="rounded-xl border bg-card px-4 py-4">
        <SectionLabel>Risks and controls</SectionLabel>
        <ul className="mt-3 divide-y">
          {node.rows.map((row) => (
            <li key={row.risk} className="grid gap-1 py-3 sm:grid-cols-[5.5rem_1fr] sm:gap-4">
              <p className="text-xs font-medium tracking-wide uppercase">{row.severity}</p>
              <div>
                <p className="text-sm font-medium">{row.risk}</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{row.control}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (node.type === "adr") {
    return (
      <section className="rounded-xl border bg-card px-4 py-4">
        <SectionLabel>Draft ADR · {node.status}</SectionLabel>
        <h3 className="mt-2 text-base font-medium">{node.title}</h3>
        <p className="mt-2 text-sm leading-6">{node.decision}</p>
        <ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
          {node.consequences.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-3 font-mono text-xs text-muted-foreground">
          {node.id} · {node.evidenceIds.join(" · ") || "no citations"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          A number is assigned when the board accepts this. The factory cannot accept it.
        </p>
      </section>
    );
  }

  if (node.type === "steps") {
    return (
      <section className="rounded-xl border bg-card px-4 py-4">
        <SectionLabel>{node.title}</SectionLabel>
        <ol className="mt-3 flex flex-col gap-3">
          {node.items.map((item, index) => (
            <li key={item.name} className="grid grid-cols-[2rem_1fr] gap-2">
              <span className="font-mono text-xs text-muted-foreground">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <p className="text-sm font-medium">{item.name}</p>
                <p className="text-sm leading-6 text-muted-foreground">{item.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  if (node.type === "gate") {
    return (
      <section
        className={cn(
          "rounded-xl border px-4 py-4",
          node.required ? "border-primary/50 bg-primary/10" : "bg-card",
        )}
      >
        <SectionLabel>{node.forum}</SectionLabel>
        <p className="mt-2 text-sm font-medium">
          {node.required ? "A human has to see this before anyone builds it." : "No board slot."}
        </p>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{node.reason}</p>
      </section>
    );
  }

  if (node.type === "findings") {
    const headline =
      node.verdict === "pass"
        ? "Rules met"
        : node.verdict === "revise"
          ? "Still needs a correction"
          : "Blocked";
    return (
      <section className="rounded-xl border bg-card px-4 py-4" data-testid="factory-verdict">
        <SectionLabel>Governance check</SectionLabel>
        <p className="mt-2 text-sm font-medium">{headline}</p>
        <ul className="mt-3 flex flex-col gap-2">
          {node.items.map((item) => (
            <li key={`${item.rule}-${item.message}`} className="text-sm leading-6">
              <span className="font-mono text-xs text-muted-foreground">{item.rule}</span>{" "}
              <span className="text-xs tracking-wide uppercase text-muted-foreground">{item.level}</span>
              <span className="mt-0.5 block">{item.message}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return null;
}
