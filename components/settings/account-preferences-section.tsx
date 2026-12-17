"use client";

import {useEffect, useState} from "react";
import {useLocale, useTranslations} from "next-intl";
import {useRouter} from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { withTutorialsReset } from "@/lib/feature-tutorials";
import { toast } from "sonner";
import type { SegmentedControlOption } from "@/components/ui/segmented-control";

import {useAuth} from "@/lib/auth-context";
import {setLocaleCookie} from "@/lib/set-locale";
import {locales} from "@/i18n/config";
import type {Locale} from "@/i18n/config";
import {SettingsGroup, SettingsRow} from "@/components/settings/settings-ui";
import {SETTINGS_SECTIONS} from "@/lib/settings-sections";
import {SEND_MODE_META_KEY, resolveSendMode} from "@/lib/keyboard/send-shortcut";
import type {SendMode} from "@/lib/keyboard/send-shortcut";
import {useModKey} from "@/lib/keyboard/use-mod-shortcut";
import {useAccountPreference} from "@/components/settings/use-account-preference";
import {DICTATION_CLEANUP_META_KEY, resolveDictationCleanup} from "@/lib/dictation-context";
import {DictationVocabularySection} from "@/components/settings/dictation-vocabulary-section";
import {useAccountTheme} from "@/lib/use-account-theme";
import {useDesktopWindowMaterial} from "@/lib/desktop/use-window-material";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { connectedAgents } from "@/lib/oauth-grants-api";
import { useOAuthGrantsQuery } from "@/lib/use-oauth-grants-query";
import {
  AGENT_TARGETS,
  connectedAgentTargets,
  PROMPT_SEND_AGENT_META_KEY,
  PROMPT_SEND_META_KEY,
  resolvePromptSend,
  resolvePromptSendAgent,
  type AgentTarget,
} from "@/lib/prompt-delivery";
import {ThemePresetPicker} from "@/components/settings/theme-preset-picker";
import type {ThemeMode, ThemePresetId} from "@/lib/theme-presets";
import {weekdayLabel} from "@/lib/routine-schedule";
import {
  WEEK_START_META_KEY,
  WEEK_START_OPTIONS,
  isWeekStartPreference,
  localeWeekStart,
  resolveWeekStart,
  resolveWeekStartPreference,
} from "@/lib/week-start";
import type {WeekStartPreference} from "@/lib/week-start";

const LANGUAGE_LABELS: Record<Locale, string> = {
  fr: "Français",
  en: "English",
  de: "Deutsch",
  "pt-BR": "Português (Brasil)",
  it: "Italiano",
  es: "Español",
};

/** `""` = “we don’t know yet”: the theme only exists on the client side, and
    no segment must light up before editing (see `mounted`). */
type ThemeValue = "light" | "dark" | "system" | "";

/** Account → Preferences: how minddy looks and how the keyboard sends.
    What issues do moved to the Issues and Smart Fill tabs (MIN-737); each
    Appearance row is also a ⌘K destination of its own. */
export function AccountPreferencesSection() {
  const ta = useTranslations("Account");
  const tTutorials = useTranslations("Tutorials");
  const tLang = useTranslations("Language");
  const tNav = useTranslations("Nav");
  const currentLocale = useLocale() as Locale;
  const router = useRouter();
  const { user, updateUser, updateUserMetadata } = useAuth();
  // The theme is an ACCOUNT setting: the hook persists the choice to
  // user_metadata so it follows the account to every device.
  const { theme, setTheme, appearance, setPreset, setTransparency } = useAccountTheme();
  // A DEVICE setting, unlike the theme: the blur depends on the machine.
  const desktopMaterial = useDesktopWindowMaterial();
  const modKey = useModKey();
  const [switchingLocale, setSwitchingLocale] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Theme is only known client-side; wait for mount before highlighting so the
  // active option doesn't mismatch during hydration.
  useEffect(() => setMounted(true), []);

  // The sending shortcut (MIN-287): a mode rather than a Boolean, whose
  // default is that of always.
  const [sendMode, changeSendMode] = useAccountPreference<SendMode>(
    SEND_MODE_META_KEY,
    resolveSendMode,
  );
  const [weekStart, changeWeekStart] = useAccountPreference<WeekStartPreference>(
    WEEK_START_META_KEY,
    resolveWeekStartPreference,
  );
  const [dictationCleanup, setDictationCleanup, ready] = useAccountPreference(
    DICTATION_CLEANUP_META_KEY,
    resolveDictationCleanup,
  );

  // Opening prompts in an agent's app needs an agent connected to the MCP
  // that has such an app (MIN-951).
  const { grants, loading: grantsLoading } = useOAuthGrantsQuery();
  const agentTargets = connectedAgentTargets(connectedAgents(grants));
  const [promptSend, setPromptSend] = useAccountPreference(PROMPT_SEND_META_KEY, resolvePromptSend);
  const [promptSendAgent, setPromptSendAgent] = useAccountPreference<AgentTarget | null>(
    PROMPT_SEND_AGENT_META_KEY,
    resolvePromptSendAgent,
  );
  const canSendPrompts = agentTargets.length > 0;
  // A revoked choice falls back to the first connected app, as delivery does.
  const sendAgent = promptSendAgent && agentTargets.includes(promptSendAgent)
    ? promptSendAgent
    : agentTargets[0];

  const switchLocale = async (locale: Locale) => {
    if (locale === currentLocale || switchingLocale) return;
    setSwitchingLocale(true);
    try {
      await setLocaleCookie(locale);
      if (user) {
        const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
        await updateUser({ data: { ...meta, locale } });
      }
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSwitchingLocale(false);
    }
  };

  // Palettes and glass apply on screen at once; a failed save has already put
  // the previous value back, so only the failure needs saying.
  const changePreset = async (mode: ThemeMode, preset: ThemePresetId) => {
    if (!(await setPreset(mode, preset))) toast.error(ta("themeAppearanceSaveFailed"));
  };
  const changeTransparency = async (enabled: boolean) => {
    if (!(await setTransparency(enabled))) toast.error(ta("themeAppearanceSaveFailed"));
  };

  const showTutorialsAgain = async () => {
    try {
      await updateUserMetadata(withTutorialsReset());
      toast.success(tTutorials("settingsResetDone"));
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const sendModeOptions: SegmentedControlOption<SendMode>[] = [
    { value: "mod-enter", label: ta("sendShortcutModEnter", { mod: modKey }) },
    { value: "enter", label: ta("sendShortcutEnter") },
  ];

  const themeOptions: SegmentedControlOption<ThemeValue>[] = [
    { value: "light", label: tNav("themeLight") },
    { value: "dark", label: tNav("themeDark") },
    { value: "system", label: tNav("themeSystem") },
  ];

  return (
    <>
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountAppearance}
        title={tNav("appearance")}
      >
        <SettingsRow
          anchor={SETTINGS_SECTIONS.accountLanguage}
          htmlFor="account-language"
          label={tLang("title")}
          control={
            <Select
              value={currentLocale}
              onValueChange={(value) => void switchLocale(value as Locale)}
              disabled={switchingLocale}
            >
              <SelectTrigger id="account-language" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {locales.map((code) => (
                  <SelectItem key={code} value={code}>
                    {/* Each name in its own language, so a screen reader
                        pronounces "Deutsch" in German. */}
                    <span lang={code}>{LANGUAGE_LABELS[code]}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />

        {/* First day of the week (MIN-881): an account setting, read by the
            date picker, routines and the activity calendar. */}
        <SettingsRow
          anchor={SETTINGS_SECTIONS.accountWeekStart}
          htmlFor="account-week-start"
          label={ta("weekStartTitle")}
          hint={ta("weekStartHint")}
          control={
            <Select
              value={weekStart}
              onValueChange={(value) => {
                if (isWeekStartPreference(value)) void changeWeekStart(value);
              }}
              disabled={!user}
            >
              {/* Sized to its value: "Language default (Monday)" runs longer
                  than w-48 in de, es, it and pt-BR. */}
              <SelectTrigger id="account-week-start" className="w-auto min-w-48 max-w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WEEK_START_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option === "auto"
                      ? ta("weekStartAuto", {
                          day: weekdayLabel(localeWeekStart(currentLocale), currentLocale),
                        })
                      : weekdayLabel(resolveWeekStart(option, currentLocale), currentLocale)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />

        <SettingsRow
          anchor={SETTINGS_SECTIONS.accountTheme}
          label={ta("themeTitle")}
          hint={ta("themeSyncHint")}
          control={
            <SegmentedControl
              options={themeOptions}
              value={mounted ? ((theme ?? "") as ThemeValue) : ""}
              onChange={(v) => v && setTheme(v)}
              ariaLabel={ta("themeTitle")}
              className="w-60"
            />
          }
        />

        {/* One palette per mode (MIN-696): the active mode's choice repaints
            the app at once, the other one is kept for when it comes back. */}
        <SettingsRow
          anchor={SETTINGS_SECTIONS.accountThemeLight}
          htmlFor="account-theme-light"
          label={ta("themeLightPresetTitle")}
          hint={ta("themeLightPresetHint")}
          control={
            <ThemePresetPicker
              id="account-theme-light"
              mode="light"
              value={appearance.light}
              onChange={(preset) => void changePreset("light", preset)}
            />
          }
        />
        <SettingsRow
          anchor={SETTINGS_SECTIONS.accountThemeDark}
          htmlFor="account-theme-dark"
          label={ta("themeDarkPresetTitle")}
          hint={ta("themeDarkPresetHint")}
          control={
            <ThemePresetPicker
              id="account-theme-dark"
              mode="dark"
              value={appearance.dark}
              onChange={(preset) => void changePreset("dark", preset)}
            />
          }
        />
        <SettingsRow
          anchor={SETTINGS_SECTIONS.accountTransparency}
          htmlFor="account-theme-transparency"
          label={ta("themeTransparencyTitle")}
          hint={ta("themeTransparencyHint")}
          control={
            <Switch
              id="account-theme-transparency"
              checked={appearance.transparency}
              onCheckedChange={(v) => void changeTransparency(v)}
            />
          }
        />
        {desktopMaterial.state?.supported && (
          <SettingsRow
            anchor={SETTINGS_SECTIONS.accountDesktopTransparency}
            htmlFor="account-desktop-transparency"
            label={ta("desktopTransparencyTitle")}
            hint={ta(desktopMaterial.state.reducedTransparency
              ? "desktopTransparencySystemHint"
              : "desktopTransparencyHint")}
            control={
              <Switch
                id="account-desktop-transparency"
                checked={desktopMaterial.state.enabled && !desktopMaterial.state.reducedTransparency}
                disabled={desktopMaterial.state.reducedTransparency}
                onCheckedChange={desktopMaterial.setEnabled}
              />
            }
          />
        )}
      </SettingsGroup>

      {/* Keyboard — only one setting for now, but a subject of its own: the
          send gesture is neither an appearance nor a ticket property. */}
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountKeyboard}
        title={ta("keyboardSectionTitle")}
      >
        <SettingsRow
          label={ta("sendShortcutTitle")}
          hint={ta("sendShortcutDesc", { mod: modKey })}
          control={
            <SegmentedControl
              options={sendModeOptions}
              value={sendMode}
              onChange={(v) => void changeSendMode(v)}
              ariaLabel={ta("sendShortcutTitle")}
              className="w-60"
            />
          }
        />
      </SettingsGroup>

      {/* Coding agent (MIN-951): how a prompt leaves minddy concerns every
          surface that offers one, not issues alone. */}
      <SettingsGroup title={ta("codingAgentSectionTitle")}>
        <SettingsRow
          htmlFor="account-prompt-send"
          label={ta("promptSendLabel")}
          hint={ta(canSendPrompts || grantsLoading ? "promptSendDesc" : "promptSendUnavailable")}
          control={
            <Switch
              id="account-prompt-send"
              checked={promptSend && canSendPrompts}
              onCheckedChange={(v) => void setPromptSend(v)}
              disabled={!ready || !canSendPrompts}
            />
          }
        />

        {promptSend && sendAgent && (
          <SettingsRow
            htmlFor="account-prompt-send-agent"
            label={ta("promptSendAgentLabel")}
            control={
              <Select
                value={sendAgent}
                onValueChange={(v) => void setPromptSendAgent(v as AgentTarget)}
                disabled={!ready}
              >
                <SelectTrigger id="account-prompt-send-agent" className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {agentTargets.map((target) => (
                    <SelectItem key={target} value={target}>
                      <span className="flex items-center gap-2">
                        <McpAgentLogo agent={AGENT_TARGETS[target].logo} className="size-4" />
                        {AGENT_TARGETS[target].label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
        )}
      </SettingsGroup>

      {/* Voice dictation (MIN-773): the cleanup pass after transcription is a
          choice — off, the recognized words are inserted as they are. */}
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountDictation}
        title={ta("dictationSectionTitle")}
      >
        <SettingsRow
          htmlFor="account-dictation-cleanup"
          label={ta("dictationCleanupLabel")}
          hint={ta("dictationCleanupDesc")}
          control={
            <Switch
              id="account-dictation-cleanup"
              checked={dictationCleanup}
              onCheckedChange={(v) => void setDictationCleanup(v)}
              disabled={!ready}
            />
          }
        />
      </SettingsGroup>

      <DictationVocabularySection />

      {/* Feature tutorials (MIN-1034): each opens once per account. This puts
          them all back, for someone who wants to see one again. */}
      <SettingsGroup title={tTutorials("settingsTitle")}>
        <SettingsRow
          label={tTutorials("settingsLabel")}
          hint={tTutorials("settingsHint")}
          control={
            <Button type="button" variant="outline" size="sm" disabled={!ready} onClick={() => void showTutorialsAgain()}>
              {tTutorials("settingsReset")}
            </Button>
          }
        />
      </SettingsGroup>
    </>
  );
}
