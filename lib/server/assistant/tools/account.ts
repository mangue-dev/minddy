import "server-only";
import { getAccountSettings, updateAccountSettings } from "@/lib/server/account-settings";
import { readPlanUsageTool, readUserStatsTool } from "../stats-tools";
import { NUMO_DEFAULT_STATUS_OPTIONS } from "@/lib/numo-default-status";
import { ACCOUNT_THEMES } from "@/lib/account-theme";
import { DARK_THEME_PRESETS, LIGHT_THEME_PRESETS } from "@/lib/theme-presets";
import { WEEK_START_OPTIONS } from "@/lib/week-start";
import { MAX_VOCABULARY_ENTRIES } from "@/lib/dictation-vocabulary";
import { CYCLE_INTENSITIES } from "@/lib/cycle-prefs";
import { locales } from "@/i18n/config";
import { toolError } from "./helpers";
import { defineNumoTool } from "../tool-registry";


export const ACCOUNT_NUMO_TOOLS = [
  defineNumoTool({
    name: "get_account_settings",
    definition: {
      type: "function",
      function: {
        name: "get_account_settings",
        description:
          "Read the current user's own account settings: display name, email (read-only), interface language, display theme, light and dark color palettes, popover transparency, keyboard send shortcut, first day of the week, Numo's memory, background work and default status, the auto-assign preferences, the coding agent preferences (prompt copy auto-start, opening prompts in the agent's app and which app), voice dictation (cleanup, vocabulary), Smart Fill (master, created issues, triage, re-evaluation, titles, relations, objectives, objective names) and issue indexing, the cycle preferences (enabled, duration, start day, intensity, auto-capture), the Inbox notification toggles, the product email lists (onboarding, usage alerts, announcements), analytics consent, and the ids of the projects the user hid. Call this before update_account_settings so you use exact current values.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, ctx) => {
      const r = await getAccountSettings({ userId: ctx.userId, supabase: ctx.supabase });
      return r.ok
        ? { result: { settings: r.settings }, success: true }
        : toolError(r.error);
    },
  }),
  defineNumoTool({
    name: "update_account_settings",
    definition: {
      type: "function",
      function: {
        name: "update_account_settings",
        description:
          "Update the current user's OWN account settings. Only pass the fields to change. Applies to the requesting user only — never another account. The display theme, palettes and transparency are saved on the account, so they apply to every device of the user.",
        parameters: {
          type: "object",
          properties: {
            display_name: {
              type: "string",
              description: "New display name (cannot be empty).",
            },
            locale: {
              type: "string",
              enum: [...locales],
              description: "Interface language.",
            },
            theme: {
              type: ["string", "null"],
              enum: [...ACCOUNT_THEMES, null],
              description:
                "Display theme, saved on the account so every device of the user picks it up. null clears it: devices fall back to their own default.",
            },
            theme_light: {
              type: ["string", "null"],
              enum: [...LIGHT_THEME_PRESETS, null],
              description:
                "Color palette used while the interface is in light mode, independent of the dark one. 'high-contrast-light' raises text and border contrast. null resets it to 'minddy-light'.",
            },
            theme_dark: {
              type: ["string", "null"],
              enum: [...DARK_THEME_PRESETS, null],
              description:
                "Color palette used while the interface is in dark mode, independent of the light one. 'high-contrast-dark' raises text and border contrast. null resets it to 'minddy-dark'.",
            },
            theme_transparency: {
              type: ["boolean", "null"],
              description:
                "Translucent, blurred popovers and menus (true by default). false paints them opaque. null resets it to the default.",
            },
            week_start: {
              type: "string",
              enum: [...WEEK_START_OPTIONS],
              description:
                "The first day of the week for date pickers, routine day lists and the activity calendar. 'auto' (default) follows the interface language: Sunday in English and Brazilian Portuguese, Monday otherwise.",
            },
            numo_memory: {
              type: "boolean",
              description:
                "Numo's memory: when false, Numo neither reads nor saves memories about the user. Existing memories are kept and come back when it is turned on again.",
            },
            numo_background: {
              type: "boolean",
              description:
                "Numo in the background, on by default: when true, Numo acts on workspace events while the user is away and reports in its journal; false turns it off. It needs numo_memory on.",
            },
            numo_default_status: {
              type: "string",
              enum: [...NUMO_DEFAULT_STATUS_OPTIONS],
              description: "The status issues Numo creates land in by default.",
            },
            auto_assign_created: {
              type: "boolean",
              description: "Auto-assign newly created issues to the user.",
            },
            auto_assign_on_start: {
              type: "boolean",
              description:
                "When an unassigned issue moves to in_progress, self-assign it to the user.",
            },
            prompt_copy_auto_start: {
              type: "boolean",
              description:
                "When copying an issue's prompt, move that issue to in_progress.",
            },
            code_auto_fix: {
              type: "boolean",
              description:
                "Turn on auto-fix for each pull request opened during the user's code agent conversations: the agent fixes the CI when it fails, and checks the files the security scan flags. On by default. Applies to pull requests opened from now on.",
            },
            code_auto_merge: {
              type: "boolean",
              description:
                "Turn on auto-merge for each pull request opened during the user's code agent conversations: it merges as soon as it is ready. Off by default. Applies to pull requests opened from now on.",
            },
            code_auto_open_pr: {
              type: "boolean",
              description:
                "Have the prompt that implements an issue ask the coding agent to open the pull request by itself when it is done. Off by default. The repository's own instructions keep priority.",
            },
            dictation_cleanup: {
              type: "boolean",
              description:
                "Clean up voice dictations (punctuation, filler words, self-corrections) before they are inserted. Off inserts the raw transcription.",
            },
            haptics: {
              type: "boolean",
              description:
                "Account → Preferences → Mobile app → Vibrations: vibrate in the iOS app on switches, picked options, tabs and copies, and when an issue or objective is created, an issue is completed or a comment is sent. Has no effect in a browser or the desktop app.",
            },
            dictation_vocabulary: {
              type: "array",
              maxItems: MAX_VOCABULARY_ENTRIES,
              items: {
                type: "object",
                properties: {
                  term: {
                    type: "string",
                    description: "How the word is written (a product name, a person, jargon).",
                  },
                  heardAs: {
                    type: "string",
                    description:
                      "Optional: what transcription writes instead; every whole-word occurrence is replaced by term.",
                  },
                },
                required: ["term"],
              },
              description:
                "The dictation vocabulary. REPLACES the whole list: read it with get_account_settings and resend the entries to keep. An empty list clears it.",
            },
            smart_fill: {
              type: "boolean",
              description:
                "Master switch for Smart Fill. When enabled, it can infer missing priority, effort, categories and objective from issue title and description.",
            },
            smart_fill_created: {
              type: "boolean",
              description:
                "Automatically run Smart Fill on eligible newly created issues that are not in triage.",
            },
            smart_fill_triage: {
              type: "boolean",
              description:
                "Automatically run Smart Fill on eligible triage issues and promoted feedback.",
            },
            smart_fill_reevaluate: {
              type: "boolean",
              description:
                "Let Smart Fill read an issue again five minutes after its title or description stops changing, and update the priority, effort, categories or objective nobody set by hand. Requires smart_fill.",
            },
            smart_fill_title: {
              type: "boolean",
              description:
                "Let Smart Fill write the title of an issue created with an empty title, from its description, and keep it up to date on re-evaluation until someone edits it. On by default. Requires smart_fill.",
            },
            smart_fill_relations: {
              type: "boolean",
              description:
                "Let Smart Fill link a saved issue to related issues and dependencies (related, blocks, blocked by). Requires smart_fill.",
            },
            smart_fill_objectives: {
              type: "boolean",
              description:
                "Let Smart Fill complete the objectives the user creates: color and target date. On by default. Requires smart_fill.",
            },
            smart_fill_objective_name: {
              type: "boolean",
              description:
                "Let Smart Fill write the name of an objective created without one. On by default. Requires smart_fill.",
            },
            issue_indexing: {
              type: "boolean",
              description:
                "Allow embedding vectors of the user's issues (used to find related issues and to search issues by meaning). Independent of smart_fill; off means no vectors are generated and search uses words only.",
            },
            cycles_enabled: {
              type: "boolean",
              description:
                "Enable the personal cross-project cycle (the user's week/fortnight).",
            },
            cycle_duration_weeks: {
              type: "number",
              enum: [1, 2],
              description: "Cycle length: 1 week or 2 weeks.",
            },
            cycle_start_dow: {
              type: "number",
              description:
                "ISO day the cycle starts on: 1 = Monday … 7 = Sunday.",
            },
            cycle_intensity: {
              type: "string",
              enum: [...CYCLE_INTENSITIES],
              description:
                "Personal pace preference — sets the cycle's capacity target.",
            },
            cycle_upcoming_count: {
              type: "number",
              description:
                "How many upcoming cycles to keep created ahead (1–4).",
            },
            cycle_auto_capture_started: {
              type: "boolean",
              description:
                "Capture an uncycled assigned issue into the current cycle when it starts.",
            },
            cycle_auto_capture_completed: {
              type: "boolean",
              description:
                "Capture an uncycled assigned issue into the current cycle when it completes.",
            },
            notif_assigned: {
              type: "boolean",
              description: "Inbox: notify when an issue is assigned to the user.",
            },
            notif_mention: {
              type: "boolean",
              description: "Inbox: notify when the user is mentioned.",
            },
            notif_comment: {
              type: "boolean",
              description: "Inbox: notify on comments on what the user follows.",
            },
            notif_agent: {
              type: "boolean",
              description:
                "Inbox: notify when Numo waits for the user's answer in a comment thread.",
            },
            notif_routine: {
              type: "boolean",
              description:
                "Inbox: notify when a run of one of the user's routines fails or cannot start.",
            },
            notif_pr_opened: {
              type: "boolean",
              description: "Inbox: notify when a pull request opens in a project the user belongs to.",
            },
            notif_pr_review_requested: {
              type: "boolean",
              description: "Inbox: notify when someone requests the user's review on a pull request.",
            },
            notif_pr_approved: {
              type: "boolean",
              description: "Inbox: notify when the user's pull request is approved.",
            },
            notif_pr_changes_requested: {
              type: "boolean",
              description: "Inbox: notify when a reviewer requests changes on the user's pull request.",
            },
            notif_pr_merged: {
              type: "boolean",
              description: "Inbox: notify when the user's pull request is merged.",
            },
            notif_pr_checks_failed: {
              type: "boolean",
              description: "Inbox: notify when the CI fails on the user's pull request.",
            },
            notif_feedback: {
              type: "boolean",
              description: "Inbox: notify on feedback-board activity.",
            },
            notif_page: {
              type: "boolean",
              description:
                "Inbox: notify on wiki-page activity — the user is mentioned in a page, or someone comments on a page they wrote or on a thread they took part in.",
            },
            notif_numo: {
              type: "boolean",
              description:
                "Inbox: receive the notes Numo writes for the user with notify_me, in conversations and routines.",
            },
            notif_code_agent: {
              type: "boolean",
              description:
                "Banner and push: notify when a coding agent (Claude Code, Codex) finishes, fails or waits for the user in one of their conversations.",
            },
            email_onboarding: {
              type: "boolean",
              description: "Email: receive the getting-started email minddy sends an hour after sign-up.",
            },
            email_alerts: {
              type: "boolean",
              description: "Email: receive usage alerts, such as reaching the monthly AI usage limit.",
            },
            email_announcements: {
              type: "boolean",
              description: "Email: receive announcements of major features and betas.",
            },
            analytics_consent: {
              type: ["string", "null"],
              enum: ["accepted", "declined", null],
              description:
                "The user's product-analytics consent (cookies, PostHog). 'accepted' enables measurement, 'declined' turns it off, null clears the stored answer (they will be asked again).",
            },
            hide_project_ids: {
              type: "array",
              items: { type: "string" },
              description:
                "Projects to hide from the user's sidebar and project lists (ids from list_projects). Hiding is personal: access, members and content stay the same for everyone.",
            },
            show_project_ids: {
              type: "array",
              items: { type: "string" },
              description: "Hidden projects to show again (ids from hidden_project_ids).",
            },
          },
        },
      },
    },
    execute: async (args, ctx) => {
      const r = await updateAccountSettings({
        userId: ctx.userId,
        input: args,
        supabase: ctx.supabase,
      });
      return r.ok
        ? { result: { settings: r.settings }, success: true }
        : toolError(r.error);
    },
  }),
  defineNumoTool({
    name: "get_user_stats",
    definition: {
      type: "function",
      function: {
        name: "get_user_stats",
        description:
          "Read the current user's personal performance statistics, read-only — the numbers of the Statistics page: active days over the last ~12 months, current and longest streaks, all-time totals since signup (issues created, issues completed, notebook tasks completed), completions of the last 7 days against the previous 7, the current workload (open and in-progress issues assigned), the median time per ticket by effort (a size flagged estimated has no completed issue yet: its time is scaled from the measured sizes, so call it an estimate), and the top completed projects and categories. Use it when the user asks 'what are my stats?', about their productivity, pace or rhythm. Read-only: it cannot change any setting.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, ctx) => {
      const r = await readUserStatsTool({
        userId: ctx.userId,
        supabase: ctx.supabase,
        timezone: ctx.timezone,
      });
      return r.ok
        ? { result: { stats: r.stats }, success: true }
        : toolError(r.error);
    },
  }),
  defineNumoTool({
    name: "get_plan_usage",
    definition: {
      type: "function",
      function: {
        name: "get_plan_usage",
        description:
          "Read the current user's plan consumption, read-only: the AI budget spent in the current billing window (used and remaining percent, with the underlying USD), the spend per segment (routines, Numo, dictation, feedback, automations), and the forecast at the current pace: on track, tight, short (the budget runs out before the reset, with the date) or exhausted. Use it when the user asks what their plan was used for, what their budget looks like or whether it will last until the reset; when the forecast is short, say so and when. Speak of the budget in percent, never in dollars. list_routine_runs tells what a routine recently did. Read-only: it cannot change the plan, the budget or any setting.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, ctx) => {
      const r = await readPlanUsageTool({ userId: ctx.userId });
      return r.ok
        ? { result: { usage: r.usage }, success: true }
        : toolError(r.error);
    },
  }),
];
