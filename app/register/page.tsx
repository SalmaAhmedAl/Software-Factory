import type { Metadata } from "next";
import { DecisionRegister } from "@/components/decision-register";

export const metadata: Metadata = {
  title: "Register",
  description: "Standing decisions and the ones accepted in this browser.",
};

export default function Page() {
  return <DecisionRegister />;
}
