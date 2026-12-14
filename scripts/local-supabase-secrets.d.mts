export const CLI_DEFAULT_JWT_SECRET: string;
export function isCliDefaultOpaqueKey(key: unknown): boolean;
export const JWT_SECRET_KEY: "SUPABASE_AUTH_JWT_SECRET";
export const ANON_KEY: "SUPABASE_AUTH_ANON_KEY";
export const SERVICE_ROLE_KEY: "SUPABASE_AUTH_SERVICE_ROLE_KEY";
export const PUBLISHABLE_KEY: "SUPABASE_AUTH_PUBLISHABLE_KEY";
export const SECRET_KEY: "SUPABASE_AUTH_SECRET_KEY";
export const NETWORK_ID_KEY: "SUPABASE_NETWORK_ID";
export const LOCAL_STACK_KEYS: readonly string[];
export const APP_ANON_KEY: "MINDDY_PUBLIC_SUPABASE_ANON_KEY";
export const APP_SERVICE_ROLE_KEY: "SUPABASE_SERVICE_ROLE_KEY";
export const LOCAL_NETWORK_ID: string;
export const LOOPBACK_BINDING_OPTION: string;
export const LOOPBACK_ADDRESS: string;

export type LocalSupabaseSecrets = Record<string, string>;

export function signLocalJwt(jwtSecret: string, role: string, now?: number): string;
export function localJwtMatches(token: unknown, jwtSecret: string, role: string): boolean;
export function generateLocalSupabaseSecrets(options?: {
  random?: (size: number) => Buffer;
  now?: number;
}): LocalSupabaseSecrets;
export function hasOwnLocalSecrets(env: Record<string, string | undefined>): boolean;
export function parseLocalEnv(text: string): Record<string, string>;
export function setLocalEnvValue(text: string, key: string, value: string): string;
export function withLocalSupabaseSecrets(
  text: string,
  generate?: () => LocalSupabaseSecrets,
): { text: string; rotated: boolean; secrets: LocalSupabaseSecrets };
export function loopbackNetworkCreateArgs(networkId?: string): string[];
export function networkBindsLoopback(options: unknown): boolean;
export function exposedBindings(ports: unknown): string[];
export function loopbackDockerWrapper(realDocker: string): string;
export function kitProblem(code: string): string;
