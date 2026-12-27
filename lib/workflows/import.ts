import type { WorkflowContent } from "./schema";

/**
 * Where a workflow is imported from (MIN-1284), told from the address the
 * person pasted: a minddy link, or a `SKILL.md` in a public GitHub repository.
 */
export type WorkflowSource =
  | { kind: "minddy"; token: string; url: string }
  | { kind: "github"; url: string; name: string };

/** What an import shows before anything is added. */
export interface WorkflowPreview {
  workflow: WorkflowContent;
  /** The name of the person who shares it, for a minddy link. */
  sharedBy: string | null;
  /** The skills the instructions name and the project's repository does not hold. */
  missingSkills: string[];
}

const MINDDY_LINK = /^\/w\/([A-Za-z0-9_-]{22})(?:\/SKILL\.md)?\/?$/;

/** The folder of a `SKILL.md`, which names a skill that does not name itself. */
function nameOf(segments: readonly string[]): string {
  const file = segments.at(-1) ?? "";
  return /^skill\.md$/i.test(file) ? segments.at(-2) ?? "workflow" : file.replace(/\.md$/i, "");
}

function decoded(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** Null for an address no workflow is read from. */
export function workflowSource(address: string): WorkflowSource | null {
  let url: URL;
  try {
    const typed = address.trim();
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`);
  } catch {
    return null;
  }
  if (url.username || url.password || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "github.com" || host === "www.github.com" || host === "raw.githubusercontent.com") {
    let path: string[];
    let repository: string;
    const [owner, repo, view, ...rest] = parts;
    if (!owner || !repo) return null;
    if (host === "raw.githubusercontent.com") {
      path = parts.slice(2);
      repository = repo;
    } else {
      repository = repo.replace(/\.git$/, "");
      if (view === undefined) path = ["HEAD", "SKILL.md"];
      else if (view === "blob" || view === "raw") path = rest;
      else if (view === "tree" && rest.length > 0) path = [...rest, "SKILL.md"];
      else return null;
    }
    // A revision, then the file.
    if (path.length < 2 || !/\.md$/i.test(path.at(-1)!)) return null;
    const named = path.length === 2 ? [repository, path[1]] : path;
    return {
      kind: "github",
      url: `https://raw.githubusercontent.com/${[owner, repository, ...path].join("/")}`,
      name: decoded(nameOf(named)),
    };
  }
  const token = MINDDY_LINK.exec(url.pathname)?.[1];
  return token ? { kind: "minddy", token, url: `${url.origin}/w/${token}/SKILL.md` } : null;
}
