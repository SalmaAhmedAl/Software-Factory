import type { Metadata } from "next";
import { FactoryFloor } from "@/components/factory-floor";

export const metadata: Metadata = {
  title: "Floor",
  description:
    "Turn a change request into a spec, retrieved standards, and a generative UI packet the Architecture Board can accept.",
};

export default function Page() {
  return <FactoryFloor />;
}
