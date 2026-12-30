import "server-only";

import type { Locale } from "@/i18n/config";
import { projectPath } from "@/lib/app-urls";
import { mapCsvToIssues } from "@/lib/import/parse";
import { MAX_IMPORT_CSV_BYTES, MAX_IMPORT_ISSUES } from "@/lib/import/types";
import { isValidKey, PROJECT_KEY_MAX, PROJECT_KEY_MIN, suggestKeyFromName } from "@/lib/project-key";
import { getRepoProvider, type RepoProviderId } from "@/lib/repo-providers";
import { parseRepositoryReference } from "@/lib/repository-reference";
import { hasAi } from "@/lib/server/ai-availability";
import type { WriteSource } from "@/lib/server/analytics-source";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import { linkFolderOnMachine, type LinkFolderResult } from "@/lib/server/code-sessions/machine-requests";
import { createProjectForOwner } from "@/lib/server/create-project";
import { locateDocumentImage } from "@/lib/server/document-images";
import { canUseSmartAssign, ensureIssueLimit } from "@/lib/server/entitlements";
import { FaviconError } from "@/lib/server/favicon";
import {
  bindRepositoryToProject,
  findAccessibleRepository,
  linkRepositoryByReference,
  listAccessibleRepositories,
  type AccessibleRepository,
  type LinkRepositoryResult,
} from "@/lib/server/git/project-repository";
import { getProjectLinks, unlinkRepository } from "@/lib/server/git/repo-links";
import { readIconImage } from "@/lib/server/icon-image";
import { importCsvIntoProject, type ImportCsvResult } from "@/lib/server/import-csv";
import { isPlanLimitError, type PlanLimitError } from "@/lib/server/plan-limit-error";
import { clearProjectIcon, importProjectIcon, storeProjectIcon } from "@/lib/server/project-icon";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import type { ProjectGitLink } from "@/lib/types";

/**
 * Creating a project, linking its repository or its folder and changing its
 * icon, as Numo and the MCP do it the same way (MIN-1309, MIN-1382). Each
 * refusal carries a stable code and one sentence that names no tool of either
 * surface; each surface parses its own arguments and adds its own envelope.
 */

export interface AgentProjectFailure {
  ok: false;
  code: string;
  message: string;
  /** What the agent acts on, such as the repositories linked. */
  details?: Record<string, unknown>;
}

const refused = (code: string, message: string, details?: Record<string, unknown>): AgentProjectFailure =>
  ({ ok: false, code, message, ...(details ? { details } : {}) });

const rateLimited = (seconds: number) => refused("rate_limited", `Too many attempts. Try again in ${Math.max(1, seconds)} s.`);

function planLimitFailure(error: PlanLimitError): AgentProjectFailure {
  const limit = error.params?.limit;
  return refused(error.code, error.code === "project_limit_reached"
    ? `The user's plan holds ${limit} projects at most, and they are all used. Tell the user; do not retry.`
    : `The user's plan holds ${limit} issues per project at most, and this file has more. Tell the user; do not retry.`);
}

/* ── Repositories ─────────────────────────────────────────────────────── */

/** Where the person connects an account or widens what it lets minddy see. */
const gitSettingsUrl = () => `${canonicalAppOrigin()}/settings?tab=git`;

const forgeName = (provider: RepoProviderId | null) => provider ? getRepoProvider(provider).displayName : "GitHub or GitLab";

function repositoryFailure(result: Exclude<LinkRepositoryResult, { ok: true }>): AgentProjectFailure {
  switch (result.reason) {
    case "rate_limited":
      return rateLimited(result.retryAfter);
    case "invalid_reference":
      return refused("invalid_repository",
        "This is not a GitHub or GitLab repository. Pass its address (https://github.com/owner/name) or its full name (owner/name).");
    case "not_connected":
      return refused("git_not_connected",
        `The user has no ${forgeName(result.provider)} account connected to minddy, and only they can connect one. ` +
        "Give them the settings_url, then try again once it is done.", { settings_url: gitSettingsUrl() });
    case "not_accessible":
    case "repoNotFound":
      return refused("repository_not_found",
        "No connected account lets minddy see this repository. Check its name; if it is right, the user has to give minddy access to it on GitHub or GitLab, or connect the account that owns it (settings_url).",
        { settings_url: gitSettingsUrl() });
    case "unreadable":
      return refused("git_account_unreadable",
        "minddy could not read the repositories of a connected account, so it cannot tell whether this one is there. Try again; if it still fails, the user has to reconnect the account (settings_url).",
        { settings_url: gitSettingsUrl() });
    case "ambiguous":
      return refused("ambiguous_repository", "GitHub and GitLab both have a repository with this name. Pass its address.");
    case "connectionNotFound":
      return refused("git_not_connected", "The connected account is gone. The user has to connect it again (settings_url).",
        { settings_url: gitSettingsUrl() });
    case "repoNameConflict":
      return refused("repository_name_conflict", "A different repository with this name is already linked, to this project or another.");
    case "forge":
      return refused("git_provider_error", "GitHub or GitLab did not answer as expected. Try again later.");
    case "database":
      return refused("database_error", "Could not link the repository.");
  }
}

export interface AgentRepository {
  provider: RepoProviderId;
  name: string | null;
  default_branch: string | null;
}

const linkView = (link: ProjectGitLink): AgentRepository =>
  ({ provider: link.provider, name: link.repo_full_name, default_branch: link.default_branch });

/** Repositories one call lists; `query` narrows a longer list. */
const MAX_LISTED_REPOSITORIES = 100;

/** The repositories the person's connected accounts let minddy link. */
export async function listRepositoriesForAgent(userId: string, query: string | null): Promise<
  | { ok: true; repositories: AgentRepository[]; total: number; connected: RepoProviderId[];
      unreadable_accounts?: Array<{ provider: RepoProviderId; account: string | null }>; settings_url: string }
  | AgentProjectFailure
> {
  const listed = await listAccessibleRepositories(userId);
  if (!listed.ok) return repositoryFailure(listed);
  const words = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const matching = listed.repositories
    .filter((repo) => words.every((word) => repo.fullName.toLowerCase().includes(word)))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
  return {
    ok: true,
    repositories: matching.slice(0, MAX_LISTED_REPOSITORIES)
      .map((repo) => ({ provider: repo.provider, name: repo.fullName, default_branch: repo.defaultBranch })),
    total: matching.length,
    connected: listed.connected,
    ...(listed.unreadable.length > 0 ? { unreadable_accounts: listed.unreadable } : {}),
    settings_url: gitSettingsUrl(),
  };
}

/** The caller has checked that `userId` owns the project. */
export async function linkRepositoryForAgent(params: {
  projectId: string;
  userId: string;
  repository: string;
}): Promise<{ ok: true; repository: AgentRepository; repositories: AgentRepository[] } | AgentProjectFailure> {
  const result = await linkRepositoryByReference(params);
  if (!result.ok) return repositoryFailure(result);
  return {
    ok: true, repository: linkView(result.link),
    repositories: (await getProjectLinks(params.projectId)).map(linkView),
  };
}

/**
 * Unlinks the repository named, or the project's only one. With several and
 * none named, nothing is unlinked. The caller has checked that the person
 * owns the project.
 */
export async function unlinkRepositoryForAgent(projectId: string, repository?: string | null): Promise<
  { ok: true; repository: AgentRepository; repositories: AgentRepository[] } | AgentProjectFailure> {
  const links = await getProjectLinks(projectId);
  if (links.length === 0) return refused("not_linked", "No repository is linked to this project.");
  const linked = { linked_repositories: links.map(linkView) };
  let candidates = links;
  if (repository?.trim()) {
    const reference = parseRepositoryReference(repository);
    if (!reference) return repositoryFailure({ ok: false, reason: "invalid_reference" });
    candidates = links.filter((link) => (!reference.provider || link.provider === reference.provider) &&
      link.repo_full_name?.toLowerCase() === reference.fullName.toLowerCase());
    if (candidates.length === 0) return refused("not_linked", "This repository is not linked to this project.", linked);
    if (candidates.length > 1) return repositoryFailure({ ok: false, reason: "ambiguous" });
  }
  const [link, another] = candidates;
  if (another) {
    return refused("repository_required", "Several repositories are linked to this project. Pass the one to unlink.", linked);
  }
  if (!(await unlinkRepository(projectId, link.id))) {
    return refused("not_linked", "This repository is not linked to this project.");
  }
  return { ok: true, repository: linkView(link), repositories: links.filter((other) => other.id !== link.id).map(linkView) };
}

/* ── Folders ──────────────────────────────────────────────────────────── */

type FolderFailure = Exclude<Extract<LinkFolderResult, { ok: false }>["reason"], "already_linked">;

const FOLDER_FAILURES: Record<FolderFailure, readonly [code: string, message: string]> = {
  relative: ["invalid_params", "path must be absolute, such as /Users/me/code/app. Resolve it first."],
  conversation_folder: ["conversation_folder",
    "minddy made this folder for one conversation, so it cannot be the project's. Link the project's own folder; " +
    "for a new project, one created where the user wants it."],
  project: ["project_not_found", "Project not found or not accessible."],
  read_only: ["forbidden", "The user's role in this project is read-only (Reader)."],
  not_found: ["folder_not_found", "This folder does not exist on the computer. It has to be created first, or the path is wrong."],
  not_git: ["not_git", "The minddy version on the computer only takes git repositories: run git init in the folder, or update minddy."],
  unsupported: ["unsupported", "The minddy version on the computer cannot do this. Ask the user to update it, or to choose the folder in Project settings → Code."],
  device_offline: ["computer_offline", "minddy is not open on the computer. Ask the user to open it, then try again."],
  no_answer: ["computer_offline", "The computer did not answer in time. Check with the user that minddy is open on it, then try again."],
  failed: ["link_failed", "The folder could not be linked. Ask the user to choose it in Project settings → Code."],
};

/** Links a folder of one of the person's own computers to a project, and waits for that computer. */
export async function linkFolderForAgent({ userId, machineId, projectId, path, replace }: {
  userId: string;
  machineId: string;
  projectId: string;
  path: string;
  replace?: boolean;
}): Promise<{ ok: true; folderName: string } | AgentProjectFailure> {
  const result = await linkFolderOnMachine(userId, machineId, { projectId, path, replace });
  if (result.ok) return result;
  if (result.reason === "already_linked") {
    return refused("already_linked",
      "Another folder is linked to this project on this computer. Ask the user before replacing it, then pass replace: true.",
      { linked_path: result.path });
  }
  return refused(...FOLDER_FAILURES[result.reason]);
}

/* ── Icon ─────────────────────────────────────────────────────────────── */

export type AgentProjectIcon = "image" | "website" | "generated";

const ICON_IMAGE_FAILURES: Record<"unknown" | "unavailable" | "unreadable", readonly [code: string, message: string]> = {
  unknown: ["invalid_icon", "This is not the address of an image stored in minddy, nor a website's https address."],
  unavailable: ["image_not_found",
    "No image of this project at this address. Upload the file to this project first and pass the src the upload returns."],
  unreadable: ["invalid_image", "This file cannot be an icon: send a PNG, JPEG, GIF, WebP or AVIF image."],
};

/**
 * Sets a project's icon from the `src` of an image stored in minddy or from a
 * website's https address, or goes back to the generated one with `null`. A
 * refusal leaves the current icon in place. The caller has checked that
 * `userId` owns the project.
 */
export async function setProjectIconForAgent({ projectId, userId, icon }: {
  projectId: string;
  userId: string;
  icon: string | null;
}): Promise<{ ok: true; icon: AgentProjectIcon } | AgentProjectFailure> {
  if (icon === null) {
    await clearProjectIcon(projectId);
    return { ok: true, icon: "generated" };
  }
  const value = icon.trim();
  const located = locateDocumentImage(value);
  // A page of minddy itself is a website like any other: only its images are stored ones.
  if (/^https:\/\//i.test(value) && (!located || located.kind === "external")) {
    const imported = await importIcon(projectId, userId, value);
    if (imported.ok) return { ok: true, icon: "website" };
    return imported.code === "icon_not_found"
      ? refused("icon_not_found", "No icon was found at this address: the project keeps its current one.")
      : imported;
  }
  if (!located || located.kind === "external") return refused(...ICON_IMAGE_FAILURES.unknown);
  // The same limit as an upload in the settings: each one decodes and compresses an image (MIN-348).
  const rate = checkSessionRateLimit(userId, "icon-upload", { limit: 20 });
  if (!rate.allowed) return rateLimited(rate.retryAfter);
  const image = await readIconImage(value, { userId, projectId });
  if (!image.ok) return refused(...ICON_IMAGE_FAILURES[image.reason]);
  await storeProjectIcon(projectId, image.webp, "image/webp", "webp");
  return { ok: true, icon: "image" };
}

/* ── Creation ─────────────────────────────────────────────────────────── */

export interface AgentProjectInput {
  name: string;
  /** Suggested from the name when absent. */
  key?: string | null;
  color?: string | null;
  /** The website whose icon becomes the project's. */
  iconSiteUrl?: string | null;
  /** The address or full name of the repository to link. */
  repository?: string | null;
  /** The text of a CSV export whose issues are imported. */
  csv?: string | null;
  /** Unset, automatic assignment is on wherever the account may use it, as the creation wizard proposes. */
  smartAssign?: boolean;
}

export interface AgentProject {
  id: string;
  name: string;
  key: string;
  url: string;
  smart_assign_enabled: boolean;
  icon: "website" | "generated";
  repository: AgentRepository | null;
  imported_issues: number;
}

/** A step that failed once the project existed: the project stays, and the agent says what is missing. */
export interface AgentProjectGap {
  step: "icon" | "repository" | "import";
  code: string;
  message: string;
}

/** Projects one account may have its agents create in an hour: past it, one is looping. */
const CREATE_LIMIT = { limit: 20, windowMs: 3_600_000 };

const IMPORT_FAILURES: Record<Extract<ImportCsvResult, { ok: false }>["errorKey"], readonly [code: string, message: string]> = {
  importInvalidCsv: ["invalid_csv", "This is not a CSV minddy can import: no title column was found."],
  importTooLarge: ["csv_too_large", `The CSV is too large: ${MAX_IMPORT_CSV_BYTES / 1024 / 1024} MB at most.`],
  importTooManyIssues: ["too_many_issues", `The CSV holds too many issues: ${MAX_IMPORT_ISSUES} at most.`],
  importNoIssues: ["no_issues", "The CSV holds no issue."],
  databaseError: ["database_error", "The issues could not be imported."],
};

/** What is wrong with a file before a project exists to import it into, or null. */
async function csvFailure(userId: string, csv: string): Promise<AgentProjectFailure | null> {
  if (csv.length > MAX_IMPORT_CSV_BYTES) return refused(...IMPORT_FAILURES.importTooLarge);
  const parsed = mapCsvToIssues(csv);
  if (!parsed.ok) {
    return refused(...IMPORT_FAILURES[parsed.error === "tooManyIssues" ? "importTooManyIssues"
      : parsed.error === "empty" ? "importNoIssues" : "importInvalidCsv"]);
  }
  if (parsed.issues.length === 0) return refused(...IMPORT_FAILURES.importNoIssues);
  // The zero uuid holds no issue: the file alone is counted against the plan.
  await ensureIssueLimit("00000000-0000-0000-0000-000000000000", parsed.issues.length, userId);
  return null;
}

/** A key as given, uppercased. Never repaired: a key other than the one asked for would name every issue. */
function projectKey(name: string, key: string | null | undefined): string | AgentProjectFailure {
  const given = key?.trim().toUpperCase();
  if (given) {
    return isValidKey(given) ? given : refused("invalid_project_key",
      `The key must be ${PROJECT_KEY_MIN} to ${PROJECT_KEY_MAX} letters (A–Z), with no digit, accent or space.`);
  }
  const suggested = suggestKeyFromName(name);
  return isValidKey(suggested) ? suggested : refused("invalid_project_key",
    `No key can be made from this name. Pass one of ${PROJECT_KEY_MIN} to ${PROJECT_KEY_MAX} letters (A–Z).`);
}

/**
 * Creates a project the way the wizard does: everything that can be checked
 * is checked before the project exists, so that a wrong repository or file
 * leaves nothing behind. What fails afterwards is reported in `incomplete`
 * and never undoes the project.
 */
export async function createProjectForAgent({ userId, input, locale, source }: {
  userId: string;
  input: AgentProjectInput;
  /** Names the default categories and sets the team's language. */
  locale: Locale;
  source: WriteSource;
}): Promise<{ ok: true; project: AgentProject; incomplete: AgentProjectGap[] } | AgentProjectFailure> {
  const name = input.name.trim();
  if (!name) return refused("invalid_params", "A name is required.");
  const key = projectKey(name, input.key);
  if (typeof key !== "string") return key;
  const rate = checkSessionRateLimit(userId, "project-create-agent", CREATE_LIMIT);
  if (!rate.allowed) return rateLimited(rate.retryAfter);

  try {
    const csv = input.csv?.trim() ? input.csv : null;
    if (csv) {
      const failure = await csvFailure(userId, csv);
      if (failure) return failure;
    }
    let repository: AccessibleRepository | null = null;
    if (input.repository?.trim()) {
      const found = await findAccessibleRepository(userId, input.repository);
      if (!found.ok) return repositoryFailure(found);
      repository = found.repository;
    }
    const assignable = (await hasAi(userId)) && (await canUseSmartAssign(userId));
    if (input.smartAssign === true && !assignable) return refused(...SMART_ASSIGN_REFUSED);

    const created = await createProjectForOwner({
      ownerId: userId,
      input: {
        name, key, color: input.color, smartAssignEnabled: input.smartAssign ?? assignable, teamLanguage: locale,
      },
      locale,
      source,
    });
    if (!created.ok) {
      switch (created.errorKey) {
        case "projectKeyTaken":
          return refused("project_key_taken",
            `The user already owns a project with the key ${key}. Nothing was created: agree on another key with them, or use the existing project.`,
            { key });
        case "smartAssignNotAllowed":
          return refused(...SMART_ASSIGN_REFUSED);
        case "nameRequired":
        case "invalidProjectKey":
          return refused("invalid_params", "The name or the key is not valid.");
        case "databaseError":
          return refused("database_error", "The project could not be created.");
      }
    }
    const { project } = created;
    const setup = await finishSetup({ projectId: project.id, userId, iconSiteUrl: input.iconSiteUrl, repository, csv });
    return {
      ok: true,
      project: {
        id: project.id, name: project.name, key: project.key,
        url: `${canonicalAppOrigin()}${projectPath(project)}`,
        smart_assign_enabled: project.smart_assign_enabled === true,
        icon: setup.icon, repository: setup.repository, imported_issues: setup.imported,
      },
      incomplete: setup.incomplete,
    };
  } catch (error) {
    if (isPlanLimitError(error)) return planLimitFailure(error);
    throw error;
  }
}

const SMART_ASSIGN_REFUSED = ["smart_assign_not_allowed",
  "Automatic assignment is not available to this account: it has no AI, or its usage budget is spent. Leave smart_assign out, or tell the user."] as const;

/** What follows the creation, each step on its own. */
async function finishSetup({ projectId, userId, iconSiteUrl, repository, csv }: {
  projectId: string;
  userId: string;
  iconSiteUrl: string | null | undefined;
  repository: AccessibleRepository | null;
  csv: string | null;
}): Promise<{ icon: AgentProject["icon"]; repository: AgentRepository | null; imported: number; incomplete: AgentProjectGap[] }> {
  const incomplete: AgentProjectGap[] = [];
  const attempt = async <T>(step: AgentProjectGap["step"],
    run: () => Promise<{ ok: true; value: T } | AgentProjectFailure>): Promise<T | null> => {
    let failure: AgentProjectFailure;
    try {
      const result = await run();
      if (result.ok) return result.value;
      failure = result;
    } catch (error) {
      if (isPlanLimitError(error)) failure = planLimitFailure(error);
      else {
        console.error(`[project-operations] ${step} failed after creation`);
        failure = refused("failed", "This step failed. It can be done again in the project's settings.");
      }
    }
    incomplete.push({ step, code: failure.code, message: failure.message });
    return null;
  };

  const icon = iconSiteUrl?.trim() ? await attempt("icon", () => importIcon(projectId, userId, iconSiteUrl)) : null;
  const linked = repository ? await attempt("repository", async () => {
    const result = await bindRepositoryToProject({
      projectId, userId, connectionId: repository.connectionId, externalRepoId: repository.externalRepoId,
    });
    return result.ok ? { ok: true, value: linkView(result.link) } : repositoryFailure(result);
  }) : null;
  const imported = csv ? await attempt("import", async () => {
    const result = await importCsvIntoProject({ projectId, actorId: userId, csv });
    return result.ok ? { ok: true, value: result.outcome.created } : refused(...IMPORT_FAILURES[result.errorKey]);
  }) : null;
  return { icon: icon ? "website" : "generated", repository: linked, imported: imported ?? 0, incomplete };
}

async function importIcon(projectId: string, userId: string, siteUrl: string): Promise<{ ok: true; value: true } | AgentProjectFailure> {
  // The same limit as the settings route: each import fetches a page and its icons (MIN-341).
  const rate = checkSessionRateLimit(userId, "icon-import", { limit: 10 });
  if (!rate.allowed) return rateLimited(rate.retryAfter);
  try {
    await importProjectIcon(projectId, siteUrl);
    return { ok: true, value: true };
  } catch (error) {
    if (!(error instanceof FaviconError)) throw error;
    return refused("icon_not_found",
      "No icon was found at this address, so the project has its generated one. The user can choose another in Project settings → General.");
  }
}
