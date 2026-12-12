"use client";

import { useSyncExternalStore } from "react";
import {
  getPacketSnapshot,
  getServerPacketSnapshot,
  subscribePackets,
} from "@/lib/desk";

function subscribeHydration() {
  return () => {};
}

function clientHydrated() {
  return true;
}

function serverHydrated() {
  return false;
}

export function usePackets() {
  return useSyncExternalStore(subscribePackets, getPacketSnapshot, getServerPacketSnapshot);
}

export function useHydrated() {
  return useSyncExternalStore(subscribeHydration, clientHydrated, serverHydrated);
}
