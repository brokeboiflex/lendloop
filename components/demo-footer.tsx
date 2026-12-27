"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useLendLoop } from "@/lib/lendloop-context";
import type { DemoView } from "@/lib/lendloop-types";

export function DemoFooter() {
  const { isDemoMode, demoView, setDemoView } = useLendLoop();

  if (!isDemoMode) {
    return null;
  }

  return (
    <footer className="mt-8 border-t border-border/80 bg-background">
      <div className="mx-auto flex max-w-[1400px] items-center justify-center gap-3 px-5 py-4">
        <span className="text-xs font-medium text-muted-foreground">
          Preview:
        </span>
        <ToggleGroup
          value={[demoView]}
          onValueChange={(vals) => {
            const next = vals[vals.length - 1] as DemoView | undefined;
            if (next) setDemoView(next);
          }}
          variant="outline"
          size="sm"
        >
          <ToggleGroupItem value="public">Public</ToggleGroupItem>
          <ToggleGroupItem value="user">User</ToggleGroupItem>
          <ToggleGroupItem value="admin">Admin</ToggleGroupItem>
        </ToggleGroup>
      </div>
    </footer>
  );
}
