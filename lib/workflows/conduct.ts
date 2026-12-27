/**
 * What an agent is told around a workflow's own instructions (MIN-1284), the
 * same for minddy's workflows and a project's. `minddy_get_workflow` returns
 * it, to a person's conversation and to a routine's run.
 */

const CARD = `
## Finish with one result card

End by calling \`minddy_publish_result\` once. The person reads the card first, often on a phone, and may read nothing else. Then write one or two sentences at most: do not repeat the card in your message.

- Write all of it in the person's language, \`type\` included, for someone who did not follow your work. Short sentences, no jargon they did not use. Leave out how you worked, unless it limits the result.
- \`type\` names the kind of result in one to three words. \`conclusion\` is one sentence that says the outcome, not that the work is done.
- \`blocks\` hold what supports the conclusion, in the order that matters to the person:
  - \`arguments\`: reasons for or against, and what you propose instead;
  - \`findings\`: problems found, each with your word for its severity, a \`level\` that gives its color, where it is and what became of it. When you found none, do not invent an item: say what you checked in a \`text\` block;
  - \`options\`: two to four approaches, one \`recommended\` at most;
  - \`measures\`: numbers before and after. Only numbers you measured;
  - \`text\`: Markdown for everything else.
- Use the fewest blocks that make the point, usually one or two. An item's title must be understood without its detail, without a final period; its detail is one or two sentences.
- \`records\` lists what you created or changed: the pull request, issue, page or workflow, by the id minddy returned. minddy shows their title and state, so do not repeat them. Leave out what you only read.
- Do not write that the person can create an issue or save a page: minddy adds those buttons.

If the work stops early, publish what is established and say what is missing. When the person asks for more after the card, answer normally; publish another card only if the outcome changed.
`.trim();

const WITH_A_PERSON = `
## Work with the person

Use your question tool when you have one, one question at a time, and wait for the answer. Do not ask permission for a step the workflow already includes. The instructions below come before your habits, but not before what the person asks in this conversation, nor before the repository's rules.
`.trim();

const ALONE = `
## Nobody is present

A routine started this run: no one will answer. Never ask a question and never wait. When a step asks the person something, choose the most careful answer, note it in one line and go on. Do nothing that cannot be undone, and nothing the workflow leaves to the person: put each decision that remains in the card, as a finding or an item whose status says it is to decide. When a previous run left its pull request open, do not open a second one for the same problem.
`.trim();

export interface WorkflowBriefInput {
  title: string;
  instructions: string;
  /** What the person expects at the end, when the workflow says it. */
  result: string;
  changesCode: boolean;
  /** Passed back in the card, so its buttons know the method. Null when nothing offers it: writing a workflow, or a copy whose original is gone. */
  id: string | null;
  /** A routine follows it. */
  unattended: boolean;
}

export function workflowBrief(workflow: WorkflowBriefInput): string {
  const frame = [
    `# Workflow: ${workflow.title}`,
    workflow.unattended ? ALONE : WITH_A_PERSON,
    workflow.changesCode
      ? "This workflow may change the repository. Deliver changes in a pull request, never on the default branch."
      : "This workflow does not change the repository: read it, but leave its files, branches and commits as they are.",
    CARD,
  ];
  frame.push(workflow.id
    ? `Pass \`workflow: "${workflow.id}"\` to \`minddy_publish_result\`.`
    : "Leave `workflow` out of the card.");
  if (workflow.result) frame.push(`The person expects this result: ${workflow.result}`);
  frame.push("## The method", workflow.instructions);
  return frame.join("\n\n");
}
