import "server-only";

import {
  MAX_SELECTED_SKILL_BYTES,
  MAX_SELECTED_SKILLS,
  REPOSITORY_SKILL_ROOTS,
  discoverRepositorySkills,
  isRepositorySkillPath,
  parseRepositorySkill,
  summarizeRepositorySkill,
  type RepositorySkill,
  type RepositorySkillSummary,
} from "@/lib/repository-skills";
import {
  listProjectRepositories,
  type LinkedRepository,
} from "@/lib/server/agent/repo-access";
import { isValidGitBranchName } from "@/lib/server/agent/branch-name";
import { forgeFor } from "@/lib/server/agent/forge";

async function repositorySkillPaths(target: LinkedRepository, ref: string): Promise<string[]> {
  return forgeFor(target).findFilesNamed({
    token: target.token,
    repoFullName: target.repoFullName,
    ref,
    roots: REPOSITORY_SKILL_ROOTS,
    fileName: "SKILL.md",
  });
}

async function readRepositoryFile(
  target: LinkedRepository,
  path: string,
  ref: string,
): Promise<string | null> {
  return forgeFor(target).getFileAtRef({
    token: target.token,
    repoFullName: target.repoFullName,
    path,
    ref,
  });
}

/**
 * The repositories a project's skills come from, each with the branch it is
 * read at. A requested branch names one of the first linked repository: the
 * others are read at their default branch, whether that one answers or not.
 * An unavailable repository is left out; when none is usable, its error raises.
 */
async function skillSources(projectId: string, requestedRef: string | null | undefined):
  Promise<Array<{ target: LinkedRepository; ref: string }>> {
  const requested = requestedRef?.trim();
  const settled = await Promise.allSettled((await listProjectRepositories(projectId)).map(
    async (repository, index) => {
      const target = await repository.resolve();
      return target && { target, ref: (index === 0 && requested) || target.defaultBranch };
    }));
  const sources = settled.flatMap((result) =>
    result.status === "fulfilled" && result.value ? [result.value] : []);
  const failed = settled.find((result) => result.status === "rejected");
  if (failed && sources.length === 0) throw failed.reason;
  if (failed) console.error("[repository-skills] repository_unavailable");
  return sources;
}

/**
 * The skills of every repository the project links (MIN-1337). A skill is
 * named by its path, so the first linked repository wins when two hold the
 * same one. A repository that cannot be read does not hide the others.
 */
export async function listProjectRepositorySkills(
  projectId: string,
  requestedRef?: string | null,
): Promise<RepositorySkillSummary[]> {
  const sources = await skillSources(projectId, requestedRef);
  if (sources.some(({ ref }) => !isValidGitBranchName(ref))) throw new Error("Invalid repository ref");
  const reads = await Promise.allSettled(sources.map(async ({ target, ref }) =>
    (await discoverRepositorySkills(await repositorySkillPaths(target, ref), (path) =>
      readRepositoryFile(target, path, ref))).map(summarizeRepositorySkill)));
  const failed = reads.find((read) => read.status === "rejected");
  if (failed && reads.every((read) => read.status === "rejected")) throw failed.reason;
  if (failed) console.error("[repository-skills] repository_unreadable");
  const skills = new Map<string, RepositorySkillSummary>();
  for (const read of reads) {
    if (read.status === "rejected") continue;
    for (const skill of read.value) if (!skills.has(skill.path)) skills.set(skill.path, skill);
  }
  return [...skills.values()];
}

/** Re-read selected entrypoints instead of trusting repository instructions from the client. */
export async function loadProjectRepositorySkills(
  projectId: string,
  requestedPaths: readonly string[],
  requestedRef?: string | null,
): Promise<RepositorySkill[] | null> {
  const paths = [...new Set(requestedPaths)];
  if (
    paths.length === 0 ||
    paths.length > MAX_SELECTED_SKILLS ||
    paths.some((path) => !isRepositorySkillPath(path))
  ) {
    return null;
  }
  const sources = await skillSources(projectId, requestedRef);
  if (sources.length === 0 || sources.some(({ ref }) => !isValidGitBranchName(ref))) return null;
  const skills = await Promise.all(
    paths.map(async (path) => {
      // The same order as the list, and the same tolerance: the first
      // repository that holds the path, past one that cannot be read.
      let failure: { reason: unknown } | null = null;
      for (const { target, ref } of sources) {
        try {
          const raw = await readRepositoryFile(target, path, ref);
          if (raw !== null) return parseRepositorySkill(path, raw);
        } catch (reason) {
          failure ??= { reason };
        }
      }
      if (failure) throw failure.reason;
      return null;
    }),
  );
  if (skills.some((skill) => skill === null)) return null;
  const loaded = skills as RepositorySkill[];
  const totalBytes = loaded.reduce(
    (sum, skill) => sum + new TextEncoder().encode(skill.content).byteLength,
    0,
  );
  return totalBytes <= MAX_SELECTED_SKILL_BYTES ? loaded : null;
}
