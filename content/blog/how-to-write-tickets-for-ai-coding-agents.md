Write the ticket for a new teammate who cannot ask you questions: the problem, the expected behavior, the constraints and how to check the result. A coding agent such as Claude Code, Codex or Cursor reads the repository on its own, so spend the ticket's words on what the code cannot tell it.

## What does an agent need that the code does not say?

A teammate who reads a vague ticket asks you about it. An agent usually starts working with what it has and fills each gap with a guess. Its guesses are worst on the things only you know:

- **Why the change is needed**, and who runs into the problem.
- **What done looks like**, described from outside the code: what a user sees, what a command prints, what an endpoint returns.
- **What must not change**: a public API, the database schema, links already sent by email, a file another team owns.
- **Decisions already made**: the library to use, the approach you tried and dropped, and why.

It does not need file paths you guessed, a list of conventions the repository already documents in a file such as `AGENTS.md` or `CLAUDE.md`, or a step-by-step implementation it will work out again after reading the code.

## What does a good ticket look like?

```markdown
## Problem
People invited by email land on an empty dashboard after they accept.
They only see the project they were invited to after a reload.

## Expected behavior
Accepting an invitation opens the invited project's board.

## Constraints
- Keep the invitation link format: links already sent must keep working.
- No new database column.

## Acceptance checks
- [ ] Accepting an invitation opens the invited project's board.
- [ ] An expired invitation still shows the current error page.
- [ ] A regression test covers the redirect.

## Out of scope
- Inviting several people at once.
```

The problem states what happens today, so the agent can reproduce it before changing anything. The constraints rule out the shortcuts that would pass the checks and break something else. The out-of-scope line stops the agent from fixing a neighboring problem you did not ask about, which you would then have to review.

## Should the ticket include an implementation plan?

For a change that touches several files, yes, but have the agent write it. Ask it to read the repository and propose a plan without coding, review that plan, then ask it to implement. A plan written without reading the code names files and functions that may not exist, and the agent will follow it anyway.

Keep the plan in the ticket as a checklist. You see how far the work has gone, and the next session, or another agent, starts from the tasks still open instead of from the beginning.

## How do you write acceptance checks an agent can verify?

Each check should be something the agent can run or observe: a command and its output, a test that must pass, a URL and what the page shows. "Works well on mobile" cannot be checked. "At 375 pixels wide, the table scrolls sideways and the page does not" can.

For a bug, ask for a regression test that fails before the fix. Name the test suites that must still pass. Ask the agent to list what it could not verify, such as a screen it could not open in a browser, rather than tick that box anyway.

## How big should one ticket be?

One ticket should produce one pull request you can review in one sitting. Split it when the acceptance checks cover unrelated screens, or when the out-of-scope list is longer than the scope. An agent produces a 2,000-line diff as readily as a 50-line one, and reviewing it is still your job.

## How do you hand the ticket to the agent?

Pasting the ticket into the agent's session works. What gets lost is the other direction: decisions made while chatting with the agent stay in that chat unless someone writes them back into the ticket. Two habits help:

- **Connect the agent to your tracker through MCP**, so it reads the ticket itself and updates the plan as it goes. GitHub, Linear, Atlassian and minddy publish MCP servers for their trackers; this [list of issue trackers for AI coding agents](/best/issue-trackers-for-ai-coding-agents) links to each vendor's own page.
- **Put the ticket identifier in the branch name or the pull request**, for example `Fixes MIN-42`, so the pull request is linked back to the ticket.

In minddy, the issue's **Copy as prompt** menu builds the prompt for you, with a choice of **Generate a plan**, **Implement the issue** or **Verify the implementation**. The plan is a Markdown checklist on the issue, and an agent [connected through the minddy MCP server](/mcp) marks its tasks in progress or done as it works. See [Maintain an implementation plan](/docs/issues#implementation-plans) and [Hand an issue to an external coding agent](/docs/code-work#external-coding-agents).
