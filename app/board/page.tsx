import type { Metadata } from "next";
import { BoardDesk } from "@/components/board-desk";

export const metadata: Metadata = {
  title: "Board",
  description: "Architecture Board queue for packets filed from the factory floor.",
};

export default function Page() {
  return <BoardDesk />;
}
