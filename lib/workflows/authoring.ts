import { WORKFLOW_ICONS, WORKFLOW_LIMITS } from "./schema";

/**
 * The method an agent follows to create or change a workflow (MIN-1284). It is
 * not in the collection: "New workflow" and "Edit" open a conversation that
 * reads it through `minddy_get_workflow`.
 */
export const AUTHORING_WORKFLOW_ID = "write-workflow";

/** How each field of a workflow is written, for every method that saves one. */
export const WORKFLOW_WRITING = `
In the person's language:

- \`title\`: two to four words, the action itself ("Review a migration").
- \`summary\`: one sentence, what it does for the person.
- \`steps\`: two to five. What the person will see happen, one sentence each. No technical detail.
- \`result\`: what they get at the end, in a few words ("An opinion: merge, fix or split").
- \`icon\`: one of ${WORKFLOW_ICONS.join(", ")}.
- \`category\`: \`think\` (decide before doing), \`check\` (find problems), \`improve\` (make something better), \`understand\` (explain).
- \`changes_code\`: true only when the agent edits the repository.
- \`repeatable\`: true when doing it again every week or month makes sense.
- \`instructions\`: Markdown for the agent, up to ${WORKFLOW_LIMITS.instructions} characters.

Good instructions:

- tell the agent what to look at, what decides, and when to stop, rather than how to use its tools;
- give the project's real paths, commands and thresholds, once you have checked that they exist;
- say what the agent must leave to the person;
- end with what the result card must contain: its conclusion, which blocks and in which order;
- stay true in six months: no date, no version and no passing state of the project;
- hold no secret, token or personal data. A workflow can be shared by a link.

minddy already tells the agent how to ask questions, how to publish the card and how to behave in a routine. Do not repeat it.
`.trim();

export const AUTHORING_INSTRUCTIONS = `
Help the person write down a method that an agent will follow again and again, then save it in their project.

## 1. Understand the method

Start from what the person said. Look at the project for what they did not say: how they do it today, the past mistakes the method must prevent, the commands and folders it will use. To change an existing workflow, first read it with \`minddy_get_workflow\` and \`edit: true\`, then change only what they ask for.

Ask at most three questions, one at a time, and only about a choice that changes the method: what counts as a failure, what the agent may do alone, what the person wants in hand at the end. Offer answers. Never ask for the name, the icon, the category or the steps: propose them yourself.

## 2. Write it

${WORKFLOW_WRITING}

## 3. Save it

Save with \`minddy_create_workflow\`, or \`minddy_update_workflow\` with the version you read. If minddy answers that the version is out of date, read the workflow again and apply the change to it.

Do not ask for approval before saving: the person reads the workflow in minddy and can undo a change. Do not change the repository.

## Result

- Type: the person's words for "Workflow created" or "Workflow changed".
- Conclusion: what the workflow does, or what is different now, in one sentence.
- For a change, an \`arguments\` block with one item per change, \`added\`, \`changed\` or \`removed\`. For a new workflow, an \`arguments\` block only for a choice you made that the person may want to know, with \`added\`.
- The workflow as a record, with the \`version\` minddy returned.
`.trim();
