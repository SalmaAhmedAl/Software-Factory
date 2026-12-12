"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { waitingCount } from "@/lib/desk";
import { useHydrated, usePackets } from "@/lib/use-desk";
import { cn } from "cn";

const LINKS = [
  { href: "/", label: "Floor" },
  { href: "/standards", label: "Standards" },
  { href: "/board", label: "Board" },
  { href: "/register", label: "Register" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const waiting = waitingCount(usePackets());

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 lg:px-6">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-md bg-primary font-display text-lg text-primary-foreground">
            F
          </span>
          <span className="leading-tight">
            <span className="block font-display text-base tracking-tight">Fawry</span>
            <span className="block text-xs tracking-wide text-muted-foreground uppercase">
              Software Factory
            </span>
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1 text-sm" aria-label="Factory">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground",
                  active && "bg-muted text-foreground",
                )}
              >
                {link.label}
                {link.href === "/board" && hydrated && waiting > 0 ? (
                  <span className="ml-1.5 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                    {waiting}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <p className="ml-auto text-xs text-muted-foreground">Sample corpus</p>
      </div>
    </header>
  );
}
