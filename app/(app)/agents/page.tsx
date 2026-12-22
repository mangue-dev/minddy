"use client";

import { Suspense } from "react";
import { AgentsSkeleton } from "@/components/code-agent/agents-loading-skeleton";
import { AgentsPage } from "@/components/code-agent/agents-page";

export default function AgentsRoute() {
  // AgentsPage reads the conversation a link names through useSearchParams.
  return (
    <Suspense fallback={<AgentsSkeleton />}>
      <AgentsPage />
    </Suspense>
  );
}
