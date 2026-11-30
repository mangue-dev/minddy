import type { Metadata } from "next";
import { appPageMetadata } from "@/lib/app-metadata";

// The view is a client component and cannot export its own metadata. Title
// and description come from the `Meta` namespace; `app/(app)/layout.tsx`
// sets the segment's `noindex`.
export function generateMetadata(): Promise<Metadata> {
  return appPageMetadata("library");
}

export default function LibraryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
