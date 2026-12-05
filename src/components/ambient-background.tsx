"use client";

import { FlickeringGrid } from "@/components/ui/flickering-grid";

/**
 * Page background: Magic UI FlickeringGrid over a single soft radial wash.
 * Fixed, so the pager can translate its container without dragging the sky
 * along; the wash only exists to give the dots something to sit in.
 */
export function AmbientBackground() {
  return (
    <div aria-hidden className="ambient">
      <div className="ambient-wash" />
      <FlickeringGrid
        className="absolute inset-0 z-0 [mask-image:radial-gradient(78%_72%_at_50%_42%,#000_20%,transparent_88%)]"
        squareSize={2}
        gridGap={9}
        maxOpacity={0.26}
        flickerChance={0.5}
        color="rgb(150, 137, 255)"
      />
      <div className="ambient-vignette" />
    </div>
  );
}
