"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import type { IconSvgElement } from "@hugeicons/react";
import { PULL_REQUEST_ICON, SMART_ASSIGN_ICON, SMART_FILL_ICON } from "@/components/feature-icons";
import { AtIcon, Upload06Icon, TaskDone01Icon } from "@hugeicons/core-free-icons";
import type { FeatureTutorialId } from "@/lib/feature-tutorials";
import type { MessageKey } from "@/lib/i18n-keys";

/**
 * What each tutorial shows (MIN-1034): its icon, its two strings of the
 * `Tutorials` catalog namespace and its animated figure. Where it opens and
 * what its button does belong to the `<FeatureTutorial>` wrapper at the
 * feature's control.
 *
 * Figures load when a tutorial first opens, so they cost nothing to the
 * accounts that have seen them all.
 */
export interface FeatureTutorialEntry {
  icon: IconSvgElement;
  title: MessageKey<"Tutorials">;
  body: MessageKey<"Tutorials">;
  Figure: ComponentType;
}

export const FEATURE_TUTORIALS: Record<FeatureTutorialId, FeatureTutorialEntry> = {
  "smart-fill": {
    icon: SMART_FILL_ICON,
    title: "smartFillTitle",
    body: "smartFillBody",
    Figure: dynamic(() => import("./figures/smart-fill-figure").then((m) => m.SmartFillFigure), { ssr: false }),
  },
  "smart-assign": {
    icon: SMART_ASSIGN_ICON,
    title: "smartAssignTitle",
    body: "smartAssignBody",
    Figure: dynamic(() => import("./figures/smart-assign-figure").then((m) => m.SmartAssignFigure), { ssr: false }),
  },
  "git-link": {
    icon: PULL_REQUEST_ICON,
    title: "gitLinkTitle",
    body: "gitLinkBody",
    Figure: dynamic(() => import("./figures/git-figure").then((m) => m.GitFigure), { ssr: false }),
  },
  "issue-plan": {
    icon: TaskDone01Icon,
    title: "issuePlanTitle",
    body: "issuePlanBody",
    Figure: dynamic(() => import("./figures/plan-figure").then((m) => m.PlanFigure), { ssr: false }),
  },
  share: {
    icon: Upload06Icon,
    title: "shareTitle",
    body: "shareBody",
    Figure: dynamic(() => import("./figures/share-figure").then((m) => m.ShareFigure), { ssr: false }),
  },
  mentions: {
    icon: AtIcon,
    title: "mentionsTitle",
    body: "mentionsBody",
    Figure: dynamic(() => import("./figures/mentions-figure").then((m) => m.MentionsFigure), { ssr: false }),
  },
};
