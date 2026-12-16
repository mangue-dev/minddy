"use client";

// "My issues" — the viewer's issues across every project (MIN-29), with the
// cycle beside them (MIN-1154). The route keeps its /all address.
import { GlobalBoard } from "@/components/global-board";

export default function AllIssuesPage() {
  return <GlobalBoard />;
}
