/**
 * What reaches an account without a browser session, and so outlives a
 * password change (MIN-1282).
 */
export interface AccountAccess {
  /** Runners, connected with a machine token. */
  computers: number;
  /** OAuth grants, the ones Connected apps lists. */
  apps: number;
  /** Integration keys of the projects the person owns. */
  apiKeys: number;
}

export function hasAccountAccess(access: AccountAccess): boolean {
  return access.computers + access.apps + access.apiKeys > 0;
}
