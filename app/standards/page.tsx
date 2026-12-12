import type { Metadata } from "next";
import { StandardsLibrary } from "@/components/standards-library";

export const metadata: Metadata = {
  title: "Standards",
  description: "The sample corpus the factory is allowed to cite.",
};

export default function Page() {
  return <StandardsLibrary />;
}
