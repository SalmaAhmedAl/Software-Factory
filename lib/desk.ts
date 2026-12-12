import { nextAdrId } from "./packet";
import type { BoardOutcome, BoardPacket } from "./types";

const KEY = "fawry-factory-desk-v1";
const EMPTY: BoardPacket[] = [];
const listeners = new Set<() => void>();
let cachedRaw = "";
let cachedPackets: BoardPacket[] = EMPTY;

function parse(raw: string): BoardPacket[] {
  if (!raw) return EMPTY;
  try {
    const parsed = JSON.parse(raw) as { packets?: BoardPacket[] };
    if (!Array.isArray(parsed.packets)) return EMPTY;
    return parsed.packets.filter(
      (packet) => packet && typeof packet.runId === "string" && Array.isArray(packet.nodes),
    );
  } catch {
    return EMPTY;
  }
}

function emit() {
  for (const listener of listeners) listener();
}

export function subscribePackets(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getPacketSnapshot(): BoardPacket[] {
  const raw = window.localStorage.getItem(KEY) ?? "";
  if (raw === cachedRaw) return cachedPackets;
  cachedRaw = raw;
  cachedPackets = parse(raw);
  return cachedPackets;
}

export function getServerPacketSnapshot(): BoardPacket[] {
  return EMPTY;
}

export function loadPackets(): BoardPacket[] {
  if (typeof window === "undefined") return EMPTY;
  return getPacketSnapshot();
}

export function savePackets(packets: BoardPacket[]) {
  const raw = JSON.stringify({ packets });
  cachedRaw = raw;
  cachedPackets = packets;
  window.localStorage.setItem(KEY, raw);
  emit();
}

export function filePacket(packet: BoardPacket): BoardPacket[] {
  const packets = loadPackets().filter((item) => item.runId !== packet.runId);
  const next = [packet, ...packets];
  savePackets(next);
  return next;
}

export function decidePacket(
  runId: string,
  outcome: BoardOutcome,
  note: string,
): BoardPacket[] {
  const packets = loadPackets();
  const next = packets.map((packet) => {
    if (packet.runId !== runId) return packet;
    const decided: BoardPacket = {
      ...packet,
      outcome,
      note: note.trim(),
      decidedAt: new Date().toISOString(),
    };
    if (outcome === "accepted") {
      decided.adrId = packet.adrId ?? nextAdrId(packets);
    }
    return decided;
  });
  savePackets(next);
  return next;
}

export function clearDecisions(): BoardPacket[] {
  const next = loadPackets().filter((packet) => !packet.outcome || packet.outcome === "changes");
  savePackets(next);
  return next;
}

export function waitingCount(packets: BoardPacket[]): number {
  return packets.filter((packet) => !packet.outcome || packet.outcome === "changes").length;
}
