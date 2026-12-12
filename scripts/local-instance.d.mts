export const DEFAULT_SUPABASE_PORTS: Readonly<{ shadow: number; api: number; db: number }>;
export const PORT_BLOCK_STEP: number;
export const FIRST_INSTANCE_BLOCK: number;
export const PORT_BLOCK_LIMIT: number;
export const DEFAULT_APP_PORT: number;

export interface NamedInstancePorts {
  app: number;
  api: number;
  db: number;
  shadow: number;
}

export interface NamedInstanceState {
  format: 1;
  name: string;
  projectId: string;
  ports: NamedInstancePorts;
}

export function instanceName(value: unknown): string;
export function instanceProjectId(name: string): string;
export function instanceDir(repoRoot: string, name: string): string;
export function supabasePortBlock(index: number): Omit<NamedInstancePorts, "app">;
export function preferredBlock(name: string): number;
export function chooseInstancePorts(
  name: string,
  isFree: (port: number) => Promise<boolean>,
  options?: { appPort?: number | null },
): Promise<NamedInstancePorts | null>;
export function parseInstanceFile(text: string, name: string): NamedInstanceState | null;
export function renderInstanceFile(state: NamedInstanceState): string;
export { tomlValue, withProjectId, withTomlValue } from "./supabase-config-toml.mjs";
export function renderInstanceConfig(template: string, state: Pick<NamedInstanceState, "projectId" | "ports">): string;
