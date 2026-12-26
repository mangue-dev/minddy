import type { Locale } from "@/i18n/config";

/** An interface fragment of `components/changelog-figures.tsx`. */
export type ChangelogFigureName =
  | "invite" | "guest-comment" | "model-tiers" | "agent-conversation"
  | "commits" | "mention-menu" | "library"
  | "numo-home" | "phone" | "open-in-agent" | "database"
  | "smart-fill" | "pr-comments" | "mention-card"
  | "live-page" | "search" | "routine"
  | "review" | "usage" | "objective"
  | "tabs" | "connections" | "relations"
  | "code-agent" | "computers" | "self-host"
  | "side-chat" | "sub-agents";

/** The groups of a release's other changes, in display order. */
export type ChangelogCategory =
  | "collaboration" | "code" | "issues" | "pages" | "numo" | "apps" | "account" | "self-hosting";

export type ChangelogIllustration =
  /** `name` is a `ChangelogFigureName`; releases published up to 0.50.0 name retired drawings. */
  | { kind: "code"; name: string }
  | { kind: "icon"; name: string }
  | { kind: "image"; url: string; width: number; height: number };

export interface ChangeCopy {
  title: string;
  summary: string;
}
export interface FeatureCopy extends ChangeCopy {
  details: string[];
}
export interface ChangelogFeature {
  id: string;
  illustration: ChangelogIllustration;
  copy: Record<Locale, FeatureCopy>;
}
export interface ChangelogChange {
  id: string;
  /** Null for a published release that has no revision: its features had no category. */
  category: ChangelogCategory | null;
  copy: Record<Locale, ChangeCopy>;
}
export interface ChangelogDraft {
  version: string;
  /** Only on releases published up to 0.50.0, which have no `changes`. */
  layout?: "compact" | "bento";
  copy: Record<Locale, ChangeCopy>;
  /** The illustrated highlights. Up to 0.50.0: every announced feature. */
  features: ChangelogFeature[];
  changes?: ChangelogChange[];
  evidence: { commits: string[]; issues: string[] };
}
export interface ChangelogRelease extends ChangelogDraft {
  publishedAt: string;
  sha: string;
  deploymentId: number;
}
/** `content/changelog/revisions/<version>.json`: a rewritten announcement of a published release. */
export interface ChangelogRevision {
  version: string;
  sha: string;
  revisedAt: string;
  copy: Record<Locale, ChangeCopy>;
  features: ChangelogFeature[];
  changes: ChangelogChange[];
}
export type ChangelogIndexEntry = Pick<ChangelogRelease,
  "version" | "layout" | "copy" | "publishedAt" | "sha" | "deploymentId"> & {
    featureIds: string[];
    /** Set when the entry shows a revision, never stored in the catalog. */
    revisedAt?: string;
  };
/** A release as readers get it: its revision, or its record brought to the current shape. */
export interface ChangelogAnnouncement {
  version: string;
  publishedAt: string;
  copy: Record<Locale, ChangeCopy>;
  features: ChangelogFeature[];
  changes: ChangelogChange[];
}
export interface ChangelogFeatureSummary extends FeatureCopy {
  id: string;
  illustration: ChangelogIllustration;
}
export interface ChangelogChangeSummary extends ChangeCopy {
  id: string;
  category: ChangelogCategory | null;
}
export interface ChangelogReleaseSummary extends ChangeCopy {
  version: string;
  publishedAt: string;
  features: ChangelogFeatureSummary[];
  changes: ChangelogChangeSummary[];
}
export interface ChangelogPageContent {
  releases: ChangelogReleaseSummary[];
  next: string | null;
}
/** Where a feature ID is announced: enough to follow its anchor. */
export interface ChangelogFeatureLocation {
  id: string;
  version: string;
  title: string;
}
