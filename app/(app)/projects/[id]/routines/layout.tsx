import type { Metadata } from "next";
import { appPageMetadata } from "@/lib/app-metadata";
import { projectName } from "@/lib/server/project-meta";

// “Routines · Acme · minddy”, like the project's other screens.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return appPageMetadata("routines", await projectName(id));
}

export default function ProjectRoutinesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
