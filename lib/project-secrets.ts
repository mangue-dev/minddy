import { z } from "zod";

/** What the interface, the API and the MCP server share about a project's secrets (MIN-1277). */

export const MAX_SECRET_BYTES = 256 * 1024;
export const MAX_PROJECT_SECRETS = 100;
export const MAX_SECRET_NAME = 200;
export const MAX_SECRET_NOTE = 2000;
export const MAX_SECRET_FILE_NAME = 255;

// Control characters and the marks that hide or reorder text around them. The
// joiners that some scripts and emoji need are kept.
const HIDDEN = /[\p{Cc}\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/u;
/** A note keeps its lines. */
const hiddenInNote = (note: string) => HIDDEN.test(note.replace(/[\t\n\r]/g, ""));

export const secretDetailsSchema = z.object({
  name: z.string().trim().min(1).max(MAX_SECRET_NAME).refine((name) => !HIDDEN.test(name)),
  note: z.string().trim().max(MAX_SECRET_NOTE).refine((note) => !hiddenInNote(note)).default(""),
  /** The name a file is downloaded under; null for a value typed as text. */
  fileName: z.string().trim().min(1).max(MAX_SECRET_FILE_NAME)
    .refine((name) => !HIDDEN.test(name) && !/[/\\]/.test(name) && name !== "." && name !== "..")
    .nullable().default(null),
}).strict();

export type SecretDetails = z.infer<typeof secretDetailsSchema>;

export interface ProjectSecret extends SecretDetails {
  id: string;
  projectId: string;
  /** How many values were written; 0 until the first one arrives. */
  revision: number;
  bytes: number | null;
  isText: boolean | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SecretAccess = "none" | "read" | "write" | "manage";

export type ProjectSecretsView =
  | { access: "none" }
  | {
      access: Exclude<SecretAccess, "none">;
      /** Whether the instance has the key that seals them. */
      ready: boolean;
      secrets: ProjectSecret[];
      /** The people the owner chose; the owner is not among them. */
      people: string[];
    };

export type SecretEventAction = "created" | "filled" | "replaced" | "read";

export interface SecretEvent {
  id: string;
  action: SecretEventAction;
  actorId: string | null;
  /** Done through an API key or an agent's connection. */
  viaKey: boolean;
  createdAt: string;
}
