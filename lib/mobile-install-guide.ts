export const SHOW_MOBILE_INSTALL_GUIDE_EVENT = "minddy:show-mobile-install-guide";

/**
 * Ask the download page to show the Android web-app guide, for a visitor who
 * chose Android by hand. iPhone and iPad install the App Store app instead.
 */
export function showMobileInstallGuide(): void {
  window.dispatchEvent(new Event(SHOW_MOBILE_INSTALL_GUIDE_EVENT));
}
