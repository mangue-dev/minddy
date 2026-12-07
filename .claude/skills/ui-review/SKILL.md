---
name: ui-review
description: Final review of a Minddy screen, component or interface change before it ships. Use it before delivering any UI work (a new screen, a redesigned panel, a dialog, a settings page, a marketing section), when asked to review or audit an interface, or when a screen feels busy, decorated or "AI-generated", with too many badges, labels, cards, gradients or icons. It checks that every element serves the user and points to DESIGN.md for Minddy's visual rules and to no-slop-writing for its text.
---

# UI review

Run this once the screen works, before you call the work done. It is the last
pass, not a design brief, and it holds only the review grid. The rules live in
two places, and this skill links to them instead of repeating them:

- [DESIGN.md](../../../DESIGN.md): what is specific to Minddy (tokens and
  color, type, layout, components, icons, motion, copy conventions).
- [no-slop-writing](../no-slop-writing/SKILL.md): how any visible text is
  written, with its pattern catalog and per-language tells.

A row below states a rule in full only when no other file holds it. Keep it
that way: when such a rule becomes specific to Minddy (a token, a component),
move it to DESIGN.md and leave a link here.

## The question behind every row

Each element on the screen must help the user see what the tool does, where
they are, or what to do next. A border, animation, badge, label, icon or
sentence that does none of these goes. Remove it rather than restyle it. "It
looked too plain without it" is not a reason to keep anything.

## The grid

### 1. Motion and decoration

- **Pass:** every animation, gradient, shadow and border shows a state change
  or a hierarchy.
- **Red flags:** an entrance animation on static content, scroll effects, a
  glow or pulse, frosted glass on a surface that does not float, a border that
  only fills space.
- **Rule:** DESIGN.md, [Interaction › Motion](../../../DESIGN.md#interaction)
  (durations, springs, motion never carries state alone) and
  [Tokens and color › Transparency](../../../DESIGN.md#tokens-and-color)
  (glass belongs to floating surfaces).

### 2. Eyebrows

- **Pass:** a heading stands on its own.
- **Red flags:** a small uppercase, tracked or monospace label above a heading
  or a card ("01 — Overview", "// Status", "Section 2"), or section numbers
  where there are no steps.
- **Rule (held here):** no eyebrow. If the heading needs one to make sense,
  rewrite the heading. Monospace is for code, identifiers and key caps. Real
  data shown near a title, such as an issue identifier (`MIN-42`), is content,
  not an eyebrow.

### 3. Badges and status

- **Pass:** a badge, pill, dot or count marks a state that is exceptional,
  changing or asks for attention: an error, a lost connection, work in
  progress, unread items.
- **Red flags:** a badge for the normal, permanent state ("Active",
  "Connected", "Synced", "Verified", "Live"), a pulsing dot on something
  static, a count of zero.
- **Rule (held here):** the normal state shows nothing. Only work in flight
  moves, as DESIGN.md
  [Feedback, loading and empty states](../../../DESIGN.md#feedback-loading-and-empty-states)
  describes. Issue fields use the indicators listed under
  [Components](../../../DESIGN.md#components), not a badge. `countBadges` in
  `components/nav-badge.tsx` is the model: at zero the row stays bare.

### 4. Context leakage

- **Pass:** the text talks about the user's task.
- **Red flags:** the stack or the architecture ("Processed locally", "Built
  with…", a provider name), words from the ticket, plan or prompt that built
  the screen ("Real data, no mocks", a brief's slogan), a column or field name
  used as a label, server state the user cannot act on.
- **Rule:** no-slop-writing, "Notes for the developer" and "Leaked
  internals" ([patterns E2 and E3](../no-slop-writing/references/patterns.md#e-leftovers)),
  and DESIGN.md [Copy](../../../DESIGN.md#copy). Reread every string you wrote
  against the ticket: a phrase lifted from it was addressed to you, not to the
  user.

### 5. Tone

- **Pass:** literal copy: a verb and its object on buttons, a noun on headings,
  plain sentences elsewhere.
- **Red flags:** marketing verbs (supercharge, unleash, elevate; booster,
  libérer, sublimer), a welcome line above a list, a hint that repeats its
  button, a disabled button whose label is an instruction.
- **Rule:** no-slop-writing (the emphasis budget, patterns
  [B1, B3](../no-slop-writing/references/patterns.md#b-inflation) and
  [F2, F3](../no-slop-writing/references/patterns.md#f-wrong-reader), French
  vocabulary in [languages.md](../no-slop-writing/references/languages.md)),
  and the register of each locale in
  [docs/localization-and-copy.md](../../../docs/localization-and-copy.md).

### 6. Containers

- **Pass:** spacing, dividers and type size structure the screen, and the main
  content gets the room.
- **Red flags:** a card inside a card, a bordered box around a single control,
  a grid of identical bordered cards, a colored tab or notch on a card's edge.
- **Rule (held here):** one level of card at most; group with space and
  headings first. The floating pane is already the container
  ([Direction](../../../DESIGN.md#direction): content first), and settings use
  the `SettingsGroup` family from
  [Components](../../../DESIGN.md#components) rather than boxes drawn by hand.

### 7. Icons and emoji

- **Pass:** icons come from the one set, and each one helps recognize an
  action or an object.
- **Red flags:** emoji in a button, menu item, heading, toast or empty state;
  an icon in front of every heading or list item; a second icon set.
- **Rule:** DESIGN.md [Icons](../../../DESIGN.md#icons) (Hugeicons through
  `AppIcon`, sizes, never meaning alone). Held here: no emoji in the
  interface's own text. Emoji a user typed or picked (page icons, reactions,
  content) are content.

### 8. Palette

- **Pass:** colors come from tokens, and lavender appears where the tokens put
  it (the primary action, focus, the brand), with one accent action per view.
- **Red flags:** a hex, `oklch()` or Tailwind palette class in a component; a
  gradient, blurred blob, "aurora" or glow; violet or indigo added as
  decoration beyond `primary` and `brand`. The overcorrection is a red flag
  too: cream or beige backgrounds, serif headings in the app, terracotta or
  sage accents, `//` in headings.
- **Rule:** DESIGN.md [Direction](../../../DESIGN.md#direction) (restraint,
  one accent action per view), [Tokens and color](../../../DESIGN.md#tokens-and-color)
  and [Type, shape and spacing](../../../DESIGN.md#type-shape-and-spacing)
  (Instrument Serif stays a rare editorial accent).

## How to run it

1. Review what the user will see: the rendered screen when you have it
   (light and dark, desktop and mobile layout), otherwise the components read
   together with their catalog strings.
2. Go through the grid for every element you added or changed. A problem you
   find in untouched code nearby goes in your report, not in this change.
   A pattern the product already uses on purpose is not a finding, and new
   code may follow it: the grid catches decoration a change adds, it does not
   reopen settled design. On existing screens, report only real defects
   (wrong or stale copy, untranslated text, a control or glyph with no name).
3. For each finding, remove first. Replace an element only when it carries
   information the user needs.
4. Finish the text with the Verify checklist of no-slop-writing, and the
   component choices with DESIGN.md.
5. Report each finding as one line (element, row of the grid, what you did).
   A pull request description says the review ran and lists what it removed.

The test for a borderline case: if an element only shows that its author
knew how to build it, delete it.

## Source

Adapted from [LLM UI Smells & How to Avoid Them](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb)
to Minddy's rules. It replaces the one-off audit of MIN-1047 with a review
that runs on every screen.
