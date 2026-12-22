import type { Metadata } from "next";
import { appPageMetadata } from "@/lib/app-metadata";

// The page is a client component: its title and description live here.
export function generateMetadata(): Promise<Metadata> {
  return appPageMetadata("agents");
}

export default function AgentsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
