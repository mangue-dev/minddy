"use client";

import { useAiRoleAvailable } from "@/lib/use-ai-availability";
import type { JSONContent } from "@tiptap/core";
import { useRichDocument } from "@/lib/use-rich-document";

import { MobileSheetScrollArea } from "@/components/ui/mobile-sheet";

import { createUuid } from "@/lib/create-uuid";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { SplitButton } from "@/components/ui/split-button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AutoTextarea } from "@/components/auto-textarea";
import { CreationRelationPills, CreationRelationsCompact } from "@/components/creation-relations";
// Deferred editor: keeps tiptap (~1.5 MB) out of the objectives route —
// see components/editor/document-editor-lazy.tsx. The dialog mounts with the page, which warms
// the chunk from idle time (hook below).
import {
  DocumentEditorFallback,
  LazyDocumentEditor,
  useIdleDocumentEditorPreload,
} from "@/components/editor/document-editor-lazy";
import { useDescriptionMentions } from "@/lib/use-mention-sources";
import { useResourceMentions } from "@/lib/use-resource-mentions";
import { AssigneeCompact, SmartFillCompact } from "@/components/issue-compact-fields";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { HugeiconsIcon } from "@hugeicons/react";
import { Heading01Icon, PaintBoardIcon } from "@hugeicons/core-free-icons";
import { DATE_ICON } from "@/components/feature-icons";
import { CATEGORY_COLORS, CATEGORY_COLOR_NAMES } from "@/lib/category-colors";
import { resolveSmartFill, resolveSmartFillObjectiveName, resolveSmartFillObjectives } from "@/lib/smart-fill";
import { objectiveSmartAssignEligible } from "@/lib/smart-assign-config";
import { currentTimeZone } from "@/lib/time-zone-cookie";
import { ObjectiveStatusIndicator } from "@/components/issue-indicators";
import { DateTimePicker } from "@/components/date-time-picker";
import { SearchSelect, type PickerOption } from "@/components/search-select";
import { CreationProjectSelect } from "@/components/creation-project-select";
import { useMembersQuery } from "@/lib/use-members-query";
import { useAuth } from "@/lib/auth-context";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";
import { CreationCarousel, CreationDictation } from "@/components/creation-form-layout";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { useDescriptionArea } from "@/components/use-description-area";
import {
  AddResourceButton,
  ComposerResourcePills,
  DropOverlay,
  pasteFileHandler,
  useFileDrop,
} from "@/components/resources";
import { SendShortcutTooltip } from "@/components/send-shortcut";
import { AgentBeamOverlay } from "@/components/agent-beam";
import { landedResources, useAttachmentUploads } from "@/lib/use-attachment-uploads";
import { useObjectiveDictation } from "@/lib/use-objective-dictation";
import { useAnalytics } from "@/lib/use-analytics";
import { useDrafts } from "@/lib/use-drafts";
import { useHeldDraft } from "@/lib/use-held-draft";
import { useResetAfterClose } from "@/lib/use-dialog-close-content";
import { keepOverlayOpenForPopper } from "@/lib/overlay-dismiss";
import { useSubmitShortcut } from "@/lib/keyboard/use-submit-shortcut";
import { useTitleBodyLink } from "@/lib/use-title-body-link";
import {
  OBJECTIVE_STATUSES,
  OBJECTIVE_STATUS_MAP,
  type ObjectiveStatus,
} from "@/lib/objective-constants";
import { ColorSelect } from "@/components/color-select";
import type {
  CreateObjectiveInput,
  Member,
  Objective,
  ObjectiveDraftPatch,
  ObjectiveUpdateInput,
  PendingRelationInput,
  Project,
} from "@/lib/types";
import {
  OBJECTIVE_KEY_FOR_FIELD,
  useObjectiveFieldShortcuts,
  type ObjectiveShortcutField,
} from "@/components/objective-field-shortcuts";

/** Controlled open state + key badge, driven by the field shortcuts. */
type PickerControl = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shortcutHint: string;
};

// Bare (borderless) compact-field trigger — matches issue-compact-fields.tsx so
// the objective dialog's options row reads like the create-issue dialog's.
const BARE =
  "flex items-center gap-1.5 rounded-md p-1.5 text-sm text-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted max-sm:p-2";

/** Icon + label status picker for the compact options row. */
function ObjectiveStatusCompact({
  value,
  onChange,
  ...control
}: {
  value: ObjectiveStatus;
  onChange: (v: ObjectiveStatus) => void;
} & PickerControl) {
  const t = useTranslations("Objectives");
  const tStatus = useTranslations("ObjectiveStatus");
  const meta = OBJECTIVE_STATUS_MAP[value];
  const options: PickerOption[] = OBJECTIVE_STATUSES.map((s) => {
    return {
      value: s.value,
      label: tStatus(s.value),
      icon: <ObjectiveStatusIndicator status={s.value} className="size-4" />,
    };
  });
  return (
    <SearchSelect
      value={value}
      onChange={(v) => onChange(v as ObjectiveStatus)}
      options={options}
      tooltip={t("statusFieldLabel")}
      {...control}
      trigger={
        <button type="button" aria-label={t("statusFieldLabel")} className={BARE}>
          <ObjectiveStatusIndicator status={meta.value} className="size-[18px]" />
          <span>{tStatus(meta.value)}</span>
        </button>
      }
    />
  );
}

/** Color picker — a single dot trigger opening the searchable palette. */
function ColorCompact({
  value,
  onChange,
  ...control
}: {
  value: string | null;
  onChange: (v: string | null) => void;
} & PickerControl) {
  const t = useTranslations("Objectives");
  return (
    <ColorSelect
      value={value}
      onChange={onChange}
      noneLabel={t("noColor")}
      tooltip={t("colorFieldLabel")}
      {...control}
      trigger={
        <button type="button" aria-label={t("colorFieldLabel")} className={BARE}>
          <span
            className={cn(
              "flex size-[18px] shrink-0 items-center justify-center rounded-full",
              value === null && "border border-dashed border-muted-foreground/60"
            )}
            style={value ? { backgroundColor: value } : undefined}
          />
          <span className="text-muted-foreground">{t("colorFieldLabel")}</span>
        </button>
      }
    />
  );
}

const EMPTY = {
  name: "",
  description: "",
  status: "planned" as ObjectiveStatus,
  lead_user_id: null as string | null,
  target_date: null as string | null,
  color: null as string | null,
};

export function ObjectiveDialog({
  open,
  onOpenChange,
  members,
  objective,
  onCreate,
  onUpdate,
  projects = [],
  projectId,
  projectKey,
  initialName,
  onCreateInProject,
  initialDraftId = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: Member[];
  /** When set, the dialog edits this objective; otherwise it creates one. */
  objective?: Objective | null;
  /** Pre-filled name when opening, in creation: quick addition from an objective picker
 * passes the text already typed in the search. */
  initialName?: string;
  /** A saved draft of `projectId` to restore when the dialog opens — the
      drafts tray's "open" (MIN-753). */
  initialDraftId?: string | null;
  onCreate: (input: CreateObjectiveInput) => Promise<unknown>;
  onUpdate: (id: string, updates: ObjectiveUpdateInput) => Promise<unknown>;
  /** The user's projects — the "Create in" select lists those the viewer can
      write. Without `onCreateInProject`, only `projectId` is offered. */
  projects?: Project[];
  /** The project `onCreate` targets, selected when the dialog opens. */
  projectId?: string;
  /** Identifier prefix when this dialog is mounted without a project menu. */
  projectKey?: string;
  /** Create in another project chosen in the "Create in" select. */
  onCreateInProject?: (
    targetProjectId: string,
    input: CreateObjectiveInput
  ) => Promise<unknown>;
}) {
  const t = useTranslations("Objectives");
  const mobile = useMobileLayout() === true;
  const descriptionArea = useDescriptionArea();
  const tField = useTranslations("Field");
  const titleId = useId();
  // Title and description read as one text on the keyboard (MIN-756).
  const titleBody = useTitleBodyLink();
  const tCommon = useTranslations("Common");
  const tDrafts = useTranslations("Drafts");
  const tIssue = useTranslations("IssueUI");
  const { track } = useAnalytics();
  const { user } = useAuth();
  // Closing keeps the form; reopening resumes it (MIN-776). Declared before
  // the opening effects below, which leave a resumed form as it was.
  const resuming = useHeldDraft({
    open,
    context: [projectId, objective?.id, initialDraftId, initialName].join("\n"),
    // A form whose reset waits for the close animation is already empty.
    hasContent: () => composerEnabled && !resetPending.current && draftHasContent(),
    save: () => saveDraft(),
    clear: () => resetForm(),
    onLost: () => toast.error(tDrafts("autoSaveFailed")),
  });
  /**
   * "Create in" (MIN-741): the project the objective lands in, `projectId`
   * when the dialog opens. Drafts, uploads, mentions, dictation, relations and
   * the lead picker follow the selection.
   */
  const [selectedProjectId, setSelectedProjectId] = useState(projectId);
  useEffect(() => {
    if (open && !resuming.current) setSelectedProjectId(projectId);
  }, [open, projectId]);
  const activeProjectId = selectedProjectId ?? projectId;
  const inHomeProject = activeProjectId === projectId;
  const foreignProjectId = open && !inHomeProject ? activeProjectId ?? null : null;
  const foreignMembers = useMembersQuery(foreignProjectId, foreignProjectId !== null).members;
  const scopedMembers = inHomeProject ? members : foreignMembers;
  // Mounts with the objectives page: warm the editor chunk once painted.
  useIdleDocumentEditorPreload();
  const [form, setForm] = useState(EMPTY);
  const [relations, setRelations] = useState<PendingRelationInput[]>([]);
  const [submitting, setSubmitting] = useState(false);
  // Id of the draft loaded or saved in the form (MIN-41), so saving again
  // updates it in place and a successful create removes exactly that draft.
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  // Live emptiness of the description editor — `form.description` alone would
  // miss text typed but not yet committed (commit happens on blur).
  const editorNonEmptyRef = useRef(false);
  // Remount the markdown editor to swap its content (it only reads `value` on
  // mount and commits on blur) when the dialog opens on a new/other objective.
  const [editorKey, setEditorKey] = useState(0);
  /** The editor document of `form.description`, as last committed (MIN-728);
      cleared whenever the description is replaced from outside the editor. */
  const descriptionDocument = useRef<JSONContent | null>(null);
  // The document of a recovered draft, opened as stored so its pills keep
  // their colors; null for a new description.
  const [draftDocument, setDraftDocument] = useState<JSONContent | null>(null);
  // Images of the description still being sent (MIN-728).
  const [imagesUploading, setImagesUploading] = useState(false);
  // Editing an existing objective opens its stored document, so a save does
  // not drop what Markdown cannot carry.
  const { document: storedDocument, remember: rememberDocument } = useRichDocument(
    "objective",
    objective?.id,
    { enabled: open && !!objective }
  );
  // A take being transcribed (the audio is gone, the text is not
  // income): with the Numo suite, this is the window where closing loses dictation.
  const [transcribing, setTranscribing] = useState(false);
  // ⌘/Ctrl + Enter validates the objective, wherever you are in the form — y
  // understood from the description, which the name field does not cover.
  const submitShortcut = useSubmitShortcut();

  // Field shortcuts (MIN-757): the issue keys S/A/D/R plus C for the color open
  // the matching picker, never while typing in the name or description.
  const contentRef = useRef<HTMLDivElement>(null);
  const [openPicker, setOpenPicker] = useState<ObjectiveShortcutField | null>(null);
  const pickerControl = (field: ObjectiveShortcutField): PickerControl => ({
    open: openPicker === field,
    onOpenChange: (o) => setOpenPicker(o ? field : null),
    shortcutHint: OBJECTIVE_KEY_FOR_FIELD[field],
  });

  // Drafts, resources and voice dictation share the same two conditions: each
  // is project-scoped (the draft store, the storage prefix, the dictation route)
  // and each only makes sense while composing — editing an objective happens in
  // the side panel, whose own attach button and mic write straight to it.
  const composerEnabled = !objective && !!activeProjectId;

  /**
   * SMART FILL (MIN-919), as in the issue dialog: on by the account's
   * preference, switched per objective, reset each time the dialog opens.
   * While on, the color and target date leave the row (Smart Fill fills
   * them) unless a picker is open or holds a value set by hand; the name may
   * stay empty when the account lets Smart Fill write it from the
   * description.
   */
  // Without AI (MIN-851) the toggle does not exist and Smart Fill stays off.
  const aiAvailable = useAiRoleAvailable("llm");
  const smartFillAvailable = aiAvailable && composerEnabled && resolveSmartFill(user?.user_metadata);
  const smartFillDefault = smartFillAvailable && resolveSmartFillObjectives(user?.user_metadata);
  const smartFillTouchedRef = useRef(false);
  const [smartFillChoice, setSmartFill] = useState(smartFillDefault);
  const smartFill = smartFillAvailable && smartFillChoice;
  useEffect(() => {
    if (!open || smartFillTouchedRef.current) return;
    setSmartFill(smartFillDefault);
  }, [open, smartFillDefault]);
  const [nameRequested, setNameRequested] = useState(false);
  const writesName = smartFill && resolveSmartFillObjectiveName(user?.user_metadata);
  useObjectiveFieldShortcuts({
    enabled: open,
    // Relations are only picked while composing (see `composerEnabled`).
    fields: composerEnabled
      ? ["status", "lead", "targetDate", "color", "relation"]
      : ["status", "lead", "targetDate", "color"],
    onField: setOpenPicker,
    scope: contentRef,
  });
  const drafts = useDrafts("objective", activeProjectId ?? null, open && composerEnabled);
  const uploads = useAttachmentUploads(() => `projects/${activeProjectId ?? ""}`);
  const drop = useFileDrop(uploads.addFiles);
  // The description can cite the resources added in this dialog (MIN-742).
  const mentions = useResourceMentions(
    useDescriptionMentions(activeProjectId ?? null, scopedMembers),
    landedResources(uploads.pending),
  );

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  // Another project is only offered when the caller can create there.
  const selectableProjects = projects.filter((p) =>
    p.id === projectId ||
    (!!onCreateInProject && capabilitiesForProject(p, user?.id).canWrite)
  );

  // The lead and relations belong to one project: a new target starts without.
  const changeProject = (next: string) => {
    if (next === activeProjectId) return;
    setSelectedProjectId(next);
    setForm((f) => ({ ...f, lead_user_id: null }));
    setRelations([]);
    // The recovered draft belongs to the previous project's list.
    setActiveDraftId(null);
  };

  // A resumed form takes the caret at the end of its description, where the
  // writing stopped, instead of the start of the name.
  const [focusDescription, setFocusDescription] = useState(false);
  useEffect(() => {
    if (!open) return;
    if (resuming.current) {
      // The editor remounts on the description as last written.
      setDraftDocument(descriptionDocument.current);
      setFocusDescription(true);
      setEditorKey((k) => k + 1);
      return;
    }
    setFocusDescription(false);
    descriptionDocument.current = null;
    setDraftDocument(null);
    setForm(
      objective
        ? {
            name: objective.name,
            description: objective.description ?? "",
            status: objective.status,
            lead_user_id: objective.lead_user_id,
            target_date: objective.target_date,
            color: objective.color,
          }
        : { ...EMPTY, name: initialName ?? "" }
    );
    editorNonEmptyRef.current = false;
    setRelations([]);
    setActiveDraftId(null);
    setEditorKey((k) => k + 1);
  }, [open, objective, initialName, projectId]);

  const resetForm = () => {
    setFocusDescription(false);
    setOpenPicker(null);
    descriptionDocument.current = null;
    setDraftDocument(null);
    setSelectedProjectId(projectId);
    setForm(EMPTY);
    smartFillTouchedRef.current = false;
    setSmartFill(smartFillDefault);
    setNameRequested(false);
    setRelations([]);
    editorNonEmptyRef.current = false;
    setActiveDraftId(null);
    uploads.clear();
    resetDictation();
  };

  // The form keeps its content while the dialog fades out, then resets.
  const { scheduleReset, resetPending, resets } = useResetAfterClose(open, resetForm);
  const closeAndReset = () => {
    scheduleReset();
    onOpenChange(false);
  };

  // Typed text or a finished upload is worth keeping — the pickers, relations
  // included, are two clicks to redo. Only in create mode; editing lives in
  // the side panel now.
  const draftHasContent = () =>
    form.name.trim() !== "" ||
    form.description.trim() !== "" ||
    editorNonEmptyRef.current ||
    uploads.inputs.length > 0;

  // Snapshot the form as a local draft (MIN-41), reusing the active id.
  const saveDraft = async () => {
    if (!activeProjectId) return;
    const id = activeDraftId ?? createUuid();
    setActiveDraftId(id);
    await drafts.save({
      id,
      projectId: activeProjectId,
      updatedAt: Date.now(),
      name: form.name,
      description: form.description,
      status: form.status,
      lead_user_id: form.lead_user_id,
      target_date: form.target_date,
      color: form.color,
      resources: uploads.inputs,
      relations,
      description_doc: form.description.trim() ? descriptionDocument.current : null,
    });
  };

  // The split menu's "Save as draft" (MIN-776): stash the form and close.
  const saveDraftAndClose = async () => {
    if (!draftHasContent()) return;
    try {
      await saveDraft();
      toast.success(tDrafts("saved"));
      closeAndReset();
    } catch {
      toast.error(tDrafts("saveFailed"));
    }
  };

  const handleOpenChange = (next: boolean) => {
    // An in-flight dictation works ON this form: the transcript, then the
    // Numo patch, will land there. Closing now would throw them away — we
    // refuse, saying so (an Escape without effect would pass for a failure).
    if (!next && (transcribing || numoBusy)) {
      toast.info(t("dictationInFlight"), { id: "dictation-in-flight" });
      return;
    }
    // A create form with content stays as it is, for the next opening or the
    // automatic draft (see useHeldDraft); anything else starts over.
    if (!next && composerEnabled && draftHasContent()) {
      setOpenPicker(null);
      onOpenChange(false);
    } else if (!next) closeAndReset();
    else onOpenChange(next);
  };

  // Load a saved draft back into the form and track its id.
  const recoverDraft = (id: string) => {
    const draft = drafts.find(id);
    if (!draft) return;
    descriptionDocument.current = draft.description_doc ?? null;
    setDraftDocument(draft.description_doc ?? null);
    setForm({
      name: draft.name,
      description: draft.description,
      status: draft.status,
      lead_user_id: draft.lead_user_id,
      target_date: draft.target_date,
      color: draft.color,
    });
    editorNonEmptyRef.current = draft.description.trim() !== "";
    setEditorKey((k) => k + 1); // remount the editor with the draft's content
    uploads.restore(draft.resources ?? []);
    setRelations(draft.relations ?? []);
    setActiveDraftId(draft.id);
  };

  // The drafts tray opens the form on a saved draft (MIN-753): restored once
  // per opening, as soon as the store has been read.
  const restoredDraftRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open) { restoredDraftRef.current = null; return; }
    // A resumed form is newer than the stored copy of its draft.
    if (resuming.current) return;
    if (!initialDraftId || restoredDraftRef.current === initialDraftId || !drafts.find(initialDraftId)) return;
    restoredDraftRef.current = initialDraftId;
    recoverDraft(initialDraftId);
  }, [open, initialDraftId, drafts.find]);

  const showsName = !writesName || nameRequested || form.name !== "";
  // A phone raises its keyboard for a new objective only: editing one opens
  // on what it already says.
  const focusesOnOpen = !mobile || !objective;
  const hasDescription = form.description.trim() !== "" || editorNonEmptyRef.current;
  const canSubmitText = form.name.trim() !== "" || (writesName && hasDescription);
  const showsSmartFillField = (field: "targetDate" | "color") =>
    !smartFill ||
    openPicker === field ||
    (field === "color" ? form.color !== null : form.target_date !== null);

  const tPages = useTranslations("Pages");
  const submit = async () => {
    const name = form.name.trim();
    if (submitting) return;
    if (!name && !(writesName && form.description.trim())) return;
    // An image still uploading has no address yet (MIN-728).
    if (imagesUploading) {
      toast.info(tPages("waitForUploads"));
      return;
    }
    setSubmitting(true);
    const payload = {
      name,
      description: form.description.trim() || null,
      ...(form.description.trim() && descriptionDocument.current
        ? { description_doc: descriptionDocument.current }
        : {}),
      status: form.status,
      lead_user_id: form.lead_user_id,
      target_date: form.target_date,
      color: form.color,
    };
    // Sent only from the creation form: an edit is never filled.
    const smartFillInput = smartFillAvailable
      ? { smart_fill: smartFill, ...(smartFill ? { time_zone: currentTimeZone() } : {}) }
      : {};
    try {
      if (objective) {
        await onUpdate(objective.id, payload);
        if (payload.description_doc) rememberDocument(payload.description_doc);
        toast.success(t("updatedToast"));
      } else if (!inHomeProject && activeProjectId && onCreateInProject) {
        // Another project: the lead and relations were picked among its own
        // members and issues. Files uploaded before the project changed carry
        // the previous prefix, so the server COPIES them into the target.
        await onCreateInProject(activeProjectId, {
          ...payload,
          ...smartFillInput,
          relations,
          copy_resources: uploads.inputs,
        });
        toast.success(smartFill && smartFillAvailable
          ? t("smartFillPendingToast")
          : t("createdInProjectToast", { project: activeProject?.name ?? "" }));
      } else {
        await onCreate({ ...payload, ...smartFillInput, resources: uploads.inputs, relations });
        // The objective appears once filled: the toast says it is coming.
        toast.success(smartFill && smartFillAvailable ? t("smartFillPendingToast") : t("createdToast"));
      }
      // The draft became a real objective — drop it from the local store.
      if (activeDraftId) drafts.remove(activeDraftId);
      closeAndReset();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submit();
  };

  // A dictated patch lands in the form like a manual edit would — the objective
  // is only written when the user submits.
  const applyPatch = (patch: ObjectiveDraftPatch) => {
    setForm((f) => ({
      ...f,
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description }
        : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.lead_user_id !== undefined
        ? { lead_user_id: patch.lead_user_id }
        : {}),
      ...(patch.target_date !== undefined
        ? { target_date: patch.target_date }
        : {}),
      ...(patch.color !== undefined ? { color: patch.color } : {}),
    }));
    if (patch.description !== undefined) {
      setFocusDescription(false);
      descriptionDocument.current = null;
      setDraftDocument(null);
      setEditorKey((k) => k + 1); // remount the editor with the new content
      editorNonEmptyRef.current = patch.description.trim() !== "";
    }
  };

  // Throwaway dictation session — history feeds Numo's follow-up commands and
  // dies with the dialog (nothing persisted).
  const { busy: numoBusy, onTranscript, reset: resetDictation } =
    useObjectiveDictation({
      projectId: activeProjectId ?? "",
      mode: "create",
      getDraft: () => form,
      applyPatch,
    });

  const showProjectSelect = composerEnabled && !!activeProject;
  const projectSelect = (placement: "dialog" | "sheet") => activeProject && (
    <CreationProjectSelect
      projects={selectableProjects}
      value={activeProject.id}
      onChange={changeProject}
      placement={placement}
      disabled={submitting || numoBusy}
    />
  );

  const submitLabel = objective ? tCommon("save") : t("createObjective");
  const submitDisabled = submitting || numoBusy || !canSubmitText || uploads.uploading;
  // A draft keeps finished uploads only, so it waits for those in flight.
  const saveDraftDisabled = submitting || numoBusy || uploads.uploading || !draftHasContent();

  const tColors = useTranslations("Categories.colors");
  const smartFillActions: ContextMenuAction[] = [
    // The name Smart Fill would write (MIN-813).
    ...(writesName && !showsName
      ? [{
          id: "smart-fill-name",
          label: tField("title"),
          icon: <HugeiconsIcon icon={Heading01Icon} className="size-4 text-muted-foreground" />,
          transfersFocus: true,
          onSelect: () => {
            setNameRequested(true);
            requestAnimationFrame(() => titleBody.titleRef.current?.focus());
          },
        }]
      : []),
    {
      id: "smart-fill-target-date",
      label: t("targetDatePlaceholder"),
      icon: <HugeiconsIcon icon={DATE_ICON} className="size-4 text-muted-foreground" />,
      // The calendar opens once the menu has closed.
      transfersFocus: true,
      onSelect: () => setOpenPicker("targetDate"),
    },
    {
      id: "smart-fill-color",
      label: t("colorFieldLabel"),
      icon: <HugeiconsIcon icon={PaintBoardIcon} className="size-4 text-muted-foreground" />,
      children: CATEGORY_COLORS.map((hex) => {
        const name = tColors(CATEGORY_COLOR_NAMES[hex]);
        return {
          id: `smart-fill-color-${hex}`,
          label: name.charAt(0).toLocaleUpperCase() + name.slice(1),
          icon: <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: hex }} />,
          checked: form.color === hex,
          onSelect: () => setForm((f) => ({ ...f, color: hex })),
        };
      }),
    },
  ];

  // The project lets Smart Fill pick an empty lead (MIN-919).
  const leadSmartAssign = objectiveSmartAssignEligible(activeProject?.smart_assign_enabled, form.status);

  // The property buttons, as on a desktop: in the form there, on a phone a
  // carousel above the create button, Smart Fill first (as for an issue).
  const smartFillButton = (
    <>
                {smartFillAvailable && (
                  <SmartFillCompact
                    fullWidth={false}
                    shortcut
                    value={smartFill}
                    onChange={(value) => {
                      smartFillTouchedRef.current = true;
                      setSmartFill(value);
                    }}
                    hints={{
                      on: resolveSmartFillObjectiveName(user?.user_metadata)
                        ? t("smartFillOnNameHint")
                        : t("smartFillOnHint"),
                      // The lead belongs to the project, not to this button (MIN-1251).
                      off: leadSmartAssign && !form.lead_user_id
                        ? `${t("smartFillOffHint")} ${t("smartFillLeadHint")}`
                        : t("smartFillOffHint"),
                    }}
                    // Sets one property by hand without turning Smart Fill
                    // off: the value wins and its field returns (MIN-809).
                    actions={smartFillActions}
                  />
                )}
    </>
  );
  const propertyButtons = (
    <>
                  <ObjectiveStatusCompact
                    value={form.status}
                    onChange={(status) => setForm((f) => ({ ...f, status }))}
                    {...pickerControl("status")}
                  />
                  <AssigneeCompact
                    showValue={false}
                    value={form.lead_user_id}
                    onChange={(lead_user_id) => setForm((f) => ({ ...f, lead_user_id }))}
                    members={scopedMembers}
                    noneLabel={t("noLead")}
                    smartAssign={leadSmartAssign}
                    {...pickerControl("lead")}
                  />
                {/* Relations sit between the lead and the target date: the
                    picker, then the chosen ones as pills. */}
                {composerEnabled && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CreationRelationsCompact
                        projectId={activeProjectId!}
                        projectKey={activeProject?.key ?? projectKey ?? ""}
                        active={open}
                        value={relations}
                        onChange={setRelations}
                        disabled={submitting}
                        {...pickerControl("relation")}
                      />
                      <CreationRelationPills
                        projectId={activeProjectId!}
                        projectKey={activeProject?.key ?? projectKey ?? ""}
                        active={open}
                        value={relations}
                        onChange={setRelations}
                        disabled={submitting}
                        className="contents"
                      />
                    </div>
                )}
                {showsSmartFillField("targetDate") && (
                  <DateTimePicker
                    variant="ghost"
                    value={form.target_date}
                    onChange={(target_date) => setForm((f) => ({ ...f, target_date }))}
                    placeholder={t("targetDatePlaceholder")}
                    ariaLabel={t("targetDatePlaceholder")}
                    tooltip={t("targetDatePlaceholder")}
                    {...pickerControl("targetDate")}
                  />
                )}
                {showsSmartFillField("color") && (
                  <ColorCompact
                    value={form.color}
                    onChange={(color) => setForm((f) => ({ ...f, color }))}
                    {...pickerControl("color")}
                  />
                )}
    </>
  );

  const dictationControl = <CreationDictation mobile={mobile} busy={numoBusy} busyLabel={t("numoWorking")}
    context="objective_form" onTranscription={(text) => { track("objective_dictation_used", { surface: "create_dialog" }); onTranscript(text); }}
    disabled={submitting} shortcutKey="mod+shift+d" onProcessingChange={setTranscribing} />;

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          ref={contentRef}
          onKeyDownCapture={submitShortcut.onKeyDownCapture}
          aria-describedby={undefined}
          // In creation, the extra top padding clears the "Create in" pill and
          // the close button.
          // The text column starts where the "Create in" pill's label does
          // (its 16 px inset + its 10 px padding), on both sides; the content
          // starts 16 px below the pill (44 + 16 = 60). Without the pill, the
          // name keeps clear of the close button on its right.
          className={cn("creation-sheet px-[1.625rem] pt-4 pb-4 max-sm:p-5 sm:max-w-2xl", showProjectSelect ? "pt-15 max-sm:pt-15" : "pr-14")}
          onInteractOutside={keepOverlayOpenForPopper}
        >
          {/* Screen reader title: when editing, the name of the objective says
 better what it is than a generic title. */}
          {/* "Create in" (MIN-741): level with the close button on desktop;
              on phones it joins the sheet title instead of adding a row. */}
          {mobile && showProjectSelect ? (
            // The project alone heads the sheet, as for an issue.
            <div data-mobile-sheet-header className="flex shrink-0 items-center gap-2">
              <DialogTitle className="sr-only">{t("newObjective")}</DialogTitle>
              {projectSelect("sheet")}
            </div>
          ) : (
            <DialogTitle className={mobile ? "shrink-0 pr-10" : "sr-only"}>
              {objective ? objective.name : t("newObjective")}
            </DialogTitle>
          )}
          {!mobile && showProjectSelect && projectSelect("dialog")}

          <form
            ref={submitShortcut.ref}
            onSubmit={handleSubmit}
            className="creation-form relative flex flex-col rounded-lg"
            {...(composerEnabled
              ? { onPaste: pasteFileHandler(uploads.addFiles), ...drop.handlers }
              : {})}
          >
            {composerEnabled && <DropOverlay show={drop.dragging} />}
            <MobileSheetScrollArea className="creation-form-body">
              {/* Resources are context — they sit ABOVE the text being written. */}
              {composerEnabled && (
                <ComposerResourcePills
                  uploads={uploads}
                  className="mb-3"
                />
              )}
              {showsName && (<>
              <label htmlFor={titleId} className="creation-field-label">{tField("title")}</label>
              <AutoTextarea
                // Remounted by a reset that lands as the dialog reopens, so
                // its autoFocus follows the fresh form.
                key={resets}
                id={titleId}
                enterKeyHint={mobile ? "next" : undefined}
                autoFocus={focusesOnOpen && !focusDescription && !writesName}
                required={!writesName}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                // Smart Fill writes an empty name: the field leaves again
                // when it loses focus while empty (MIN-813).
                onBlur={(e) => {
                  if (writesName && e.currentTarget.value.trim() === "") {
                    setForm((f) => ({ ...f, name: "" }));
                    setNameRequested(false);
                  }
                }}
                ref={titleBody.titleRef}
                onKeyDown={(e) => {
                  titleBody.onTitleKeyDown(e, { submit: () => void submit(), mobile });
                }}
                placeholder={t("namePlaceholder")}
                className="creation-title w-full title-field bg-transparent text-lg leading-snug font-semibold outline-none placeholder:text-muted-foreground/50"
              />
              </>)}
              <div className="creation-field-label">{tField("description")}</div>
              {/* The title's gap: the description is this wrapper's first child,
                  where its own margin does not apply. */}
              <div ref={titleBody.bodyRef} onClick={descriptionArea.onClick} className={cn("creation-description-area", showsName && "app-desktop:mt-3")}>
              {objective && storedDocument === undefined ? (
                <DocumentEditorFallback
                  value={form.description}
                  className="creation-description mt-2 min-h-16 first:mt-0"
                />
              ) : (
              <LazyDocumentEditor
                apiRef={descriptionArea.bind}
                key={editorKey}
                mentions={mentions}
                onLeaveTop={titleBody.leaveBody}
                // "requested" on a phone: the editor holds back a plain `true`.
                autoFocus={(focusDescription || (focusesOnOpen && writesName && !showsName)) && (mobile ? "requested" : true)}
                value={form.description}
                uploadScope={activeProjectId ? `projects/${activeProjectId}` : null}
                onUploadingChange={setImagesUploading}
                document={objective ? storedDocument : draftDocument}
                onCommit={(description, content) => {
                  descriptionDocument.current = content;
                  setForm((f) => ({ ...f, description }));
                }}
                // An image's address arrives when its upload ends, often
                // after the field lost focus: follow every change too.
                onChange={(description, content) => {
                  descriptionDocument.current = content;
                  setForm((f) => ({ ...f, description }));
                }}
                onEmptyChange={(empty) => {
                  editorNonEmptyRef.current = !empty;
                }}
                placeholder={t("createDescriptionPlaceholder")}
                className="creation-description mt-2 min-h-16 first:mt-0"
              />
              )}
              </div>

              {!mobile && (
                <div className="creation-properties mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 app-desktop:-ml-1.5">
                  {propertyButtons}
                  {smartFillButton}
                </div>
              )}

            </MobileSheetScrollArea>
            {/* Submission stays visible while the mobile form body scrolls. */}
            {mobile ? (
              <div className="creation-form-footer flex flex-col gap-2">
                <CreationCarousel>
                  {smartFillButton}
                  {propertyButtons}
                </CreationCarousel>
                {/* Resources, the action, dictation: on a phone creating only
                    creates (no draft). */}
                <div className="creation-submit flex items-center gap-2">
                  {composerEnabled && (
                    <AddResourceButton
                      onFiles={uploads.addFiles}
                      onLink={uploads.addLink}
                      onPage={uploads.addPage}
                      projectId={activeProjectId}
                      disabled={submitting}
                      variant="outline"
                    />
                  )}
                  <Button type="submit" disabled={submitDisabled} className="min-w-0 flex-1">
                    {submitting && <Spinner />}
                    <span className="truncate">{submitLabel}</span>
                  </Button>
                  {composerEnabled && dictationControl}
                </div>
              </div>
            ) : (
            <div className="creation-form-footer mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
              {composerEnabled && dictationControl}
              {composerEnabled && (
                <AddResourceButton
                  onFiles={uploads.addFiles}
                  onLink={uploads.addLink}
                  onPage={uploads.addPage}
                  projectId={activeProjectId}
                  disabled={submitting}
                />
              )}
              {/* No Cancel button: the dialog's own close X already does
                  that job. */}
              <div className="creation-submit ml-auto flex items-center justify-end gap-2 app-mobile:w-full app-desktop:-mr-2.5">
                <SendShortcutTooltip scope="form" label={submitLabel}>
                  {composerEnabled ? (
                    /* The tooltip clings to the action: its props pass
                       through `SplitButton` to the left button. */
                    <SplitButton
                      type="submit"
                      disabled={submitDisabled}
                      menuDisabled={submitDisabled && saveDraftDisabled}
                      className="app-mobile:w-full"
                      actionClassName="app-mobile:flex-1"
                      menuLabel={tIssue("moreCreateOptions")}
                      menu={
                        <DropdownMenuItem
                          disabled={saveDraftDisabled}
                          onSelect={() => void saveDraftAndClose()}
                        >
                          {tDrafts("saveAsDraft")}
                        </DropdownMenuItem>
                      }
                    >
                      {submitting && <Spinner />}
                      {submitLabel}
                    </SplitButton>
                  ) : (
                    <Button
                      type="submit"
                      className="rounded-full px-4 app-mobile:w-full"
                      disabled={submitDisabled}
                    >
                      {submitting && <Spinner />}
                      {submitLabel}
                    </Button>
                  )}
                </SendShortcutTooltip>
              </div>
            </div>
            )}
          </form>

          {/* Numo resumes dictation: the border highlights the edge of the modal
 while he works — same signal as the Numo “thinking”
 icon which replaces the microphone higher up. */}
          <AgentBeamOverlay active={numoBusy} />
        </DialogContent>
      </Dialog>

    </>
  );
}
