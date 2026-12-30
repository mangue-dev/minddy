"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { loadProjectSharePanel } from "@/lib/lazy-app-surfaces";
import { lazySurface } from "@/lib/lazy-surface";
import { closeProjectSharePanel, useProjectSharePanelRequest } from "@/lib/project-share-panel";

const ProjectSharePanel = lazySurface(loadProjectSharePanel, (m) => m.ProjectSharePanel);

/**
 * The share panel's place in the shell: it mounts the panel, whose code is
 * loaded apart, on the first request and keeps it for the closing animation.
 */
export function ProjectSharePanelHost() {
  const request = useProjectSharePanelRequest();
  const [mounted, setMounted] = useState(false);
  if (request && !mounted) setMounted(true);
  // The panel belongs to the screen it was opened from: leaving that screen
  // (Back, a link, a shortcut) closes it instead of carrying it along, even
  // while its code is still on its way.
  const pathname = usePathname();
  useEffect(() => closeProjectSharePanel, [pathname]);

  return mounted ? <ProjectSharePanel /> : null;
}
