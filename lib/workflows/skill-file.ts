import { fallbackDescription, frontmatterField, splitSkillFile } from "@/lib/repository-skills";

import {
  withoutUnseen, WORKFLOW_CATEGORIES, WORKFLOW_ICONS, WORKFLOW_LIMITS, workflowContentSchema, type WorkflowContent,
} from "./schema";

/**
 * A workflow as a `SKILL.md` file (MIN-1284): what a link and a download give,
 * and what an import reads. Any coding agent can use the file as a skill; what
 * minddy shows besides the instructions is in its `metadata`.
 *
 * An ordinary skill imports too: it names no steps and no result, so the
 * window shows none.
 */

/** Room for the longest instructions, in any script, and their metadata. */
export const MAX_WORKFLOW_FILE_BYTES = 150_000;

/** `prepare-a-release`: the name a skill's folder takes. */
export function workflowFileSlug(title: string): string {
  return title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/, "") || "workflow";
}

/** JSON strings are YAML strings: any text stays on one line. */
const scalar = (value: unknown) => JSON.stringify(value);

export function writeWorkflowFile(workflow: WorkflowContent): string {
  return [
    "---",
    `name: ${workflowFileSlug(workflow.title)}`,
    `description: ${scalar(workflow.summary)}`,
    "metadata:",
    `  minddy-title: ${scalar(workflow.title)}`,
    `  minddy-icon: ${scalar(workflow.icon)}`,
    `  minddy-category: ${scalar(workflow.category)}`,
    ...(workflow.result ? [`  minddy-result: ${scalar(workflow.result)}`] : []),
    `  minddy-changes-code: ${scalar(String(workflow.changesCode))}`,
    `  minddy-repeatable: ${scalar(String(workflow.repeatable))}`,
    ...(workflow.steps.length > 0 ? [`  minddy-steps: ${scalar(JSON.stringify(workflow.steps))}`] : []),
    "---",
    "",
    workflow.instructions,
    "",
  ].join("\n");
}

/** One `minddy-…` entry of the file's metadata, or null. */
function metadata(frontmatter: string, key: string): string | null {
  const found = new RegExp(`^[ \\t]+minddy-${key}[ \\t]*:[ \\t]*(.*)$`, "m").exec(frontmatter)?.[1].trim();
  if (!found) return null;
  if (!found.startsWith('"')) return found.replace(/^'(.*)'$/, "$1");
  try {
    const value: unknown = JSON.parse(found);
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

function oneLine(text: string, max: number): string {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max / 2 ? cut.lastIndexOf(" ") : cut.length)}…`;
}

/** `prepare-release` reads "Prepare release". */
function titleFromName(name: string): string {
  const words = name.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function readSteps(value: string | null): unknown {
  if (!value) return [];
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

/**
 * The workflow a `SKILL.md` holds, or null when it is not one: no instructions,
 * or more than a workflow keeps. `fallbackName` names a file that does not name
 * itself. What the metadata gets wrong is left out rather than refused.
 */
export function readWorkflowFile(raw: string, fallbackName = "workflow"): WorkflowContent | null {
  const { frontmatter, content } = splitSkillFile(withoutUnseen(raw));
  if (!content || content.includes("\0")) return null;
  const icon = metadata(frontmatter, "icon");
  const category = metadata(frontmatter, "category");
  const { steps, result, title, summary } = workflowContentSchema.shape;
  const named = metadata(frontmatter, "title") ?? titleFromName(frontmatterField(frontmatter, "name") || fallbackName);
  const described = frontmatterField(frontmatter, "description") || fallbackDescription(content);
  const parsed = workflowContentSchema.safeParse({
    title: title.safeParse(oneLine(named, WORKFLOW_LIMITS.title)).data ?? titleFromName(fallbackName),
    summary: summary.safeParse(oneLine(described, WORKFLOW_LIMITS.summary)).data ?? titleFromName(fallbackName),
    icon: WORKFLOW_ICONS.find((name) => name === icon) ?? "tools",
    category: WORKFLOW_CATEGORIES.find((name) => name === category) ?? "improve",
    steps: steps.safeParse(readSteps(metadata(frontmatter, "steps"))).data ?? [],
    instructions: content,
    result: result.safeParse(metadata(frontmatter, "result") ?? "").data ?? "",
    // An ordinary skill does not say. Assuming it changes code is what warns the person.
    changesCode: metadata(frontmatter, "changes-code") !== "false",
    repeatable: metadata(frontmatter, "repeatable") === "true",
  });
  return parsed.success ? parsed.data : null;
}

const SKILL_NAME = "[a-z0-9]+(?:[-_][a-z0-9]+)*";
const CITATIONS = [
  // `changelog` skill, "changelog" skill, and the other way round.
  new RegExp(`[\`"“]/?(${SKILL_NAME})[\`"”]\\s+skills?\\b`, "gi"),
  new RegExp(`\\bskills?\\s+(?:named\\s+|called\\s+)?[\`"“]/?(${SKILL_NAME})[\`"”]`, "gi"),
  // `/changelog` alone.
  new RegExp(`\`/(${SKILL_NAME})\``, "gi"),
  // .claude/skills/changelog/SKILL.md
  new RegExp(`\\bskills/(${SKILL_NAME})(?=[/\`\\s])`, "gi"),
];

/** The skills the instructions name, so an import can say which ones the project lacks. */
export function citedSkills(instructions: string): string[] {
  const names = CITATIONS.flatMap((pattern) => [...instructions.matchAll(pattern)].map((match) => match[1].toLowerCase()));
  return [...new Set(names)].slice(0, 20);
}
