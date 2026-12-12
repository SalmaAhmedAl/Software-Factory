import type { BoardPacket, FactoryRun, GenNode } from "./types";

export function packetFromRun(run: FactoryRun): BoardPacket {
  const callout = run.nodes.find((node): node is Extract<GenNode, { type: "callout" }> => node.type === "callout");
  const adr = run.nodes.find((node): node is Extract<GenNode, { type: "adr" }> => node.type === "adr");
  return {
    runId: run.id,
    filedAt: new Date().toISOString(),
    task: run.task,
    title: adr?.title ?? callout?.title ?? "Factory packet",
    intentLabel: run.intentLabel,
    tone: callout?.tone ?? "proceed",
    verdict: run.verdict,
    summary: callout?.body ?? "",
    prompt: run.prompt,
    nodes: run.nodes,
  };
}

export function shouldFile(run: FactoryRun): boolean {
  return run.nodes.some(
    (node) => (node.type === "gate" && node.required) || node.type === "adr",
  );
}

export function nextAdrId(packets: BoardPacket[]): string {
  const taken = new Set(
    packets.flatMap((packet) => {
      const match = packet.adrId?.match(/^ADR-(\d+)$/);
      return match ? [Number(match[1])] : [];
    }),
  );
  let candidate = 30;
  while (taken.has(candidate)) candidate += 1;
  return `ADR-${String(candidate).padStart(3, "0")}`;
}
