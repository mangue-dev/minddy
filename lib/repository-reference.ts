import type { RepoProviderId } from "@/lib/repo-providers";

/**
 * A repository as a person or an agent names it (MIN-1309): the address its
 * forge shows, a git remote, or `owner/name`. `provider` is null when only the
 * name was given, which both forges may hold.
 */
export interface RepositoryReference {
  provider: RepoProviderId | null;
  fullName: string;
}

const HOSTS: Record<string, RepoProviderId> = { "github.com": "github", "gitlab.com": "gitlab" };
const FULL_NAME = /^[\w.-]+(?:\/[\w.-]+)+$/;
const URL_FORM = /^(?:(?:https?|ssh|git):\/\/)?(?:[^@/\s]+@)?((?:www\.)?[\w-]+(?:\.[\w-]+)+)(?::\d+(?=\/))?[:/](.+)$/i;

/** GitHub names are `owner/name`: what follows in an address is a page of the repository. GitLab puts its pages after `/-/`. */
function repositoryPath(provider: RepoProviderId, path: string): string {
  return provider === "github" ? path.split("/").slice(0, 2).join("/") : path.split("/-/")[0];
}

/** Null when it names no repository on github.com or gitlab.com. */
export function parseRepositoryReference(value: string): RepositoryReference | null {
  const text = value.trim().replace(/[?#].*$/, "").replace(/\/+$/, "");
  const url = URL_FORM.exec(text);
  const provider = url ? HOSTS[url[1].toLowerCase().replace(/^www\./, "")] : undefined;
  if (url && provider) {
    const fullName = repositoryPath(provider, url[2].replace(/^\/+/, "")).replace(/\.git$/i, "");
    return FULL_NAME.test(fullName) ? { provider, fullName } : null;
  }
  return FULL_NAME.test(text) && !/^[\w-]+(?:\.[\w-]+)+\//.test(text)
    ? { provider: null, fullName: text.replace(/\.git$/i, "") } : null;
}
