# Feature tutorials

A feature tutorial opens the first time a person meets a major feature: a
code-built animation, two sentences and, where there is something to do, a
button that does it. It opens beside the feature's control as a popover on a
desktop and as a bottom sheet in the mobile layout. Each one opens once per
account.

This guide covers how the system works and how to add, change, remove and
maintain a tutorial.

## How it works

| Piece | File |
| --- | --- |
| The list of tutorials and the seen state | `lib/feature-tutorials.ts` |
| Which tutorial is open | `lib/feature-tutorial-queue.ts` |
| One anchor: eligibility, analytics, the write | `components/tutorials/use-feature-tutorial.ts` |
| The surface and the wrapper placed at a control | `components/tutorials/feature-tutorial.tsx` |
| Icon, copy keys and figure of each tutorial | `components/tutorials/registry.tsx` |
| Animated figures | `components/tutorials/figures/` |
| Copy | the `Tutorials` namespace of `messages/*.json` |

**Seen state.** The ids of the tutorials an account has seen are stored in
`user_metadata.feature_tutorials_seen`, so the state follows the account to
every device. An id that no longer exists is ignored when read and dropped at
the next write: removing a tutorial needs no data cleanup. **Preferences →
Tutorials → Show again** empties the list.

**When one opens.** A `<FeatureTutorial>` wrapper is an anchor. Its tutorial
opens when all of these hold:

- the anchor's own `enabled` condition (the person can use the feature here);
- the account has not seen it;
- the app reached its first content and no first-run page covers it;
- the anchor has been on screen for `TUTORIAL_OPEN_DELAY_MS`;
- no other tutorial is open, and `TUTORIAL_COOLDOWN_MS` has passed since the
  person closed the last one.

Two anchors on the same screen therefore open one after the other, never
together. The pause is a few seconds: long enough that two popovers do not
swap under the pointer, short enough that the next screen's tutorial still
opens for someone who creates an issue and opens it straight away.

**Sequences.** A wrapper with `after="<id>"` continues another tutorial on the
same screen: it waits until the account has seen that one, then opens as soon
as the person closes it, without the pause. The issue creation dialog shows
Smart Fill, then automatic assignment this way, and the issue panel the plan, then git.

**Closing.** The action button, **Got it**, Esc and a click outside all close
the tutorial and record it as seen. The popover never takes the focus, so a
person typing in a form keeps typing.

**Analytics.** `feature_tutorial_shown`, `feature_tutorial_action` and
`feature_tutorial_dismissed` carry the tutorial id.

## Add a tutorial

1. Add its id to `FEATURE_TUTORIAL_IDS` in `lib/feature-tutorials.ts`.
2. Write its figure in `components/tutorials/figures/` (see below).
3. Add its entry to `FEATURE_TUTORIALS` in `components/tutorials/registry.tsx`:
   icon, title key, body key and the figure, loaded with `next/dynamic`.
4. Add the title and body to the `Tutorials` namespace of all six catalogs,
   following [localization and copy](localization-and-copy.md). The title
   names the feature. The body says what the person does and what the feature
   then does, in two sentences at most.
5. Wrap the control where the feature is first met:

   ```tsx
   <FeatureTutorial
     id="smart-fill"
     enabled={open}
     action={smartFill ? undefined : { label: t("smartFillTurnOn"), run: () => setSmartFill(true) }}
   >
     <SmartFillCompact … />
   </FeatureTutorial>
   ```

Rules for the wrapper:

- **`enabled`** is true only while the control is usable: the dialog is open,
  the person has the role the action needs.
- **`action`** does the feature itself, from the state the person is in. Reuse
  the handler and the label the control already has. Leave it out when there
  is nothing to do, such as a feature that is already on; the tutorial then
  closes on **Got it**.
- The children render inside a box-less `<span>`. A control that must stay the
  direct child of its parent (a Radix `asChild` trigger) is wrapped one level
  up, around its menu or tooltip.
- A tutorial can have several anchors, one per place the feature is met. It
  opens at the first one the person reaches and never again.
- **`after`** orders two tutorials of one screen. Pass it only where the
  earlier tutorial has an anchor that can open, or this one never will.

## Write a figure

A figure shows the feature with the app's own components (`IssueCardFace`,
`SmartFillSweep`, `StatusIndicator`), in the demo world of
`components/marketing/figures/figure-world.ts`.

- Draw it inside `FigureStage`, which sizes the frame, hides the drawing from
  assistive technology and carries the replay button. The body text is the
  figure's text alternative.
- Drive it with `useTutorialSteps(length, stepMs)`. It plays the steps once and
  rests on the last one, which must show the outcome. Under reduced motion it
  shows that last step alone. Keep the whole run under five seconds: nothing
  loops, so no pause control is needed (WCAG 2.2.2).
- Text in a figure comes from the `Tutorials` namespace (`figure…` keys) or
  from the namespace of the real control it draws.

## Change or remove a tutorial

- **Copy or figure:** edit the catalogs or the figure. People who have seen
  the tutorial do not see it again.
- **Show a reworked tutorial to everyone again:** give it a new id, and remove
  the old one.
- **Remove:** delete the wrapper(s), the registry entry, the figure, the id and
  its catalog keys in all six locales. `lib/i18n-unused-keys.test.ts` fails on
  keys left behind.

## Keep tutorials current

A tutorial describes a feature in its own words, so it goes stale when the
feature changes. When a pull request changes one of these features, review its
tutorial in the same pull request:

| Tutorial | Check it when this changes |
| --- | --- |
| `smart-fill` | what Smart Fill sets, the creation dialog (`components/create-issue-dialog.tsx`) |
| `smart-assign` | assignment rules, the assignee control of the creation dialog (`components/create-issue-dialog.tsx`) |
| `git-link` | the branch and pull request rules (`lib/server/git/commit-ingest.ts`), the issue menu |
| `issue-plan` | the plan prompt and the Plan tab (`components/issue-plan.tsx`) |
| `share` | the Share button (`components/project-share-button.tsx`), who may invite, the invite form and link of `components/project-members.tsx` |
| `mentions` | mention suggestions and mention notifications, the comment field of an issue (`components/issue-side-panel.tsx`) and of a page (`components/pages/page-comment-thread.tsx`) |

Check that the body still states what the code does, that the figure still
draws the control as it looks, and that the action still does the feature.
To see a tutorial again while working on it, use **Show again** in
Preferences.
