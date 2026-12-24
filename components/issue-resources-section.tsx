"use client";

import { createContext, memo, useContext, type DragEvent, type ReactNode, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AddResourceButton,
  DropOverlay,
  ResourcePills,
  useFileDrop,
} from "@/components/resources";
import { PropertyRow } from "@/components/issue-property-fields";
import { useAttachmentUploads } from "@/lib/use-attachment-uploads";
import { useIssueResources } from "@/lib/use-issue-resources";
import { useAuth } from "@/lib/auth-context";

type Uploads = ReturnType<typeof useAttachmentUploads>;
const IssueUploadsContext = createContext<Uploads | null>(null);

/**
 * The issue panel as one drop target: a file dropped anywhere on it joins the
 * issue's resources, on every tab. A surface inside that takes files itself
 * (the description, a comment, the agent's composer) keeps its own drop, and
 * the panel's frame steps aside while the pointer is over it.
 *
 * It owns the upload queue, which the resources section reads through the
 * context: the panel's children keep their identity as uploads progress.
 */
export function IssueResourcesDropZone({ issueId, projectId, identifier, disabled, announce, children }: {
  issueId: string;
  projectId: string;
  identifier: string;
  /** The viewer adds no resource here: drops are left alone. */
  disabled: boolean;
  /** The resources are not on screen: a toast says the file arrived. */
  announce: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("Resources");
  const { add } = useIssueResources(disabled ? null : issueId);
  const uploads = useAttachmentUploads(() => `projects/${projectId}`, {
    onUploaded: (input, localId) => {
      add([input])
        .then(() => {
          if (announce) toast.success(t("addedTo", { id: identifier }));
        })
        .catch((e) => toast.error((e as Error).message))
        .finally(() => uploads.remove(localId));
    },
  });
  const drop = useFileDrop(uploads.addFiles);
  const [taken, setTaken] = useState(false);
  // A dialog or a menu opened from the panel bubbles here through React only.
  const inside = (event: DragEvent) => event.currentTarget.contains(event.target as Node);
  const handlers = disabled ? {} : {
    onDragEnter: (event: DragEvent) => {
      if (inside(event)) drop.handlers.onDragEnter(event);
    },
    onDragLeave: (event: DragEvent) => {
      if (inside(event)) drop.handlers.onDragLeave(event);
    },
    onDragOver: (event: DragEvent) => {
      if (!inside(event)) return;
      // Already accepted: a surface inside takes this file.
      setTaken(event.defaultPrevented);
      if (!event.defaultPrevented) drop.handlers.onDragOver(event);
    },
    // Capture: that surface may stop the drop before it bubbles here.
    onDropCapture: drop.reset,
    onDrop: (event: DragEvent) => {
      if (inside(event)) drop.handlers.onDrop(event);
    },
  };
  return (
    <IssueUploadsContext.Provider value={uploads}>
      {/* No box of its own, but it hands the panel's corners down to the overlay. */}
      <div className="contents rounded-[inherit]" {...handlers}>
        {children}
        <DropOverlay show={drop.dragging && !taken} label={t("dropOnIssue", { id: identifier })} className="z-20" />
      </div>
    </IssueUploadsContext.Provider>
  );
}

// Memoized (MIN-875): the detail panels re-render for each query they read.
/**
 * Issue-LEVEL resources in the side panel (description tab). Rendered as a row
 * of the key/value property table — label left, « + » right — with the
 * resources listed just under it, so they read as one more property of the
 * ticket rather than a section of their own.
 *
 * A resource registers as soon as it lands — the file in storage, the link once
 * resolved — with no submit step, and anyone can add more; removal is
 * uploader-only (RLS). Files are dropped on the whole panel, which holds the
 * queue (`IssueResourcesDropZone`).
 */
export const IssueResourcesSection = memo(function IssueResourcesSection({
  issueId,
  projectId,
  readOnly = false,
}: {
  issueId: string;
  projectId: string;
  /** Project readers: resources are listed, never added or removed. */
  readOnly?: boolean;
}) {
  const t = useTranslations("Resources");
  const { user } = useAuth();
  const { resources, remove, rename } = useIssueResources(issueId);
  const uploads = useContext(IssueUploadsContext);

  if (readOnly || !uploads) {
    if (resources.length === 0) return null;
    return (
      <div className="rounded-lg">
        <PropertyRow label={t("sectionTitle")}>{null}</PropertyRow>
        <ResourcePills resources={resources} className="pb-2" />
      </div>
    );
  }

  const empty = resources.length === 0 && uploads.pending.length === 0;
  return (
    <div className="rounded-lg">
      <PropertyRow label={t("sectionTitle")}>
        <AddResourceButton
          onFiles={uploads.addFiles}
          onLink={uploads.addLink}
          onPage={uploads.addPage}
          projectId={projectId}
          // Its icon centers on the relations link icon below (8px from the edge).
          className="-mr-2 app-mobile:-mr-1.5 app-mobile:pr-1.5"
        />
      </PropertyRow>
      {!empty && (
        <ResourcePills
          resources={resources}
          pending={uploads.pending}
          className="pb-2"
          onRemove={(a) => {
            if (a.id) remove(a.id).catch((e) => toast.error((e as Error).message));
          }}
          canRemove={(a) =>
            resources.some((x) => x.id === a.id && x.created_by === user?.id)
          }
          onRemovePending={uploads.remove}
          onRename={async (a, fileName) => {
            if (a.id) await rename(a.id, fileName);
          }}
        />
      )}
    </div>
  );
});
