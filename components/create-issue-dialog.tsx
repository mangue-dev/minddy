"use client";

import { useAiRoleAvailable } from "@/lib/use-ai-availability";
import type { JSONContent } from "@tiptap/core";

import { MobileSheetScrollArea } from "@/components/ui/mobile-sheet";

import { createUuid } from "@/lib/create-uuid";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useOptionalProjects } from "@/lib/projects-context";
import { FeatureTutorial } from "@/components/tutorials/feature-tutorial";
import { useTranslations } from "next-intl";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { SplitButton } from "@/components/ui/split-button";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AutoTextarea } from "@/components/auto-textarea";
import { CreationRelationPills, CreationRelationsCompact, creationRelationKinds } from "@/components/creation-relations";
import type { RelationMenuKind } from "@/lib/issue-hierarchy";
// Deferred editor: keeps tiptap (~1.5 MB) out of every board route's graph —
// see components/editor/document-editor-lazy.tsx. The chunk is warmed from idle time by the
// hook below, so the first open waits on nothing.
import {
  LazyDocumentEditor,
  useIdleDocumentEditorPreload,
} from "@/components/editor/document-editor-lazy";
import { useDescriptionMentions } from "@/lib/use-mention-sources";
import { useResourceMentions } from "@/lib/use-resource-mentions";
import { useArrowField } from "@/lib/use-arrow-field";
import { useTitleBodyLink } from "@/lib/use-title-body-link";
import { CreationCarousel, CreationDictation } from "@/components/creation-form-layout";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { useDescriptionArea } from "@/components/use-description-area";
import { announceIssueSubmitted } from "@/lib/issue-submitted-event";
import { cn } from "@/lib/utils";
import {
  AddResourceButton,
  ComposerResourcePills,
  DropOverlay,
  pasteFileHandler,
  useFileDrop,
} from "@/components/resources";
import { landedResources, useAttachmentUploads } from "@/lib/use-attachment-uploads";
import { SendShortcutTooltip } from "@/components/send-shortcut";
import { AgentBeamOverlay } from "@/components/agent-beam";
import { CreationProjectSelect } from "@/components/creation-project-select";
import { useMembersQuery } from "@/lib/use-members-query";
import { useCategoriesQuery } from "@/lib/use-categories-query";
import { useObjectivesQuery } from "@/lib/use-objectives-query";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";
import { nextIssueIdentifier } from "@/lib/issue-constants";
import {
  AssigneeCompact,
  CategoriesCompact,
  DueDateCompact,
  EffortCompact,
  ObjectiveCompact,
  SmartFillCompact,
  PriorityCompact,
  StatusCompact,
} from "@/components/issue-compact-fields";
import {
  KEY_FOR_FIELD,
  RELATION_SHORTCUT_HINT,
  RELATION_SHORTCUT_KEY,
  SHORTCUT_KEYS,
  type ShortcutField,
} from "@/components/issue-field-shortcuts";
import { keepOverlayOpenForPopper } from "@/lib/overlay-dismiss";
import { useAuth } from "@/lib/auth-context";
import { useDrafts } from "@/lib/use-drafts";
import { useHeldDraft } from "@/lib/use-held-draft";
import { useResetAfterClose } from "@/lib/use-dialog-close-content";
import { useIssueDictation } from "@/lib/use-issue-dictation";
import { useAnalytics } from "@/lib/use-analytics";
import { useTrackView } from "@/lib/use-track-view";
import { lengthBucket } from "@/lib/analytics-sanitize";
import type { AnalyticsPropsFor } from "@/lib/analytics-events";
import { eventKey } from "@/lib/keyboard/event-key";
import { useSubmitShortcut } from "@/lib/keyboard/use-submit-shortcut";
import type {
  IssueStatus,
  IssuePriority,
  IssueEffort,
} from "@/lib/issue-constants";
import {
  resolveSmartFill,
  resolveSmartFillRelations,
  resolveSmartFillScope,
  resolveSmartFillTitle,
} from "@/lib/smart-fill";
import { smartFillFieldVisible, type SmartFillField } from "@/lib/smart-fill-fields";
import { smartAssignFillsEmptyAssignee } from "@/lib/smart-assign-config";
import type { RecurrenceCadence } from "@/lib/recurrence";
import type {
  Category,
  CreateIssueInput,
  IssueDraftPatch,
  Member,
  Objective,
  PendingRelationInput,
  Project,
} from "@/lib/types";

const DEFAULTS = {
  status: "backlog" as IssueStatus,
  priority: "none" as IssuePriority,
  effort: null as IssueEffort | null,
  assignee_id: null as string | null,
  objective_id: null as string | null,
  parent_id: null as string | null,
  due_date: null as string | null,
  recurrence: null as RecurrenceCadence | null,
  recurrence_interval: 1,
};

export function CreateIssueDialog({
  open,
  onOpenChange,
  projectId,
  projects,
  members,
  categories,
  objectives,
  onCreate,
  initialStatus,
  initialObjectiveId,
  initialAssigneeId,
  initialSubIssueOf = null,
  initialTitle,
  initialDescription,
  initialCategoryIds,
  autoDictate = false,
  analyticsSource = "dialog",
  initialDraftId = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  /** All the user's projects — the "Create in" select lists those the
      viewer can write. */
  projects: Project[];
  /** Members, categories and objectives of `projectId`; another selected
      project loads its own. */
  members: Member[];
  categories: Category[];
  objectives: Objective[];
  /** Creates in `projectId` or in the project chosen in the "Create in" select. */
  onCreate: (targetProjectId: string, input: CreateIssueInput) => Promise<unknown>;
  /** Preset the status column the issue lands in (e.g. from a column's "+"). */
  initialStatus?: IssueStatus;
  /** Preset the objective (when creating from an objective-filtered board). */
  initialObjectiveId?: string | null;
  /** Preset the assignee (when creating from an assignee-filtered board, so
      the new issue doesn't instantly vanish from it). */
  initialAssigneeId?: string | null;
  /** Preset a visible "sub-issue of" relation (a parent's "Create a
      sub-issue", or a family-scoped board, so the new issue lands IN the
      family instead of next to it), which the form shows and can remove. */
  initialSubIssueOf?: { id: string; label: string } | null;
  /**
   * Starting content — the form opens already written. It's the promotion
   * of a return in ticket: everything that the return can say (its title, its
   * text, its categories) is posed, and the human completes the rest rather than
   * to copy what he has in front of him.
   *
   * Unlike the three presets above, it is only applied ONCE
   * by opening: reapplied to each rendering, it would overwrite the keystroke
   * cours.
   */
  initialTitle?: string;
  initialDescription?: string;
  initialCategoryIds?: string[];
  /**
   * Opens the micro form already open: the global shortcut ⌘⇧D does not open
   * not a dialogue that would then have to be dictated, it opens a take
   * of speech. Simply transmitted to the dictation button — it is HE who
   * triggers, when mounted (see `autoStart`).
   */
  autoDictate?: boolean;
  /** Surface where creation comes from — analytics only (MIN-78). */
  analyticsSource?: AnalyticsPropsFor<"issue_created">["source"];
  /** A saved draft of `projectId` to restore when the dialog opens — the
      drafts tray's "open" (MIN-753). */
  initialDraftId?: string | null;
}) {
  const t = useTranslations("IssueUI");
  const mobile = useMobileLayout() === true;
  const descriptionArea = useDescriptionArea();
  const tField = useTranslations("Field");
  const tTutorials = useTranslations("Tutorials");
  const tSettings = useTranslations("Settings");
  const tDrafts = useTranslations("Drafts");
  const { user } = useAuth();
  const { track } = useAnalytics();
  // Closing keeps the form; reopening resumes it (MIN-776). Declared before
  // the opening effects below, which leave a resumed form as it was.
  const resuming = useHeldDraft({
    open,
    context: [projectId, initialDraftId, initialTitle, initialDescription].join("\n"),
    // A form whose reset waits for the close animation is already empty.
    hasContent: () => !resetPending.current && draftHasContent(),
    save: () => saveDraft(),
    clear: () => reset(),
    onLost: () => toast.error(tDrafts("autoSaveFailed")),
  });
  /**
   * "Create in" (MIN-741): the project the issue lands in, `projectId` when the
   * dialog opens. Everything project-scoped follows the selection — pickers,
   * drafts, mentions, relation search, dictation and the upload prefix.
   */
  const [selectedProjectId, setSelectedProjectId] = useState(projectId);
  // The project a resumed form was left in; presets reapply once it changes.
  const resumedProjectRef = useRef<string | null>(null);
  // A resumed form takes the caret at the end of its description, where the
  // writing stopped, instead of the start of the title.
  const [focusDescription, setFocusDescription] = useState(false);
  useEffect(() => {
    if (!open) return;
    if (resuming.current) {
      resumedProjectRef.current = selectedProjectId;
      // The editor remounts on the description as last written.
      setDraftDocument(descriptionDocument.current);
      setFocusDescription(true);
      setEditorKey((k) => k + 1);
      return;
    }
    resumedProjectRef.current = null;
    setFocusDescription(false);
    setSelectedProjectId(projectId);
  }, [open, projectId]);
  const activeProjectId = selectedProjectId;
  const inHomeProject = activeProjectId === projectId;
  // The opening project's data comes from the caller; another one loads here.
  const foreignProjectId = open && !inHomeProject ? activeProjectId : null;
  const foreignMembers = useMembersQuery(foreignProjectId, foreignProjectId !== null).members;
  const foreignCategories = useCategoriesQuery(foreignProjectId).categories;
  const foreignObjectives = useObjectivesQuery(foreignProjectId).objectives;
  const scopedMembers = inHomeProject ? members : foreignMembers;
  const scopedCategories = inHomeProject ? categories : foreignCategories;
  const scopedObjectives = inHomeProject ? objectives : foreignObjectives;
  const [title, setTitle] = useState("");
  /** The author asked for the title field from the Smart Fill menu (MIN-813). */
  const [titleRequested, setTitleRequested] = useState(false);
  const [description, setDescription] = useState("");
  /** The editor document of `description`, as last committed (MIN-728);
      cleared whenever the description is replaced from outside the editor. */
  const descriptionDocument = useRef<JSONContent | null>(null);
  // The document of a recovered draft, opened as stored so its pills keep
  // their colors; null for a new description.
  const [draftDocument, setDraftDocument] = useState<JSONContent | null>(null);
  // Images of the description still being sent (MIN-728).
  const [imagesUploading, setImagesUploading] = useState(false);
  const [fields, setFields] = useState(DEFAULTS);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [relations, setRelations] = useState<PendingRelationInput[]>([]);
  // The relations a new form starts with: the parent's, when it opened from
  // its "Create a sub-issue" or from its family board, in the parent's own
  // project only.
  const seededRelations = useCallback((): PendingRelationInput[] =>
    initialSubIssueOf && activeProjectId === projectId
      ? [{ type: "sub_issue_of", target_id: initialSubIssueOf.id, target_type: "issue", target_label: initialSubIssueOf.label }]
      : [],
  [initialSubIssueOf, activeProjectId, projectId]);
  // Relations and categories belong to one project: a new target starts empty.
  useEffect(() => {
    setRelations([]);
    setCategoryIds([]);
  }, [activeProjectId]);
  // Each opening starts from the seed, and so does a change of target project
  // (the seed only holds in the parent's). Keyed on the parent's id: its label
  // settling later must not drop relations picked meanwhile.
  const seededRelationsRef = useRef(seededRelations);
  seededRelationsRef.current = seededRelations;
  const subIssueOfId = initialSubIssueOf?.id ?? null;
  useEffect(() => {
    if (!open || resuming.current) return;
    setRelations(seededRelationsRef.current());
  }, [open, subIssueOfId, activeProjectId, resuming]);
  const [createMore, setCreateMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Which field picker a keyboard shortcut (S/P/E/A/L/D/O) has opened, if any.
  // A field picker, or the relations picker that R opens (MIN-749).
  const [openPicker, setOpenPicker] = useState<ShortcutField | "relation" | null>(null);
  // Id of the draft currently loaded in the form (MIN-41): set when a draft is
  // recovered or saved, so saving again updates it in place rather than
  // spawning a copy, and a successful create removes exactly that draft.
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  // A take being transcribed (the audio is gone, the text is not
  // income): with the Numo suite, this is the window where closing loses dictation.
  const [transcribing, setTranscribing] = useState(false);
  // Remount the markdown editor to swap its content (it only commits on blur).
  const [editorKey, setEditorKey] = useState(0);
  // Live emptiness of the editor — `description` alone would miss text that was
  // typed but not yet committed (commit happens on blur) when the dialog closes.
  const editorNonEmptyRef = useRef(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  // “->” becomes “→” while typing, like in the body editor.
  const arrowTitle = useArrowField(titleRef);
  // Title and description read as one text on the keyboard (MIN-756).
  const titleBody = useTitleBodyLink(titleRef);
  // The content of the dialog, to know if the keyboard still belongs to him: a
  // second dialog on top (draft confirmation, objective creation
  // from the picker) must keep his touches to himself.
  const contentRef = useRef<HTMLDivElement>(null);
  const createMoreId = useId();
  const titleId = useId();
  // ⌘/Ctrl + Enter creates the ticket, from wherever you are in the form — y
  // understood from the description, which the title field does not cover.
  const submitShortcut = useSubmitShortcut();
  const uploads = useAttachmentUploads(() => `projects/${activeProjectId}`);
  const drop = useFileDrop(uploads.addFiles);
  const drafts = useDrafts("issue", activeProjectId, open);
  // The description can cite the resources added in this dialog (MIN-742).
  const mentions = useResourceMentions(
    useDescriptionMentions(activeProjectId, scopedMembers),
    landedResources(uploads.pending),
  );
  // This dialog mounts with its board: warm the editor chunk once the page
  // has painted, so opening the form never shows the loading fallback.
  useIdleDocumentEditorPreload();

  /**
   * SMART-FILL (MIN-260) — armed by the count, guilty by the ticket.
   *
   * `smartFillAvailable` decides if the toggle EXISTS: preference cut in
   * the settings, it does not appear anywhere and the row of options remains
   * whole. `smartFill` is its state for THIS ticket, reset each time it is opened
   * — cutting Smart-fill on one ticket does not cut it for the next one, it is a
   * one-off gesture, not a disguised adjustment.
   *
   * When active, the row only keeps the three properties that
   * Smart-fill does not touch — status, assigned, due date. The other four
   * are not grayed out but REMOVED: a visible and empty field, on a form
   * where something is going to fill it, reads like an oversight. One comes
   * back while its shortcut has its picker open, and stays once it holds a
   * value set by hand, which Smart-fill then leaves alone (MIN-746).
   */
  // Without AI (MIN-851) the toggle does not exist and Smart Fill stays off.
  const aiAvailable = useAiRoleAvailable("llm");
  const smartFillAvailable = aiAvailable && resolveSmartFill(user?.user_metadata);
  // Smart Fill links relations only when the account lets it (MIN-717):
  // with "Link related issues" off, relations stay a manual field.
  const smartFillLinksRelations = resolveSmartFillRelations(user?.user_metadata);
  const smartFillDefault = resolveSmartFillScope(
    user?.user_metadata,
    (initialStatus ?? DEFAULTS.status) === "triage" ? "triage" : "created",
  );
  const smartFillTouchedRef = useRef(false);
  const [smartFillChoice, setSmartFill] = useState(smartFillDefault);
  const smartFill = smartFillAvailable && smartFillChoice;
  /**
   * SMART FILL TITLE (MIN-798): unless the account turned it off, and while
   * Smart Fill is on for this issue, the title may stay empty and the server
   * writes it from the description. The form then shows the description
   * alone, with the caret in it, and Create works with a description alone.
   * "Set manually" → Title in the Smart Fill menu brings the title field back
   * (MIN-813); it leaves again when it loses focus while empty. A title
   * already there, typed or resumed from a draft, keeps the field shown.
   */
  const writesTitle = smartFill && resolveSmartFillTitle(user?.user_metadata);
  const showsTitle = !writesTitle || titleRequested || title !== "";
  const hasDescription = description.trim() !== "";
  const canSubmitText = title.trim() !== "" || (writesTitle && hasDescription);
  const showsField = (field: SmartFillField) =>
    smartFillFieldVisible(field, {
      smartFill,
      openPicker,
      values: {
        priority: fields.priority,
        effort: fields.effort,
        categoryIds,
        objectiveId: fields.objective_id,
      },
    });
  useEffect(() => {
    if (open && !resuming.current) {
      smartFillTouchedRef.current = false;
      setSmartFill(smartFillDefault);
    }
  }, [open, smartFillDefault]);
  useEffect(() => {
    if (!open || smartFillTouchedRef.current) return;
    setSmartFill(
      resolveSmartFillScope(
        user?.user_metadata,
        fields.status === "triage" ? "triage" : "created",
      ),
    );
  }, [open, fields.status, user]);

  // Account preference (Preferences → auto-assign): pre-fill the assignee
  // with the creator. Guarded on membership — the assignee picker only lists
  // this project's members, so only seed when the user actually belongs here.
  const defaultAssigneeId =
    user?.user_metadata?.auto_assign_created === true &&
    scopedMembers.some((m) => m.user_id === user.id)
      ? user.id
      : DEFAULTS.assignee_id;

  // The project-scoped presets: the caller's objective and assignee
  // describe the board it opened from, so they only hold in that project.
  const scopedPresets = {
    objective_id: inHomeProject ? initialObjectiveId ?? DEFAULTS.objective_id : null,
    assignee_id: (inHomeProject ? initialAssigneeId : null) ?? defaultAssigneeId,
  };

  // The field values a freshly-opened dialog starts from: base defaults plus the
  // same presets the open effects apply (column status, objective, auto-assign).
  // Used both to seed on open and to reset after a "create more" submit.
  const freshFields = () => ({
    ...DEFAULTS,
    status: initialStatus ?? DEFAULTS.status,
    ...scopedPresets,
  });

  // Apply the presets each time the dialog opens (a column's "+" reopens it with
  // that column's status; objective mode reopens it with the objective set;
  // the auto-assign preference seeds the assignee).
  useEffect(() => {
    if (!open || resuming.current) return;
    setFields((f) => ({ ...f, status: initialStatus ?? DEFAULTS.status }));
  }, [open, initialStatus]);
  // Changing the "Create in" project resets the project-scoped fields to that
  // project's presets. Re-seeding on defaultAssigneeId also covers members
  // loading in after the dialog opens or the project changes.
  const { objective_id: presetObjectiveId, assignee_id: presetAssigneeId } = scopedPresets;
  useEffect(() => {
    // A resumed form keeps its own values until its project changes.
    if (!open || (resuming.current && resumedProjectRef.current === activeProjectId)) return;
    resumedProjectRef.current = null;
    setFields((f) => ({
      ...f,
      objective_id: presetObjectiveId,
      assignee_id: presetAssigneeId,
    }));
  }, [open, presetObjectiveId, presetAssigneeId, activeProjectId]);

  // The starting content, placed ONCE per opening. The flag is a ref and
  // not an effect dependency: `initialCategoryIds` is an array, therefore a
  // new identity with each rendering of the parent, and without this safeguard each rendering
  // would rewrite the title over what we are currently typing.
  const seededRef = useRef(false);
  useEffect(() => {
    if (!open) {
      seededRef.current = false;
      return;
    }
    if (seededRef.current) return;
    seededRef.current = true;
    // A resumed form already holds its seed and what was written over it.
    if (resuming.current) return;
    if (initialTitle) setTitle(initialTitle);
    if (initialDescription) {
      setDescription(initialDescription);
      descriptionDocument.current = null;
      setDraftDocument(null);
      editorNonEmptyRef.current = true;
      setEditorKey((k) => k + 1); // remount the editor with the seeded content
    }
    if (initialCategoryIds?.length) setCategoryIds(initialCategoryIds);
  }, [open, initialTitle, initialDescription, initialCategoryIds]);

  // Opening by voice: armed when opened, DISARMED as soon as the socket is released.
  // Disarmament is not an empty precaution — while Numo resumes
  // dictation, the button gives way to the “thinking” icon and is disassembled;
  // it goes back up when Numo has finished, and a flag left raised would
  // re-record immediately after the ticket that has just been dictated.
  const [dictateArmed, setDictateArmed] = useState(false);
  useEffect(() => {
    setDictateArmed(open && autoDictate);
  }, [open, autoDictate]);

  // Opening the dialog (MIN-78): the denominator of the abandonment rate — how much
  // of opened dialogs end up in a ticket actually created. `useTrackView`
  // guarantees a single emission per opening (StrictMode doubles the effects).
  useTrackView(open, "opened", () =>
    track("issue_create_dialog_opened", { source: analyticsSource })
  );

  // Field shortcuts: while the dialog is open, S/P/E/A/L/D/O open the matching
  // picker (anchored on its trigger in the options row), reusing the board-card
  // mapping, and R the relations picker. Guarded like the dictation shortcut — no modifiers, no key-repeat,
  // and never while typing in the title / description (the keys type normally
  // there; blur the field first to reach the shortcuts). `v` (dictation) and
  // `c` (quick-create) are handled elsewhere and absent from SHORTCUT_KEYS.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      )
        return;
      // A dialog stacked on top (the objective picker opens that of
      // creation of objective) traps the focus at home: without this safeguard, a
      // button pressed up there would open a picker BEHIND it. Poppers
      // portalized (the pickers themselves) are outside the content of the dialog, but
      // their search field is an INPUT — already discarded just above.
      if (contentRef.current && el && !contentRef.current.contains(el)) return;
      const key = eventKey(e);
      const field = key === RELATION_SHORTCUT_KEY ? "relation" : SHORTCUT_KEYS[key];
      if (!field) return;
      e.preventDefault();
      setOpenPicker(field);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open]);

  const clearContent = () => {
    setFocusDescription(false);
    setTitle("");
    setDescription("");
    descriptionDocument.current = null;
    setDraftDocument(null);
    setEditorKey((k) => k + 1);
    uploads.clear();
    // "Create more" keeps the parent: the next issue is its sub-issue too.
    setRelations(seededRelations());
  };

  const reset = () => {
    clearContent();
    setSelectedProjectId(projectId);
    setFields(DEFAULTS);
    setCategoryIds([]);
    setCreateMore(false);
    setOpenPicker(null);
    setActiveDraftId(null);
    editorNonEmptyRef.current = false;
    resetDictation();
  };

  // The form keeps its content while the dialog fades out, then resets.
  const { scheduleReset, resetPending, resets } = useResetAfterClose(open, reset);
  const closeAndReset = () => {
    scheduleReset();
    onOpenChange(false);
  };

  const showsRelationPicker = !(smartFill && smartFillLinksRelations) || openPicker === "relation";
  // A type chosen in Smart Fill's menu opens its targets directly; any other
  // way into the picker starts from the type dropdown.
  const [relationStartStep, setRelationStartStep] = useState<RelationMenuKind | null>(null);
  useEffect(() => {
    if (openPicker !== "relation") setRelationStartStep(null);
  }, [openPicker]);

  // Typed text or a finished upload is worth keeping — a pristine (or
  // still-uploading-only) form is not. Relations, like the other pickers, are
  // not content on their own: a sub-issue form opens with its parent set.
  const draftHasContent = () =>
    title.trim() !== "" ||
    description.trim() !== "" ||
    editorNonEmptyRef.current ||
    uploads.inputs.length > 0;

  // Snapshot the form as a draft (MIN-41) — reuses the active id so saving a
  // recovered draft again updates it in place instead of piling up copies.
  const saveDraft = async () => {
    const id = activeDraftId ?? createUuid();
    setActiveDraftId(id);
    await drafts.save({
      id,
      projectId: activeProjectId,
      updatedAt: Date.now(),
      title,
      description,
      status: fields.status,
      priority: fields.priority,
      effort: fields.effort,
      assignee_id: fields.assignee_id,
      objective_id: fields.objective_id,
      due_date: fields.due_date,
      recurrence: fields.recurrence,
      recurrence_interval: fields.recurrence_interval,
      category_ids: categoryIds,
      resources: uploads.inputs,
      relations,
      description_doc: description.trim() ? descriptionDocument.current : null,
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
    // patch of Numo, will land there. Closing now would throw them away — we
    // refuses, saying so (an Escape without effect would pass for a failure).
    if (!next && (transcribing || numoBusy)) {
      toast.info(t("dictationInFlight"), { id: "dictation-in-flight" });
      return;
    }
    // A form with content stays as it is, for the next opening or the
    // automatic draft (see useHeldDraft); a blank one starts over.
    if (!next && !draftHasContent()) scheduleReset();
    if (!next) setOpenPicker(null);
    onOpenChange(next);
  };

  // Load a saved draft back into the form and remember its id so a create /
  // re-close targets the same entry.
  const recoverDraft = (id: string) => {
    const draft = drafts.find(id);
    if (!draft) return;
    track("issue_draft_recovered", {});
    setTitle(draft.title);
    setDescription(draft.description);
    descriptionDocument.current = draft.description_doc ?? null;
    setDraftDocument(draft.description_doc ?? null);
    setEditorKey((k) => k + 1); // remount the editor with the draft's content
    editorNonEmptyRef.current = draft.description.trim() !== "";
    setFields({
      status: draft.status,
      priority: draft.priority,
      effort: draft.effort,
      assignee_id: draft.assignee_id,
      objective_id: draft.objective_id,
      parent_id: DEFAULTS.parent_id,
      due_date: draft.due_date,
      recurrence: draft.recurrence ?? null,
      recurrence_interval: draft.recurrence_interval ?? 1,
    });
    setCategoryIds(draft.category_ids);
    uploads.restore(draft.resources);
    // A draft without a parent takes the dialog's own: recovered on a family
    // board, it still lands there.
    const draftRelations = draft.relations ?? [];
    setRelations(
      draftRelations.some((relation) => relation.type === "sub_issue_of")
        ? draftRelations
        : [...seededRelations(), ...draftRelations],
    );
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

  const tPages = useTranslations("Pages");
  const writableProjects = projects.filter(
    (p) => p.id === projectId || capabilitiesForProject(p, user?.id).canWrite
  );
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  // The Smart Assign tutorial (MIN-1034) turns the feature on for its owner.
  const projectsContext = useOptionalProjects();
  const smartAssignOn = activeProject?.smart_assign_enabled === true;
  const ownsActiveProject = !!activeProject && !!user && activeProject.owner_id === user.id && !!projectsContext;
  // The identifier the issue will receive (MIN-741): the project's counter
  // follows every reservation through realtime, so it stays current while
  // issues are created elsewhere.
  const nextIdentifier = activeProject ? nextIssueIdentifier(activeProject) : null;

  const changeProject = (next: string) => {
    if (next === activeProjectId) return;
    setSelectedProjectId(next);
    setOpenPicker(null);
    // The recovered draft belongs to the previous project's list.
    setActiveDraftId(null);
  };

  // `copyIdentifier`: the split menu's "Create and copy" — written while the
  // click still counts as a user gesture, before the request is awaited.
  const submit = async (keepOpen: boolean, copyIdentifier = false) => {
    const trimmed = title.trim();
    if (!canSubmitText || submitting) return;
    // An image still uploading has no address yet (MIN-728).
    if (imagesUploading) {
      toast.info(tPages("waitForUploads"));
      return;
    }
    const identifier = copyIdentifier ? nextIdentifier : null;
    if (identifier) {
      void navigator.clipboard.writeText(identifier).catch(() => {
        toast.error(t("copyIdentifierFailed"));
      });
    }
    setSubmitting(true);
    try {
      const input: CreateIssueInput = {
        title: trimmed,
        description: description.trim() || null,
        ...(description.trim() && descriptionDocument.current
          ? { description_doc: descriptionDocument.current }
          : {}),
        ...fields,
        category_ids: categoryIds,
        relations,
        smart_fill: smartFill,
      };
      if (inHomeProject) {
        await onCreate(projectId, { ...input, resources: uploads.inputs });
      } else {
        // Files uploaded before the project changed carry the previous
        // project's storage prefix: the server copies them into the target
        // (and drops pages that do not belong there, MIN-275). Assignee,
        // objective and categories come from the target's own pickers and are
        // validated against it server-side.
        await onCreate(activeProjectId, { ...input, copy_resources: uploads.inputs });
      }
      announceIssueSubmitted();
      // Smart Fill: the card is already on the board but still empty (the
      // server fills before inserting), and the toast says why it is about
      // to change. Created from another page, it is the only sign at all.
      toast.success(
        smartFill
          ? t("smartFillPendingToast")
          : identifier
            ? t("issueCreatedCopiedToast", { identifier })
            : inHomeProject
              ? t("issueCreatedToast")
              : t("issueCreatedInProjectToast", { project: activeProject?.name ?? "" }),
      );
      // Analytics (MIN-78): metadata only — never the title or the
      // description, only their presence and the length range.
      track("issue_created", {
        source: analyticsSource,
        has_description: description.trim().length > 0,
        has_categories: categoryIds.length > 0,
        has_assignee: fields.assignee_id !== null,
        priority: fields.priority,
        status: fields.status,
        effort: fields.effort,
        cross_project: !inHomeProject,
        resource_count: uploads.inputs.length,
        description_length_bucket: lengthBucket(description),
        created_from_draft: activeDraftId !== null,
        smart_fill: smartFill,
      });
      // The draft became a real issue — drop it from the local store (MIN-41).
      if (activeDraftId) {
        drafts.remove(activeDraftId);
        setActiveDraftId(null);
      }
      // The dictation session is about the issue that was just created — a
      // follow-up recording starts fresh.
      clearDictationHistory();
      if (keepOpen) {
        // Rapid entry: reset the whole draft to a blank slate (title, description
        // AND every property), exactly as if the dialog had just been reopened —
        // in the project just used.
        clearContent();
        setFields(freshFields());
        smartFillTouchedRef.current = false;
        setSmartFill(smartFillDefault);
        setCategoryIds([]);
        setOpenPicker(null);
        setTitleRequested(false);
        // The remounted description editor takes the caret itself when
        // Smart Fill writes the title.
        if (!writesTitle) titleRef.current?.focus();
      } else {
        // Direct close — the draft just became an issue, nothing to guard.
        closeAndReset();
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const applyPatch = (patch: IssueDraftPatch) => {
    if (typeof patch.title === "string") setTitle(patch.title);
    if (typeof patch.description === "string") {
      setFocusDescription(false);
      setDescription(patch.description);
      descriptionDocument.current = null;
      setDraftDocument(null);
      setEditorKey((k) => k + 1); // remount the editor with the new content
    }
    setFields((f) => ({
      ...f,
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
      ...(patch.effort !== undefined ? { effort: patch.effort } : {}),
      ...(patch.assignee_id !== undefined
        ? { assignee_id: patch.assignee_id }
        : {}),
      ...(patch.objective_id !== undefined
        ? { objective_id: patch.objective_id }
        : {}),
      ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
    }));
    if (Array.isArray(patch.category_ids)) setCategoryIds(patch.category_ids);
  };

  // Throwaway dictation session — history feeds Numo's follow-up commands and
  // dies with the dialog (nothing persisted).
  const {
    busy: numoBusy,
    onTranscript,
    clearHistory: clearDictationHistory,
    reset: resetDictation,
  } = useIssueDictation({
    projectId: activeProjectId,
    mode: "create",
    // Armed Smart Fill: dictation leaves priority, effort, categories,
    // objective and (when Smart Fill writes it) the title to Smart Fill unless
    // the user names them (MIN-260, MIN-816). Smart Fill only fills what is
    // empty, so a dictated value would otherwise win over the automation the
    // user armed.
    smartFill,
    smartFillTitle: writesTitle,
    getDraft: () => ({
      title,
      description,
      ...fields,
      category_ids: categoryIds,
    }),
    applyPatch,
  });

  // The destination decides which members, categories, objectives and
  // relations the rest of the form offers.
  const projectSelect = (placement: "dialog" | "sheet") => (
    <CreationProjectSelect
      projects={writableProjects}
      value={activeProjectId}
      onChange={changeProject}
      placement={placement}
      disabled={submitting || numoBusy}
    />
  );

  const createLabel = nextIdentifier
    ? t("createIdentifier", { identifier: nextIdentifier })
    : t("createTicket");
  const createDisabled = submitting || numoBusy || !canSubmitText || uploads.uploading;
  // A draft keeps finished uploads only, so it waits for those in flight.
  const saveDraftDisabled = submitting || numoBusy || uploads.uploading || !draftHasContent();

  // The property buttons, as on a desktop: in the form there, on a phone a
  // carousel above the create button, Smart Fill first.
  const smartFillButton = (
    <>
                {smartFillAvailable && (
                  <FeatureTutorial
                    id="smart-fill"
                    enabled={open}
                    side="top"
                    // Smart Fill is on unless the account turned it off for
                    // this kind of issue: only then is there something to do.
                    action={
                      smartFill
                        ? undefined
                        : { label: tTutorials("smartFillTurnOn"), run: () => setSmartFill(true) }
                    }
                  >
                  <SmartFillCompact
                      fullWidth={false}
                      shortcut
                      writesTitle={resolveSmartFillTitle(user?.user_metadata)}
                      value={smartFill}
                      onChange={(value) => {
                        smartFillTouchedRef.current = true;
                        setSmartFill(value);
                      }}
                      // Sets one property by hand without turning Smart Fill
                      // off: the value wins and its field returns (MIN-809).
                      manual={{
                        // Always in the row too; here so ⌘⇧F reaches them.
                        status: fields.status,
                        onStatusChange: (status) => setFields((f) => ({ ...f, status })),
                        assigneeId: fields.assignee_id,
                        members: scopedMembers,
                        onAssigneeChange: (assignee_id) =>
                          setFields((f) => ({ ...f, assignee_id })),
                        smartAssign: smartAssignFillsEmptyAssignee(
                          activeProject,
                          { status: fields.status, assigneeId: fields.assignee_id, createdAt: null },
                        ),
                        onDueDateRequest: () => setOpenPicker("dueDate"),
                        priority: fields.priority,
                        onPriorityChange: (priority) => setFields((f) => ({ ...f, priority })),
                        effort: fields.effort,
                        onEffortChange: (effort) => setFields((f) => ({ ...f, effort })),
                        categories: scopedCategories,
                        categoryIds,
                        onCategoryIdsChange: setCategoryIds,
                        objectives: scopedObjectives,
                        objectiveId: fields.objective_id,
                        onObjectiveChange: (objective_id) =>
                          setFields((f) => ({ ...f, objective_id })),
                        // The relations Smart Fill would link, picked as R does.
                        ...(!showsRelationPicker && {
                          relations: {
                            kinds: creationRelationKinds(relations, true),
                            onRequest: (kind) => {
                              setRelationStartStep(kind);
                              setOpenPicker("relation");
                            },
                          },
                        }),
                        // The title Smart Fill would write (MIN-813).
                        ...(writesTitle && {
                          onTitleRequest: () => setTitleRequested(true),
                          onTitleFocus: () => titleRef.current?.focus(),
                        }),
                      }}
                    />
                  </FeatureTutorial>
                )}
    </>
  );
  const propertyButtons = (
    <>
                  <StatusCompact
                    showValue={false}
                    value={fields.status}
                    onChange={(status) => setFields((f) => ({ ...f, status }))}
                    open={openPicker === "status"}
                    onOpenChange={(o) => setOpenPicker(o ? "status" : null)}
                    shortcutHint={KEY_FOR_FIELD.status}
                  />
                {/* Smart Fill provides these values when enabled, unless one
                    is set by hand: its shortcut opens the picker (MIN-746). */}
                {showsField("priority") && (
                    <PriorityCompact
                      showValue={false}
                      value={fields.priority}
                      onChange={(priority) => setFields((f) => ({ ...f, priority }))}
                      open={openPicker === "priority"}
                      onOpenChange={(o) => setOpenPicker(o ? "priority" : null)}
                      shortcutHint={KEY_FOR_FIELD.priority}
                    />
                )}
                {showsField("effort") && (
                    <EffortCompact
                      showValue={false}
                      value={fields.effort}
                      onChange={(effort) => setFields((f) => ({ ...f, effort }))}
                      open={openPicker === "effort"}
                      onOpenChange={(o) => setOpenPicker(o ? "effort" : null)}
                      shortcutHint={KEY_FOR_FIELD.effort}
                    />
                )}
                {showsField("category") && (
                    <CategoriesCompact
                      showValue={false}
                      categories={scopedCategories}
                      projectId={activeProjectId}
                      value={categoryIds}
                      onChange={setCategoryIds}
                      open={openPicker === "category"}
                      onOpenChange={(o) => setOpenPicker(o ? "category" : null)}
                      shortcutHint={KEY_FOR_FIELD.category}
                    />
                )}
                  <FeatureTutorial
                    id="smart-assign"
                    // Shown where Smart Assign is at work, or to the owner
                    // who can turn it on; never without AI (MIN-851).
                    enabled={open && aiAvailable && !!activeProject && (smartAssignOn || ownsActiveProject)}
                    // Behind Smart Fill's, when this dialog shows that one.
                    after={smartFillAvailable ? "smart-fill" : undefined}
                    side="top"
                    action={
                      smartAssignOn || !ownsActiveProject || !activeProject
                        ? undefined
                        : {
                            label: tSettings("smartAssignToggleLabel"),
                            run: () =>
                              void projectsContext
                                ?.updateProject(activeProject.id, { smart_assign_enabled: true })
                                .then(
                                  () => toast.success(tSettings("smartAssignEnabledToast")),
                                  (e: Error) => toast.error(e.message),
                                ),
                          }
                    }
                  >
                  <AssigneeCompact
                    showValue={false}
                    value={fields.assignee_id}
                    onChange={(assignee_id) =>
                      setFields((f) => ({ ...f, assignee_id }))
                    }
                    members={scopedMembers}
                    smartAssign={smartAssignFillsEmptyAssignee(
                      activeProject,
                      { status: fields.status, assigneeId: fields.assignee_id, createdAt: null },
                    )}
                    open={openPicker === "assignee"}
                    onOpenChange={(o) => setOpenPicker(o ? "assignee" : null)}
                    shortcutHint={KEY_FOR_FIELD.assignee}
                  />
                  </FeatureTutorial>
                {/* Relations sit between the assignee and the due date: the
                    picker, then the chosen ones as pills. Smart Fill also links
                    related issues after the save (MIN-717), so the picker leaves
                    with the other inferred fields, unless the account turned
                    relation linking off or R opened it; chosen pills stay. */}
                {(showsRelationPicker || relations.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {showsRelationPicker && (
                        <CreationRelationsCompact
                          projectId={activeProjectId}
                          projectKey={activeProject?.key ?? ""}
                          active={open}
                          value={relations}
                          onChange={setRelations}
                          disabled={submitting}
                          open={openPicker === "relation"}
                          onOpenChange={(o) => setOpenPicker(o ? "relation" : null)}
                          shortcutHint={RELATION_SHORTCUT_HINT}
                          hierarchy
                          startStep={relationStartStep}
                        />
                      )}
                      <CreationRelationPills
                        projectId={activeProjectId}
                        projectKey={activeProject?.key ?? ""}
                        active={open}
                        value={relations}
                        onChange={setRelations}
                        disabled={submitting}
                        className="contents"
                      />
                    </div>
                )}
                  <DueDateCompact
                    value={fields.due_date}
                    onChange={(due_date) => setFields((f) => ({ ...f, due_date }))}
                    recurrence={fields.recurrence}
                    recurrenceInterval={fields.recurrence_interval}
                    onRecurrenceChange={(next) => setFields((f) => ({ ...f, ...next }))}
                    open={openPicker === "dueDate"}
                    onOpenChange={(o) => setOpenPicker(o ? "dueDate" : null)}
                    shortcutHint={KEY_FOR_FIELD.dueDate}
                  />
                {/* Smart Fill also chooses the objective, unless one is set. */}
                {showsField("objective") && (
                    <ObjectiveCompact
                      showValue={false}
                      value={fields.objective_id}
                      onChange={(objective_id) =>
                        setFields((f) => ({ ...f, objective_id }))
                      }
                      objectives={scopedObjectives}
                      projectId={activeProjectId}
                      open={openPicker === "objective"}
                      onOpenChange={(o) => setOpenPicker(o ? "objective" : null)}
                      shortcutHint={KEY_FOR_FIELD.objective}
                    />
                )}
    </>
  );

  const dictationControl = <CreationDictation mobile={mobile} busy={numoBusy} busyLabel={t("numoWorking")}
    context="issue_form" onTranscription={(text) => { track("issue_dictation_used", { surface: "create_dialog" }); onTranscript(text); }}
    disabled={submitting} shortcutKey="mod+shift+d" onProcessingChange={setTranscribing}
    autoStart={dictateArmed} onAutoStart={() => setDictateArmed(false)} />;

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          ref={contentRef}
          onKeyDownCapture={submitShortcut.onKeyDownCapture}
          aria-describedby={undefined}
          // The text column starts where the "Create in" pill's label does
          // (its 16 px inset + its 10 px padding), on both sides; the content
          // starts 16 px below the pill (44 + 16 = 60).
          className="creation-sheet px-[1.625rem] pt-15 pb-4 max-sm:p-5 max-sm:pt-15 sm:max-w-2xl"
          onInteractOutside={keepOverlayOpenForPopper}
        >
          {/* "Create in" (MIN-741): level with the close button on desktop;
              on phones it joins the sheet title instead of adding a row. */}
          {mobile ? (
            // The project alone heads the sheet: what is created is plain.
            <div data-mobile-sheet-header className="flex shrink-0 items-center gap-2">
              <DialogTitle className="sr-only">{t("newIssueTitle")}</DialogTitle>
              {projectSelect("sheet")}
            </div>
          ) : (
            <>
              <DialogTitle className="sr-only">{t("newIssueTitle")}</DialogTitle>
              {projectSelect("dialog")}
            </>
          )}

          <form
            ref={submitShortcut.ref}
            onSubmit={(e) => {
              e.preventDefault();
              void submit(createMore);
            }}
            className="creation-form relative flex flex-col rounded-lg"
            onPaste={pasteFileHandler(uploads.addFiles)}
            {...drop.handlers}
          >
            <DropOverlay show={drop.dragging} />
            <MobileSheetScrollArea className="creation-form-body">
              {/* Resources are context — they sit ABOVE the text being written. */}
              <ComposerResourcePills
                uploads={uploads}
                className="mb-3"
              />
              {showsTitle && (<>
              <label htmlFor={titleId} className="creation-field-label">{tField("title")}</label>
              <AutoTextarea
                // Remounted by a reset that lands as the dialog reopens, so
                // its autoFocus follows the fresh form.
                key={resets}
                id={titleId}
                ref={arrowTitle.ref}
                enterKeyHint={mobile ? "next" : undefined}
                autoFocus={!focusDescription && !writesTitle}
                required={!writesTitle}
                value={title}
                onChange={(e) => setTitle(arrowTitle.read(e))}
                onBlur={(e) => {
                  if (e.currentTarget.value.trim() === "") {
                    setTitle("");
                    setTitleRequested(false);
                  }
                }}
                onKeyDown={(e) => {
                  titleBody.onTitleKeyDown(e, { submit: () => void submit(createMore), mobile });
                }}
                placeholder={t("titlePlaceholder")}
                className="creation-title w-full title-field bg-transparent text-lg leading-snug font-semibold outline-none placeholder:text-muted-foreground/50"
              />
              </>)}
              <div className="creation-field-label">{tField("description")}</div>
              {/* The title's gap: the description is this wrapper's first child,
                  where its own margin does not apply. */}
              <div ref={titleBody.bodyRef} onClick={descriptionArea.onClick} className={cn("creation-description-area", showsTitle && "app-desktop:mt-3")}>
              <LazyDocumentEditor
                apiRef={descriptionArea.bind}
                mentions={mentions}
                key={editorKey}
                onLeaveTop={titleBody.leaveBody}
                // A phone's editor holds back a plain `true`: the sheet was opened by a
                // tap, so the keyboard is asked for ("requested").
                autoFocus={(focusDescription || writesTitle) && (mobile ? "requested" : true)}
                value={description}
                document={draftDocument}
                uploadScope={`projects/${activeProjectId}`}
                onUploadingChange={setImagesUploading}
                onCommit={(markdown, content) => {
                  setDescription(markdown);
                  descriptionDocument.current = content;
                }}
                // An image's address arrives when its upload ends, often
                // after the field lost focus: follow every change too.
                onChange={(markdown, content) => {
                  setDescription(markdown);
                  descriptionDocument.current = content;
                }}
                onEmptyChange={(empty) => {
                  editorNonEmptyRef.current = !empty;
                }}
                placeholder={t("createDescriptionPlaceholder")}
                className="creation-description mt-2 min-h-16 first:mt-0"
              />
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
                {/* Resources, then the action, then dictation: one row, and
                    on a phone creating only creates (no copy, no draft). */}
                <div className="creation-submit flex items-center gap-2">
                  <AddResourceButton
                    onFiles={uploads.addFiles}
                    onLink={uploads.addLink}
                    onPage={uploads.addPage}
                    projectId={activeProjectId}
                    disabled={submitting}
                    variant="outline"
                  />
                  <Button type="submit" disabled={createDisabled} className="min-w-0 flex-1">
                    {submitting && <Spinner />}
                    <span className="truncate">{createLabel}</span>
                  </Button>
                  {dictationControl}
                </div>
              </div>
            ) : (
            <div className="creation-form-footer mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
              {dictationControl}
              {/* The proposed wiki is that of the selected project. Pages cited
                  before switching project are discarded by the server when they
                  do not belong to the arrival project (MIN-275). */}
              <AddResourceButton
                onFiles={uploads.addFiles}
                onLink={uploads.addLink}
                onPage={uploads.addPage}
                projectId={activeProjectId}
                disabled={submitting}
              />
              <div className="ml-auto flex items-center gap-4">
                <label
                  htmlFor={createMoreId}
                  className="text-sm text-foreground"
                >
                  {t("createMore")}
                </label>
                <Switch
                  id={createMoreId}
                  checked={createMore}
                  onCheckedChange={setCreateMore}
                />
              </div>
              {/* The button in its own block: it is he who switches to a
  line, full width, when the bar passes the line. No Cancel button:
  the dialog's own close X already does that job. */}
              <div className="creation-submit flex items-center justify-end gap-2 app-mobile:w-full app-desktop:ml-1 app-desktop:-mr-2.5">
                {/* The tooltip clings to the action, not the chevron: its
                    props pass through `SplitButton` to the left button, the
                    only one that ⌘↵ activates. */}
                <SendShortcutTooltip scope="form" label={createLabel}>
                  <SplitButton
                    type="submit"
                    disabled={createDisabled}
                    menuDisabled={createDisabled && saveDraftDisabled}
                    className="app-mobile:w-full"
                    actionClassName="app-mobile:flex-1"
                    menuLabel={t("moreCreateOptions")}
                    menu={
                      <>
                        {nextIdentifier && (
                          <DropdownMenuItem
                            disabled={createDisabled}
                            onSelect={() => void submit(createMore, true)}
                          >
                            {t("createAndCopyIdentifier", { identifier: nextIdentifier })}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          disabled={saveDraftDisabled}
                          onSelect={() => void saveDraftAndClose()}
                        >
                          {tDrafts("saveAsDraft")}
                        </DropdownMenuItem>
                      </>
                    }
                  >
                    {submitting && <Spinner />}
                    <span className="max-w-[14rem] truncate py-0.5 leading-normal">
                      {createLabel}
                    </span>
                  </SplitButton>
                </SendShortcutTooltip>
              </div>
            </div>
            )}
          </form>

          {/* Numo takes over the dictation: the border highlights the edge of the modal
 while he works — same signal as the Numo “thinking”
 icon which replaces the microphone above. */}
          <AgentBeamOverlay active={numoBusy} />
        </DialogContent>
      </Dialog>
    </>
  );
}
