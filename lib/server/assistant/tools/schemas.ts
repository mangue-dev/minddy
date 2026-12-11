import "server-only";

/**
 * Numo cites what it writes about as typed mentions (MIN-734), in every
 * Markdown it stores, not only in its replies: the app renders each as a live
 * pill and a mentioned member is notified. Appended to every markdown field
 * (MIN-1001): the types, labels and date forms are in the prompt's Mentions
 * rule, so each copy keeps the format only.
 */
export const MENTIONS_IN_MARKDOWN =
  " Cite each record whose id you resolved, and each specific day, as a typed mention " +
  "('[@Label](mention:<type>/<id>)', '[@](mention:date/YYYY-MM-DD)'; see the Mentions rule). " +
  "Never invent an id.";

/**
 * Numo illustrates what it writes (MIN-1030): appended to the Markdown fields
 * that show images. The rule itself is in the prompt (Images).
 */
export const IMAGES_IN_MARKDOWN =
  " When an image illustrates the text, show it on its own line as '![alt](src)', with a src " +
  "from a read or from embed_image (see the Images rule).";

/** The extra replacements of the three passage-edit tools (issue, page, notebook). */
export const TEXT_EDITS_PROPERTY = {
  type: "array",
  items: {
    type: "object",
    properties: {
      old_string: { type: "string" },
      new_string: { type: "string" },
      replace_all: { type: "boolean" },
    },
    required: ["old_string", "new_string"],
  },
  description:
    "MORE replacements in the same call, after old_string → new_string (which is edit 1): applied in order, each on the result of the previous one, all or nothing — if one does not match, nothing is written and the error names it. 50 replacements in all at most.",
};
