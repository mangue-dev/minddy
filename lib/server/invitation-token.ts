import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { displayName } from "@/lib/display-name";
import { decodeProjectName } from "@/lib/server/project-content";
import { publicProjectIconRoute } from "@/lib/server/project-icon-content";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import type { InvitationPreview } from "@/lib/types";
import {
  decryptInvitationEmail,
  legacyInvitationEmailColumns,
  missingInvitationEncryptionSchema,
  type InvitationEmailColumns,
} from "@/lib/server/encryption/invitation-email";
import { digestInvitationToken } from "@/lib/server/encryption/invitation-token-digest";

/**
 * What the `?invite=<token>` of an invitation email link allows to say
 * on the connection screen (MIN-197): who invites, on what project, and to what
 * address — enough to fill in the banner and pre-fill the email field.
 *
 * Reading in service key, necessarily: the guest does not yet have a session, and
 * would not have access to the project anyway.
 *
 * **The token does not open anything.** It does not connect anyone, does not give access to anything, does not
 * only display three strings. The connection to the account takes place elsewhere and
 * on something else: the VERIFIED email of the session
 * (`attachPendingInvitations`). A token lying around is therefore only worth what it
 * shows — and it only went to the address concerned.
 */

/** `null` if the token is unknown, already responded to, or expired — never an error:
 an expired link just makes the login screen plain. */
export async function resolveInvitationToken(
  token: string
): Promise<InvitationPreview | null> {
  const found = await findInvitationByToken(token);
  return found && {
    projectName: found.projectName,
    projectOrb: {
      seed: found.projectOrb.seed,
      iconUrl: publicProjectIconRoute(found.projectOrb.iconUrl, token.trim(), "invitation"),
    },
    inviterName: found.inviterName,
    invitedEmail: found.invitedEmail,
  };
}

/**
 * The invitation behind a token, with the ids the server needs to answer it
 * for a signed-in person (`/invitations/<token>`). Never sent to a browser:
 * the preview above is what the token shows.
 */
export interface InvitationByToken extends InvitationPreview {
  invitationId: string;
  projectId: string;
}

export async function findInvitationByToken(
  token: string
): Promise<InvitationByToken | null> {
  const normalized = token.trim();
  if (!normalized || normalized.length > 128) return null;

  const service = getServiceClient();
  const lookup = (storedToken: string, encrypted: boolean) => {
    const query = service
      .from("project_invitations")
      .select("id, project_id, invited_email, invited_email_ciphertext, invited_email_blind_index, encryption_version, invited_by, expires_at, projects(id, name, orb_seed, icon_url, encrypted_content, encryption_version, deleted_at)")
      .eq("token", storedToken)
      .eq("status", "pending");
    return encrypted
      ? query.gt("encryption_version", 0).maybeSingle()
      : query.eq("encryption_version", 0).maybeSingle();
  };
  const encryptedResult = await lookup(digestInvitationToken(normalized), true);
  const legacyLookup = async () => {
    const legacy = await service
      .from("project_invitations")
      .select("id, project_id, invited_email, invited_by, expires_at, projects(id, name, orb_seed, icon_url, encrypted_content, encryption_version, deleted_at)")
      .eq("token", normalized)
      .eq("status", "pending")
      .maybeSingle();
    return { ...legacy, data: legacy.data && legacyInvitationEmailColumns(legacy.data) };
  };
  const versionedLegacy = !encryptedResult.data && !encryptedResult.error
    ? await lookup(normalized, false)
    : null;
  const { data, error } = missingInvitationEncryptionSchema(encryptedResult.error) ||
    missingInvitationEncryptionSchema(versionedLegacy?.error ?? null)
    ? await legacyLookup()
    : encryptedResult.data || encryptedResult.error
      ? encryptedResult
      : versionedLegacy!;

  if (error) {
    console.error("[invitation-token] lookup failed:", error.message);
    return null;
  }
  if (!data) return null;
  if (data.expires_at && Date.parse(data.expires_at as string) <= Date.now()) {
    return null;
  }

  const inviterId = data.invited_by as string;
  const inviters = await fetchAuthUsersById(service, [inviterId]);
  // PostgREST makes the embed to-one as an object, but the generic typing of the
  // client sometimes gives it in a table — we accept both.
  const projectEmbed = data.projects as
    | { id?: string; name?: string | null; orb_seed?: string | null; icon_url?: string | null;
        encrypted_content?: string | null; encryption_version?: number; deleted_at?: string | null }
    | Array<{ id?: string; name?: string | null; orb_seed?: string | null; icon_url?: string | null;
        encrypted_content?: string | null; encryption_version?: number;
        deleted_at?: string | null }>
    | null;
  const project = Array.isArray(projectEmbed) ? projectEmbed[0] : projectEmbed;
  // Without the project name, the banner would not say anything: we do not
  // display one. A project in the trash cannot be joined (MIN-1106).
  if (!project || project.deleted_at) return null;
  const projectName = await decodeProjectName(project);

  let invitedEmail: string;
  try {
    invitedEmail = await decryptInvitationEmail(data as InvitationEmailColumns & {
      id: string;
      project_id: string;
    }, { actorId: null, reason: "invitation_preview" });
  } catch (error) {
    console.error("[invitation-token] email decrypt failed:", error);
    return null;
  }

  return {
    invitationId: data.id as string,
    projectId: data.project_id as string,
    projectName,
    // The stored reference: `resolveInvitationToken` adds the token to it.
    projectOrb: {
      seed: projectOrbSeed({ id: data.project_id as string, orb_seed: project.orb_seed ?? null }),
      iconUrl: project.icon_url ?? null,
    },
    inviterName: displayName(toNamed(inviters.get(inviterId)), ""),
    invitedEmail,
  };
}

/**
 * The project of an invitation this account already accepted through the
 * same token (MIN-1105). The email link's page accepts on its first render;
 * a second render (a reload, the back button, or the router replaying the
 * address after a redirect) then finds nothing pending, and must open the
 * project rather than call the link invalid.
 */
export async function acceptedInvitationProject(
  token: string,
  userId: string,
): Promise<string | null> {
  const normalized = token.trim();
  if (!normalized || normalized.length > 128) return null;
  const { data, error } = await getServiceClient()
    .from("project_invitations")
    .select("project_id")
    .in("token", [digestInvitationToken(normalized), normalized])
    .eq("status", "accepted")
    .eq("invited_user_id", userId)
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("[invitation-token] accepted lookup failed:", error.message);
    return null;
  }
  return (data?.project_id as string | undefined) ?? null;
}
