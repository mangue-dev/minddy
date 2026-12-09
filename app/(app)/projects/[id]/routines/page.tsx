"use client";

import { Suspense } from "react";
import { RoutinesPage } from "@/components/routines/routines-page";
import { AgentsPlanGate } from "@/components/billing/agents-plan-gate";

export default function ProjectRoutinesRoute() {
  // RoutinesPage reads ?routine through the tab route, hence <Suspense>.
  return (
    <AgentsPlanGate>
      <Suspense fallback={null}>
        <RoutinesPage />
      </Suspense>
    </AgentsPlanGate>
  );
}
