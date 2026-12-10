/** The package form can be inferred without loading Electron. */
export interface DesktopUpdatePlatform {
  platform: NodeJS.Platform;
  appImagePath?: string | null;
}

/**
 * Automatic updates are safe only for the signed macOS bundle, whose new
 * version Squirrel checks against our code signature. Microsoft Store owns
 * every Windows update. On Linux, electron-updater checks only the digest the
 * update feed itself announces, for the AppImage as for deb and rpm, so
 * anyone able to write to the feed could ship code (MIN-1106): users install
 * the next GPG-verified release themselves.
 */
export function supportsAutomaticDesktopUpdates({ platform }: DesktopUpdatePlatform): boolean {
  return platform === "darwin";
}

/** The native menu explains which external channel owns an app's updates. */
export function manualDesktopUpdateMessage(platform: NodeJS.Platform): string | null {
  if (platform === "win32") {
    return "This installation is updated automatically by Microsoft Store.";
  }
  if (platform !== "linux") return null;
  return "This Linux package is updated by installing the next GPG-verified release.";
}
