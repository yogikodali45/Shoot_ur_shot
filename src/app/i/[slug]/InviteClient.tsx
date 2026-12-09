"use client";

import { InvitePlayer } from "@/components/invite/InvitePlayer";
import type { InviteConfig } from "@/lib/invite-config";

export function InviteClient({ config }: { config: InviteConfig }) {
  // answers get recorded in Phase 3
  return (
    <main style={{ height: "100dvh", display: "flex" }}>
      <InvitePlayer config={config} mode="real" className="flex-1" />
    </main>
  );
}
