"use client";

import { useEffect } from "react";
import { driveAmbientAnimations } from "@/lib/ambient-motion";

/** Keeps the page's shimmers on the shared slow clock (`lib/ambient-motion.ts`). Renders nothing. */
export function AmbientMotion() {
  useEffect(() => driveAmbientAnimations(), []);
  return null;
}
