"use client";

import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { HugeiconsIcon } from "@hugeicons/react";
import { AddToListIcon, Clock01Icon, MessageMultiple01Icon, CheckIcon, WebhookIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { ObjectiveValue, PropertyRow } from "@/components/issue-property-fields";
import { useObjectivesQuery } from "@/lib/use-objectives-query";
import { useRef, useState } from "react";
import { usePromptAnnouncement, usePromptDelivery } from "@/lib/prompt-delivery-context";
import { PromptActionIcon, usePromptActionLabel } from "@/components/prompt-action";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { type SceneIcon } from "@/components/illustrations/iso-icon";

function sceneIcon(icon: IconSvgElement): SceneIcon {
  return function HugeiconsSceneIcon({ className, style }) {
    return <HugeiconsIcon icon={icon} className={className} style={style} />;
  };
}

const AddToListSceneIcon = sceneIcon(AddToListIcon);
const MessageMultipleSceneIcon = sceneIcon(MessageMultiple01Icon);
const WebhookSceneIcon = sceneIcon(WebhookIcon);
const ClockSceneIcon = sceneIcon(Clock01Icon);
import { DictateButton } from "@/components/ai-elements/dictate-button";
import { ReachabilityNote } from "@/components/reachability-note";
import {
  WizardDialog,
  type WizardStep,
} from "@/components/wizard/wizard-dialog";
import { WizardChoiceCard } from "@/components/wizard/wizard-choice-card";
import {
  DEFAULT_WEBHOOK,
  useWebhookSteps,
  type WebhookConfig,
  type WebhookStepId,
} from "@/components/integrations/webhook-steps";
import { normalizeWebhookUrl } from "@/lib/webhook-url";
import {
  createIntegrationApi,
  fetchIntegrationPromptApi,
  updateIntegrationWebhookApi,
} from "@/lib/integrations-api";
import { integrationKeyEnvLine } from "@/lib/feedback/integration-contract";
import type { IntegrationKind } from "@/lib/types";

/**
 * Creating an end-to-end integration: the key, what it has the right to do
 * to write, where we plug it in, what minddy sends back, and the prompt that
 * have an agent write it all up.
 *
 * The course was divided into three surfaces which ignored each other - the key here, the
 * webhook behind a list button, the prompt in the Feedback tab — and
 * each sent the user elsewhere to finish. They hold
 * now in a single traversal: type → name → placement → webhook → la
 * key and its prompt.
 *
 * The route is not the same on both sides. A feedback key placed on the
 * board and does not create any tickets: the question of the webhook does not arise for it,
 * its screens do not exist. A ticket key, she is asked if minddy
 * must remind — and this is a REAL question: the endpoint often does not exist
 * again when creating the key. “Not now” is not a reference in
 * the void: Numo and Agent MCP both know how to plug it in after the fact, and
 * the card says so.
 *
 * Placement is also happening — the prompt will decide alone.
 *
 * Nothing is created before the LAST configuration step: close the window
 * en route does not leave an orphaned key to be revoked. After, on the other hand, the
 * key exists: the webhook and prompt that follow may fail without the
 * call into question — we say it, and we continue.
 */

type CreateStepId =
  "kind" | "name" | "placement" | "webhookChoice" | WebhookStepId | "done";

export function CreateIntegrationWizard({
  projectId,
  open,
  onOpenChange,
  onCreated,
}: {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  const t = useTranslations("Settings");
  const promptDelivery = usePromptDelivery();
  const announcePrompt = usePromptAnnouncement();
  const promptLabel = usePromptActionLabel();
  const tCommon = useTranslations("Common");
  const tField = useTranslations("Field");
  const { objectives } = useObjectivesQuery(projectId);
  const [objectiveId, setObjectiveId] = useState<string | null>(null);

  const [kind, setKind] = useState<IntegrationKind>("issues");
  const [name, setName] = useState("");
  const [placement, setPlacement] = useState("");
  // `null` = the question was not asked. This is an answer to give, not a
  // box to leave checked by default: the webhook commits to writing a route.
  const [wantsWebhook, setWantsWebhook] = useState<boolean | null>(null);
  const [webhook, setWebhook] = useState<WebhookConfig>(DEFAULT_WEBHOOK);
  const [stepIndex, setStepIndex] = useState(0);
  const [creating, setCreating] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // The key is shown once: a copy that silently failed would lose it.
  const keyCopy = useCopyFeedback();
  /** One number per opening of the wizard, bumped by `reset()`. The close
      button stays live while the key is being created: a result that comes
      back after the wizard was closed must not write into the fresh one. */
  const sessionRef = useRef(0);

  // Go back to answer “not now” — or to change the
  // type of key — abandons what had been set: this is the answer that
  // decides, not the field remains filled.
  const hasWebhook =
    kind === "issues" && wantsWebhook === true && !!webhook.url.trim();

  const reset = () => {
    sessionRef.current += 1;
    setCreating(false);
    setKind("issues");
    setName("");
    setObjectiveId(null);
    setPlacement("");
    setWantsWebhook(null);
    setWebhook(DEFAULT_WEBHOOK);
    setStepIndex(0);
    setCreatedKey(null);
    setPrompt(null);
    setCopied(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const copyPrompt = async () => {
    if (!prompt) return;
    try {
      const outcome = await promptDelivery.deliver(prompt);
      setCopied(true);
      announcePrompt(outcome, t("feedbackWizardCopied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Refused out of a click: this button IS a click, there is nothing to say.
    }
  };

  /** Last configuration step: we create, we plug in, we write. */
  const finish = async () => {
    const trimmed = name.trim();
    if (!trimmed || creating) return;
    const session = sessionRef.current;
    const stale = () => session !== sessionRef.current;
    setCreating(true);
    try {
      const created = await createIntegrationApi(projectId, trimmed, kind, kind === "feedback" ? objectiveId : null);
      // The key exists either way: the list refreshes even if the wizard
      // was closed meanwhile.
      onCreated();
      if (stale()) return;
      setCreatedKey(created.key);

      // We renormalize here rather than relying on the field: validate using the keyboard
      // (Enter) submits without going through the field exit, therefore without the
      // diagram that it would have added.
      const webhookUrl = normalizeWebhookUrl(webhook.url);

      // The key EXISTS. What follows enriches it: a failure is said and does not cancel it
      // not — the window remains the only opportunity to read the key in plain text.
      if (hasWebhook) {
        try {
          await updateIntegrationWebhookApi(projectId, created.integration.id, {
            webhook_url: webhookUrl,
            webhook_events: webhook.events,
            webhook_scope: webhook.scope,
          });
        } catch (err) {
          toast.error((err as Error).message);
        }
      }
      try {
        const { prompt: text } = await fetchIntegrationPromptApi(projectId, {
          kind,
          placement,
          webhook: hasWebhook
            ? {
                url: webhookUrl,
                events: webhook.events,
                scope: webhook.scope,
              }
            : null,
        });
        if (stale()) return;
        setPrompt(text);
      } catch (err) {
        // Without a prompt, the final step at least shows the key: it's her
        // qu'on ne pourra plus jamais relire.
        console.error("[create-integration] prompt failed:", err);
      }

      if (stale()) return;
      setStepIndex(steps.length - 1);
    } catch (err) {
      // A toast is not wizard state: the failure is worth knowing even
      // after the wizard was closed.
      toast.error((err as Error).message);
    } finally {
      if (!stale()) setCreating(false);
    }
  };

  const webhookSteps = useWebhookSteps({
    value: webhook,
    onChange: setWebhook,
    urlRequired: true,
  });

  // The key only exists in plain text here: `kind` is that of the form which comes
  // to create it, so the displayed variable name is always its own.
  const createdEnvLine = createdKey
    ? integrationKeyEnvLine(kind, createdKey)
    : null;

  const stepDefs: Record<CreateStepId, WizardStep<CreateStepId>> = {
    kind: {
      id: "kind",
      title: t("integrationWizardKindTitle"),
      subtitle: t("integrationWizardKindDesc"),
      wide: true,
      content: (
        <div className="flex flex-col gap-4">
          <div
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            role="radiogroup"
            aria-label={t("integrationKindLabel")}
          >
            <WizardChoiceCard
              selected={kind === "issues"}
              icon={AddToListSceneIcon}
              label={t("integrationKind_issues")}
              description={t("integrationKindIssuesDesc")}
              onSelect={() => setKind("issues")}
            />
            <WizardChoiceCard
              selected={kind === "feedback"}
              icon={MessageMultipleSceneIcon}
              label={t("integrationKind_feedback")}
              description={t("integrationKindFeedbackDesc")}
              onSelect={() => setKind("feedback")}
            />
          </div>
          {/* An integration calls this instance: say how far it reaches
              before a key is made for an app that cannot (MIN-867). */}
          <ReachabilityNote subject="integration" />
        </div>
      ),
    },

    name: {
      id: "name",
      title: t("integrationWizardNameTitle"),
      subtitle: t("integrationWizardNameDesc"),
      submitDisabled: !name.trim(),
      content: (
        <div className="space-y-4">
        <Input
          autoFocus={allowInputAutoFocus()}
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("integrationNamePlaceholder")}
          aria-label={t("integrationNameLabel")}
        />
        {kind === "feedback" && <div className="space-y-2">
          <PropertyRow label={tField("objective")}>
            <ObjectiveValue value={objectiveId} objectives={objectives} onChange={setObjectiveId} />
          </PropertyRow>
          <p className="text-sm text-muted-foreground">{t("feedbackObjectiveHint")}</p>
        </div>}
        </div>
      ),
    },

    // The question is not the same on both sides: a feedback key is
    // PLUGGED in somewhere in the interface, a tickets key comes from a
    // code event.
    placement: {
      id: "placement",
      title:
        kind === "issues"
          ? t("integrationWizardPlacementIssuesTitle")
          : t("feedbackWizardPlacementTitle"),
      subtitle: t("integrationWizardPlacementDesc"),
      submitLabel: placement.trim() ? undefined : tCommon("skip"),
      content: (
        // Describing a location means telling its app — easier to say
        // than to type. The transcript is added to what is written.
        <div className="relative">
          <Textarea
            autoFocus={allowInputAutoFocus()}
            value={placement}
            onChange={(e) => setPlacement(e.target.value)}
            placeholder={
              kind === "issues"
                ? t("integrationWizardPlacementIssuesPlaceholder")
                : t("feedbackWizardPlacementPlaceholder")
            }
            aria-label={
              kind === "issues"
                ? t("integrationWizardPlacementIssuesTitle")
                : t("feedbackWizardPlacementTitle")
            }
            maxLength={500}
            rows={5}
            className="min-h-32 resize-none pb-12"
          />
          <DictateButton
            context="form_field"
            floating
            disabled={creating}
            onTranscription={(text) =>
              setPlacement((current) =>
                (current.trim() ? `${current.trim()} ${text}` : text).slice(
                  0,
                  500,
                ),
              )
            }
          />
        </div>
      ),
    },

    // The webhook commits to writing a route in the client's app: we
    // REQUEST, rather than rolling out three screens that most would skip.
    // Answering “not now” removes the three from the course, and the stepper
    // shows it — the question is also what makes the rest optional.
    webhookChoice: {
      id: "webhookChoice",
      title: t("integrationWizardWebhookChoiceTitle"),
      subtitle: t("integrationWizardWebhookChoiceDesc"),
      wide: true,
      submitDisabled: wantsWebhook === null,
      content: (
        <div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          role="radiogroup"
          aria-label={t("integrationWizardWebhookChoiceTitle")}
        >
          <WizardChoiceCard
            selected={wantsWebhook === true}
            icon={WebhookSceneIcon}
            label={t("integrationWizardWebhookYes")}
            description={t("integrationWizardWebhookYesDesc")}
            onSelect={() => setWantsWebhook(true)}
          />
          <WizardChoiceCard
            selected={wantsWebhook === false}
            icon={ClockSceneIcon}
            label={t("integrationWizardWebhookNo")}
            description={t("integrationWizardWebhookNoDesc")}
            onSelect={() => setWantsWebhook(false)}
          />
        </div>
      ),
    },

    ...webhookSteps,

    // The key exists: going back would not take it back, and it does not come back
    // jamais.
    done: {
      id: "done",
      title: t("integrationCreatedTitle"),
      subtitle: t("integrationKeyNotice"),
      lockBack: true,
      submitLabel: t("integrationKeyDone"),
      content: (
        <div className="flex flex-col gap-3 text-left">
          <div className="flex items-center gap-2 rounded-2xl border border-primary/25 bg-primary/5 p-4">
            <code className="min-w-0 flex-1 overflow-x-auto rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs whitespace-nowrap">
              {createdEnvLine}
            </code>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("copyKey")}
              onClick={async () => {
                if (!createdEnvLine) return;
                if (!(await keyCopy.copy(createdEnvLine))) toast.error(tCommon("copyFailed"));
              }}
            >
              <CopyStateIcon copied={keyCopy.copied} checkClassName="text-emerald-500" />
            </Button>
            {/* Inside the dialog: the modal hides the toaster from screen readers. */}
            <CopyStatus state={keyCopy.state} copiedLabel={t("keyCopied")} failedLabel={tCommon("copyFailed")} />
          </div>

          {/* The prompt: what transforms a key into written integration. He
              missing when his generation failed — the key is there. */}
          {prompt && (
            <>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("integrationWizardPromptDesc")}
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-center gap-2"
                onClick={() => void copyPrompt()}
              >
                {copied ? (
                  <HugeiconsIcon icon={CheckIcon} className="size-4 text-emerald-500" />
                ) : (
                  <PromptActionIcon />
                )}
                {promptLabel(t("feedbackWizardCopy"))}
              </Button>
            </>
          )}
        </div>
      ),
    },
  };

  // The question of the webhook does not arise from a feedback key: it does not create
  // ticket, there would be nothing to deliver — what she leaves lives on the board.
  // For a ticket key, the three screens only exist if you answered yes:
  // the route lengthens at the time of the response, under the eyes of
  // the user, and it is the stepper which shows what it engages.
  const order: CreateStepId[] = [
    "kind",
    "name",
    "placement",
    ...(kind === "issues"
      ? ([
          "webhookChoice",
          ...(wantsWebhook
            ? (["webhookUrl", "webhookEvents", "webhookScope"] as const)
            : []),
        ] as const)
      : []),
    "done",
  ];
  const steps = order.map((id) => stepDefs[id]);
  // The last configuration screen creates: this is the one marked “Create”.
  const lastConfigId = order[order.length - 2];
  steps[order.length - 2] = {
    ...steps[order.length - 2],
    submitLabel: tCommon("create"),
  };

  return (
    <WizardDialog
      open={open}
      onOpenChange={handleOpenChange}
      label={t("newIntegration")}
      steps={steps}
      stepIndex={stepIndex}
      onStepIndexChange={setStepIndex}
      submitting={creating}
      onSubmit={(id) => {
        if (id === "done") handleOpenChange(false);
        else if (id === lastConfigId) void finish();
        else setStepIndex((i) => i + 1);
      }}
    />
  );
}
