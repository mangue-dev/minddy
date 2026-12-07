import { withEventActor } from "@/lib/server/supabase-fetch";
import { MaintenanceRunner } from "@/lib/server/encryption/maintenance-runner";
import { maintenanceDiagnostics } from "@/lib/server/encryption/maintenance-diagnostics";
import { backfillCommentsBatch } from "@/lib/server/encryption/comment-backfill";
import { backfillObjectivesBatch } from "@/lib/server/encryption/objective-backfill";
import { backfillCategoriesBatch } from "@/lib/server/encryption/category-backfill";
import { backfillProjectDraftsBatch } from "@/lib/server/encryption/project-draft-backfill";
import { backfillFeedbackPostsBatch } from "@/lib/server/encryption/feedback-post-backfill";
import { backfillIssuesBatch } from "@/lib/server/encryption/issue-backfill";
import { backfillGithubIssueMetadataBatch } from "@/lib/server/encryption/github-issue-metadata-backfill";
import { backfillGithubCommentUrlsBatch } from "@/lib/server/encryption/github-comment-url-backfill";
import { backfillPullRequestUrlsBatch } from
  "@/lib/server/encryption/pull-request-url-backfill";
import { backfillIssueCodeWorkBatch } from
  "@/lib/server/encryption/issue-code-work-backfill";
import { backfillPullRequestContentBatch } from
  "@/lib/server/encryption/pull-request-content-backfill";
import { backfillPrCommentEditsBatch } from
  "@/lib/server/encryption/pr-comment-edit-backfill";
import { backfillForgeRelayDeliveriesBatch } from
  "@/lib/server/encryption/forge-relay-delivery-backfill";
import { scrubForgeRelayAuditBatch } from
  "@/lib/server/encryption/forge-relay-audit-backfill";
import { backfillAttachmentObjectsBatch } from
  "@/lib/server/encryption/attachment-object-backfill";
import { backfillForgeAttachmentsBatch } from
  "@/lib/server/encryption/forge-attachment-backfill";
import { rotateForgeAttachmentsBatch } from
  "@/lib/server/encryption/forge-attachment-rotation";
import { backfillAttachmentMetadataBatch } from
  "@/lib/server/encryption/attachment-metadata-backfill";
import { backfillFeedbackIdentityBatch } from
  "@/lib/server/encryption/feedback-identity-backfill";
import { backfillShareTokensBatch } from
  "@/lib/server/encryption/share-token-backfill";
import { backfillNumoSurfaceDestinationsBatch } from
  "@/lib/server/encryption/numo-surface-destination-backfill";
import { backfillFeedbackSsoBatch } from
  "@/lib/server/encryption/feedback-sso-backfill";
import { backfillForgeMentionKeysBatch } from
  "@/lib/server/encryption/forge-mention-backfill";
import { backfillNumoActivityBatch } from
  "@/lib/server/encryption/numo-activity-backfill";
import { backfillProviderResourcesBatch } from
  "@/lib/server/encryption/provider-resource-backfill";
import { backfillAppConfigBatch } from
  "@/lib/server/encryption/app-config-backfill";
import { backfillFeedbackMergeBatch } from
  "@/lib/server/encryption/feedback-merge-backfill";
import { backfillNumoTurnIntentsBatch } from
  "@/lib/server/encryption/numo-turn-intent-backfill";
import { backfillNumoConversationTitlesBatch } from
  "@/lib/server/encryption/numo-conversation-title-backfill";
import { backfillNumoUserMessagesBatch } from
  "@/lib/server/encryption/numo-user-message-backfill";
import { backfillNumoFinalContentBatch } from
  "@/lib/server/encryption/numo-final-content-backfill";
import { backfillNumoErrorsBatch } from
  "@/lib/server/encryption/numo-error-backfill";
import { backfillNumoToolContentBatch } from
  "@/lib/server/encryption/numo-tool-content-backfill";
import { backfillForgeRepositoryNamesBatch } from
  "@/lib/server/encryption/forge-repository-name-backfill";
import { backfillForgeDefaultBranchesBatch } from
  "@/lib/server/encryption/forge-default-branch-backfill";
import { backfillProjectIconsBatch } from
  "@/lib/server/encryption/project-icon-backfill";
import { backfillViewContentBatch } from
  "@/lib/server/encryption/view-content-backfill";
import { backfillAgentRoutineContentBatch } from
  "@/lib/server/encryption/agent-routine-content-backfill";
import { backfillProjectContentBatch } from
  "@/lib/server/encryption/project-content-backfill";
import { backfillPageContentBatch } from
  "@/lib/server/encryption/page-content-backfill";
import { backfillUserAiKeysBatch } from
  "@/lib/server/encryption/user-ai-key-backfill";
import { backfillRelayInstancesBatch } from
  "@/lib/server/encryption/forge-relay-instance-backfill";
import { backfillProjectWebhookSecretsBatch } from
  "@/lib/server/encryption/project-webhook-secret-backfill";
import { backfillRelayProvisioningBatch } from
  "@/lib/server/encryption/forge-relay-provisioning-backfill";
import { backfillRelayUserDeliveriesBatch } from
  "@/lib/server/encryption/forge-relay-user-delivery-backfill";
import { backfillForgeOAuthConnectionsBatch,
  backfillForgeOAuthIdentitiesBatch } from
  "@/lib/server/encryption/forge-oauth-token-backfill";
import { backfillMcpConnectionsBatch, backfillMcpAttemptsBatch } from
  "@/lib/server/encryption/personal-mcp-backfill";
import { backfillAppTabsBatch } from
  "@/lib/server/encryption/app-tab-backfill";
import { backfillAiDecisionEvaluationsBatch } from
  "@/lib/server/encryption/ai-decision-evaluation-backfill";
import { scrubStripeWebhookPayloadsBatch } from
  "@/lib/server/encryption/stripe-webhook-payload-scrub";
import { backfillBillingIdentityBatch } from
  "@/lib/server/encryption/billing-identity-backfill";
import { backfillOAuthClientsBatch } from
  "@/lib/server/encryption/oauth-client-backfill";
import { backfillOAuthCodesBatch } from
  "@/lib/server/encryption/oauth-code-backfill";
import { backfillApiKeysBatch } from
  "@/lib/server/encryption/api-key-backfill";
import { backfillIntegrationsBatch } from
  "@/lib/server/encryption/integration-backfill";
import { backfillPushBatch } from "@/lib/server/encryption/push-backfill";
import { purgeClearRichDocuments } from "@/lib/server/rich-documents";
import { backfillHistoryBatch } from "@/lib/server/encryption/history-backfill";
import { NextResponse, type NextRequest } from "next/server";

import { verifyCronSecret } from "@/lib/server/cron-auth";
import { backfillInvitationEmailsBatch } from "@/lib/server/encryption/invitation-backfill";
import { rotateDueContentKeys } from "@/lib/server/encryption/rotation";
import { isContentEncryptionEnabled } from "@/lib/server/encryption/content-config";
import { backfillScratchpadsBatch } from "@/lib/server/encryption/scratchpad-backfill";
import { backfillStatEventsBatch } from "@/lib/server/encryption/stat-events-backfill";
import {
  isInvitationEncryptionConfigured,
} from "@/lib/server/encryption/invitation-email";

export const maxDuration = 60;

const START_BY_MS = 35_000;

/**
 * A bounded pass; the next hourly run resumes any remaining legacy rows.
 * Re-sealing rewrites rows without changing what they say, so its journal
 * events are maintenance: background Numo never batches them (MIN-926).
 */
export function GET(request: NextRequest) {
  return withEventActor({ kind: "maintenance" }, () => runMaintenance(request));
}

async function runMaintenance(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const contentEnabled = isContentEncryptionEnabled();
  if (!contentEnabled) {
    return NextResponse.json({ skipped: true });
  }
  if (!isInvitationEncryptionConfigured()) {
    return NextResponse.json({ error: "encryption_not_configured" }, { status: 503 });
  }
  try {
    // No domain starts after START_BY_MS: the rest of the 50 s budget lets the
    // passes already running finish, and the next hourly run takes the others.
    const startBy = Date.now() + START_BY_MS;
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)]);
    const rotationRunner = new MaintenanceRunner(signal, 1);
    const rotationPass = rotationRunner.schedule(() => rotateDueContentKeys(20, Date.now(), signal));
    await rotationRunner.run();
    // Key rotation runs first and has no start deadline: it always settles.
    const rotation = (await rotationPass) ?? { scanned: 0, advanced: 0, failed: 0 };
    const runner = new MaintenanceRunner(signal, 3, startBy);
    const maintenancePass = <T,>(work: () => Promise<T>) => runner.schedule(work);
    const bundlePass = <T,>(work: () => Promise<T>) => runner.schedule(work, true);
    const passes = [
      contentEnabled ? maintenancePass(() => backfillInvitationEmailsBatch(100, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillScratchpadsBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillStatEventsBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillHistoryBatch("issue_events", 50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillHistoryBatch("page_versions", 50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillCommentsBatch("comments", 50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillCommentsBatch("page_comments", 50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillObjectivesBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillCategoriesBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillProjectDraftsBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillFeedbackPostsBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillIssuesBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillGithubIssueMetadataBatch(20, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillGithubCommentUrlsBatch(20, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillPullRequestUrlsBatch(20, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillPullRequestContentBatch(20, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillPrCommentEditsBatch(20, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillForgeRelayDeliveriesBatch(20, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => scrubForgeRelayAuditBatch(100, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillAttachmentObjectsBatch(10, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillAttachmentMetadataBatch("attachments", 30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillAttachmentMetadataBatch("page_files", 30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillFeedbackIdentityBatch("feedback_users", 30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillFeedbackIdentityBatch("feedback_otp_codes", 30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillShareTokensBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? bundlePass(() => backfillNumoSurfaceDestinationsBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillFeedbackSsoBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillForgeMentionKeysBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? bundlePass(() => backfillNumoActivityBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillProviderResourcesBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillAppConfigBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillFeedbackMergeBatch(50, signal)) : Promise.resolve(null),
      contentEnabled ? bundlePass(() => backfillNumoTurnIntentsBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? bundlePass(() => backfillNumoConversationTitlesBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? bundlePass(() => backfillNumoUserMessagesBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? bundlePass(() => backfillNumoFinalContentBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? bundlePass(() => backfillNumoErrorsBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? bundlePass(() => backfillNumoToolContentBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillForgeRepositoryNamesBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillForgeDefaultBranchesBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillProjectIconsBatch(10, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillViewContentBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? bundlePass(() => backfillAgentRoutineContentBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillProjectContentBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillPageContentBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillUserAiKeysBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillRelayInstancesBatch(20, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillProjectWebhookSecretsBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillRelayProvisioningBatch(signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillRelayUserDeliveriesBatch(30, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillForgeOAuthConnectionsBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillForgeOAuthIdentitiesBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillMcpConnectionsBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillMcpAttemptsBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillAppTabsBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillAiDecisionEvaluationsBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => scrubStripeWebhookPayloadsBatch(100, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillBillingIdentityBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillOAuthClientsBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillOAuthCodesBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillApiKeysBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillIntegrationsBatch(25, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillPushBatch(25, signal)) : Promise.resolve(null),
      maintenancePass(() => backfillForgeAttachmentsBatch(10, signal)),
      maintenancePass(() => rotateForgeAttachmentsBatch(10, signal)),
      // Editor documents (MIN-728) are not re-encoded: a clear one under a
      // parent encrypted since is deleted, and rebuilt from the Markdown.
      maintenancePass(() => purgeClearRichDocuments(200)),
      // Appended: the outcomes below are read by position.
      contentEnabled ? maintenancePass(() => backfillIssueCodeWorkBatch("issue_commits", 20, signal)) : Promise.resolve(null),
      contentEnabled ? maintenancePass(() => backfillIssueCodeWorkBatch("issue_branches", 20, signal)) : Promise.resolve(null),
    ] as const;
    await runner.run();
    const outcomes = await Promise.allSettled(passes);
    const invitation = outcomes[0];
    const scratchpad = outcomes[1];
    const statistics = outcomes[2];
    const activity = outcomes[3];
    const pageVersions = outcomes[4];
    const comments = outcomes[5];
    const pageComments = outcomes[6];
    const objectives = outcomes[7];
    const categories = outcomes[8];
    const projectDrafts = outcomes[9];
    const feedbackPosts = outcomes[10];
    const issues = outcomes[11];
    const issueSidecar = outcomes[12];
    const githubCommentUrls = outcomes[13];
    const pullRequestUrls = outcomes[14];
    const pullRequestContent = outcomes[15];
    const prCommentEdits = outcomes[16];
    const forgeRelayDeliveries = outcomes[17];
    const forgeRelayAudit = outcomes[18];
    const attachmentObjects = outcomes[19];
    const attachmentMetadata = outcomes[20];
    const pageFileMetadata = outcomes[21];
    const feedbackUsers = outcomes[22];
    const feedbackOtp = outcomes[23];
    const shareTokens = outcomes[24];
    const numoSurfaces = outcomes[25];
    const feedbackSso = outcomes[26];
    const forgeMention = outcomes[27];
    const numoActivity = outcomes[28];
    const providerResources = outcomes[29];
    const appConfig = outcomes[30];
    const feedbackMerge = outcomes[31];
    const numoTurnIntents = outcomes[32];
    const numoConversationTitles = outcomes[33];
    const numoUserMessages = outcomes[34];
    const numoFinalContent = outcomes[35];
    const numoErrors = outcomes[36];
    const numoToolContent = outcomes[37];
    const forgeRepositoryNames = outcomes[38];
    const forgeDefaultBranches = outcomes[39];
    const projectIcons = outcomes[40];
    const viewContent = outcomes[41];
    const agentRoutines = outcomes[42];
    const projectContent = outcomes[43];
    const pageContent = outcomes[44];
    const userAiKeys = outcomes[45];
    const relayInstances = outcomes[46];
    const projectWebhookSecrets = outcomes[47];
    const relayProvisioning = outcomes[48];
    const relayUserDeliveries = outcomes[49];
    const forgeOAuthConnections = outcomes[50];
    const forgeOAuthIdentities = outcomes[51];
    const mcpConnections = outcomes[52];
    const mcpAttempts = outcomes[53];
    const appTabs = outcomes[54];
    const aiDecisionEvaluations = outcomes[55];
    const stripeWebhookPayloads = outcomes[56];
    const billingIdentity = outcomes[57];
    const oauthClients = outcomes[58];
    const oauthCodes = outcomes[59];
    const apiKeys = outcomes[60];
    const integrations = outcomes[61];
    const push = outcomes[62];
    const forgeAttachments = outcomes[63].status === "fulfilled"
      ? outcomes[63].value : { scanned: 0, migrated: 0, failed: 1 };
    const forgeAttachmentRotation = outcomes[64].status === "fulfilled"
      ? outcomes[64].value : { scanned: 0, rotated: 0, failed: 1 };
    const richDocuments = outcomes[65].status === "fulfilled"
      ? outcomes[65].value : { removed: 0, failed: true };
    const issueCommits = outcomes[66];
    const issueBranches = outcomes[67];
    const failed = outcomes.some((outcome) => outcome.status === "rejected") || rotation.failed > 0 ||
      (forgeAttachments?.failed ?? 0) > 0 ||
      (forgeAttachmentRotation?.failed ?? 0) > 0 ||
      (scratchpad.status === "fulfilled" && scratchpad.value !== null &&
        (scratchpad.value.failed > 0 || scratchpad.value.interrupted)) ||
      (statistics.status === "fulfilled" && statistics.value !== null &&
        (statistics.value.failed > 0 || statistics.value.interrupted)) ||
      [activity, pageVersions, comments, pageComments, objectives, categories, projectDrafts, feedbackPosts, issues, issueSidecar, githubCommentUrls, pullRequestUrls, pullRequestContent, prCommentEdits, forgeRelayDeliveries, forgeRelayAudit, attachmentObjects, attachmentMetadata, pageFileMetadata, feedbackUsers, feedbackOtp, shareTokens, numoSurfaces, feedbackSso, forgeMention, numoActivity, providerResources, appConfig, feedbackMerge, numoTurnIntents, numoConversationTitles, numoUserMessages, numoFinalContent, numoErrors, numoToolContent, forgeRepositoryNames, forgeDefaultBranches, projectIcons, viewContent, agentRoutines, projectContent, pageContent, userAiKeys, relayInstances, projectWebhookSecrets, relayProvisioning, relayUserDeliveries, forgeOAuthConnections, forgeOAuthIdentities, mcpConnections, mcpAttempts, appTabs, aiDecisionEvaluations, stripeWebhookPayloads, billingIdentity, oauthClients, oauthCodes, apiKeys, integrations, push, issueCommits, issueBranches].some((outcome) => outcome.status === "fulfilled" && outcome.value !== null &&
        (outcome.value.failed > 0 || outcome.value.interrupted));
    const result = {
      ...(invitation.status === "fulfilled" ? invitation.value : { invitation_failed: true }),
      rotation,
      ...(forgeAttachments ? { forge_attachments: forgeAttachments } : {}),
      ...(forgeAttachmentRotation ? { forge_attachment_rotation: forgeAttachmentRotation } : {}),
      rich_documents: richDocuments,
      ...(contentEnabled ? {
        comments: comments.status === "fulfilled" ? comments.value : { failed: true },
        page_comments: pageComments.status === "fulfilled" ? pageComments.value : { failed: true },
        activity: activity.status === "fulfilled" ? activity.value : { failed: true },
        page_versions: pageVersions.status === "fulfilled" ? pageVersions.value : { failed: true },
        objectives: objectives.status === "fulfilled" ? objectives.value : { failed: true },
        categories: categories.status === "fulfilled" ? categories.value : { failed: true },
        project_drafts: projectDrafts.status === "fulfilled" ? projectDrafts.value : { failed: true },
        feedback_posts: feedbackPosts.status === "fulfilled" ? feedbackPosts.value : { failed: true },
        ...(contentEnabled ? { issues: issues.status === "fulfilled" ? issues.value : { failed: true } } : {}),
        ...(contentEnabled ? { github_issue_metadata: issueSidecar.status === "fulfilled" ? issueSidecar.value : { failed: true } } : {}),
        ...(contentEnabled ? { github_comment_urls: githubCommentUrls.status === "fulfilled" ? githubCommentUrls.value : { failed: true } } : {}),
        ...(contentEnabled ? { pull_request_urls: pullRequestUrls.status === "fulfilled" ? pullRequestUrls.value : { failed: true } } : {}),
        ...(contentEnabled ? { pull_request_content: pullRequestContent.status === "fulfilled" ? pullRequestContent.value : { failed: true } } : {}),
        ...(contentEnabled ? { issue_commits: issueCommits.status === "fulfilled" ? issueCommits.value : { failed: true } } : {}),
        ...(contentEnabled ? { issue_branches: issueBranches.status === "fulfilled" ? issueBranches.value : { failed: true } } : {}),
        ...(contentEnabled ? { pr_comment_edits: prCommentEdits.status === "fulfilled" ? prCommentEdits.value : { failed: true } } : {}),
        ...(contentEnabled ? { forge_relay_deliveries: forgeRelayDeliveries.status === "fulfilled" ? forgeRelayDeliveries.value : { failed: true } } : {}),
        ...(contentEnabled ? { forge_relay_audit: forgeRelayAudit.status === "fulfilled" ? forgeRelayAudit.value : { failed: true } } : {}),
        ...(contentEnabled ? { attachment_objects: attachmentObjects.status === "fulfilled" ? attachmentObjects.value : { failed: true } } : {}),
        ...(contentEnabled ? {
          attachment_metadata: attachmentMetadata.status === "fulfilled" ? attachmentMetadata.value : { failed: true },
          page_file_metadata: pageFileMetadata.status === "fulfilled" ? pageFileMetadata.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          feedback_users: feedbackUsers.status === "fulfilled" ? feedbackUsers.value : { failed: true },
          feedback_otp: feedbackOtp.status === "fulfilled" ? feedbackOtp.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          share_tokens: shareTokens.status === "fulfilled" ? shareTokens.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          numo_surface_destinations: numoSurfaces.status === "fulfilled" ? numoSurfaces.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          feedback_sso: feedbackSso.status === "fulfilled" ? feedbackSso.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          forge_mention_keys: forgeMention.status === "fulfilled" ? forgeMention.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          numo_activity: numoActivity.status === "fulfilled" ? numoActivity.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          provider_resources: providerResources.status === "fulfilled" ? providerResources.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          app_config: appConfig.status === "fulfilled" ? appConfig.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          feedback_merge: feedbackMerge.status === "fulfilled" ? feedbackMerge.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          numo_turn_intents: numoTurnIntents.status === "fulfilled" ? numoTurnIntents.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          numo_conversation_titles: numoConversationTitles.status === "fulfilled"
            ? numoConversationTitles.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          numo_user_messages: numoUserMessages.status === "fulfilled"
            ? numoUserMessages.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          numo_final_content: numoFinalContent.status === "fulfilled"
            ? numoFinalContent.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          numo_errors: numoErrors.status === "fulfilled"
            ? numoErrors.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          numo_tool_content: numoToolContent.status === "fulfilled"
            ? numoToolContent.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          forge_repository_names: forgeRepositoryNames.status === "fulfilled"
            ? forgeRepositoryNames.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          forge_default_branches: forgeDefaultBranches.status === "fulfilled"
            ? forgeDefaultBranches.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          project_icons: projectIcons.status === "fulfilled"
            ? projectIcons.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          view_content: viewContent.status === "fulfilled"
            ? viewContent.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          agent_routines: agentRoutines.status === "fulfilled"
            ? agentRoutines.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          project_content: projectContent.status === "fulfilled"
            ? projectContent.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          page_content: pageContent.status === "fulfilled"
            ? pageContent.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          user_ai_keys: userAiKeys.status === "fulfilled"
            ? userAiKeys.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          relay_instances: relayInstances.status === "fulfilled"
            ? relayInstances.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          project_webhook_secrets: projectWebhookSecrets.status === "fulfilled"
            ? projectWebhookSecrets.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          relay_provisioning: relayProvisioning.status === "fulfilled"
            ? relayProvisioning.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          relay_user_deliveries: relayUserDeliveries.status === "fulfilled"
            ? relayUserDeliveries.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          forge_oauth_connections: forgeOAuthConnections.status === "fulfilled"
            ? forgeOAuthConnections.value : { failed: true },
          forge_oauth_identities: forgeOAuthIdentities.status === "fulfilled"
            ? forgeOAuthIdentities.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          mcp_connections: mcpConnections.status === "fulfilled"
            ? mcpConnections.value : { failed: true },
          mcp_attempts: mcpAttempts.status === "fulfilled"
            ? mcpAttempts.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          app_tabs: appTabs.status === "fulfilled" ? appTabs.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          ai_decision_evaluations: aiDecisionEvaluations.status === "fulfilled"
            ? aiDecisionEvaluations.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          stripe_webhook_payloads: stripeWebhookPayloads.status === "fulfilled"
            ? stripeWebhookPayloads.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
        } : {}),
        ...(contentEnabled ? {
          billing_identity: billingIdentity.status === "fulfilled"
            ? billingIdentity.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          oauth_clients: oauthClients.status === "fulfilled"
            ? oauthClients.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          oauth_codes: oauthCodes.status === "fulfilled"
            ? oauthCodes.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          api_keys: apiKeys.status === "fulfilled"
            ? apiKeys.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          integrations: integrations.status === "fulfilled"
            ? integrations.value : { failed: true },
        } : {}),
        ...(contentEnabled ? {
          push_subscriptions: push.status === "fulfilled"
            ? push.value : { failed: true },
        } : {}),
      } : {}),
      ...(contentEnabled ? { scratchpads: scratchpad.status === "fulfilled" ? scratchpad.value : { failed: true } } : {}),
      ...(contentEnabled ? { statistics: statistics.status === "fulfilled" ? statistics.value : { failed: true } } : {}),
    };
    if (failed) console.error("[encryption-maintenance] incomplete batch", maintenanceDiagnostics(result, signal));
    return NextResponse.json(result, { status: failed ? 503 : 200 });
  } catch {
    console.error("[encryption-maintenance] batch failed");
    return NextResponse.json({ error: "backfill_failed" }, { status: 500 });
  }
}
