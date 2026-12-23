Keep two lists: an inbox where every idea and bug lands in a few seconds, and a short list of what you will work on this week. Labels, priorities and a long backlog help only once the inbox is too long to read in one go.

## Why do solo developers lose track of tasks?

Usually not for lack of a tool. A bug report arrives by email, an idea goes into a notes app, a `TODO` comment stays in the code, and a half-finished branch waits on your machine. Each place works, but nothing shows all of it at once, so the next task is whatever you remember first.

The other cause is a single list that holds everything. When "fix the login crash" sits between forty ideas, deciding what to do next takes longer than doing it.

## What system works for one person?

1. **Capture in one place, fast.** Anything you might do goes into the inbox, from the keyboard or the phone, in under ten seconds. If capturing takes longer, you will skip it.
2. **Pick the week's work once a week.** Read the inbox, choose a handful of items you expect to finish, and leave the rest. Delete what you no longer care about.
3. **Work on one item at a time.** Finish it or put it back in the inbox with a note on where you stopped.
4. **Decide a rule for bugs in advance.** For example: a bug a user reported goes before any new feature. A rule saves you from deciding again each time.

## Do you need an issue tracker when you work alone?

Not at the start. Here is when each option stops being enough:

| Option | Works well when | Becomes a problem when |
| --- | --- | --- |
| A `TODO.md` file in the repository | One project, tasks only you read | You need history, due dates or a link from a commit to a task |
| A notes app | Ideas and personal reminders | Tasks need a status, or users report bugs you must follow up |
| GitHub Issues | Your code is on GitHub and issues are public or private to you | Ideas and personal tasks clutter the repository, or several projects need one view |
| An issue tracker | Several projects, user reports, an AI coding agent working on tasks, or a first collaborator | You spend more time sorting issues than closing them |

The last column is the signal to move. Switching earlier adds fields to fill in without removing any work. If you are weighing the GitHub row, [Is GitHub Issues enough for project management?](/blog/is-github-issues-enough) goes through it need by need. If a coding agent will work on the tasks, [write the tickets for it](/blog/how-to-write-tickets-for-ai-coding-agents) first.

## How do you keep a quick list and a tracker in sync?

Give each one a job. The quick list holds thoughts and small steps. A task becomes an issue when it needs more than one sitting, needs a branch, or came from a user who expects an answer. When you promote a task, remove it from the list, so each task exists in one place only.

Link commits to issues by putting the issue's identifier in the commit message or the branch name. The issue then shows its own history, and you do not have to update its status by hand.

## How does minddy handle this?

minddy separates the two lists in the same way. The [task notebook](/docs/task-notebook) is a private page of checkboxes that opens with Command+Shift+K on macOS or Ctrl+Shift+K on Windows and Linux, and **Promote to issue** asks Numo, minddy's assistant, to turn a task into an issue in one of your projects. A [personal cycle](/docs/personal-cycle) of one or two weeks fills itself from the issues assigned to you, and unfinished issues move to the next cycle at its start.

When a repository is linked, a commit that names `MIN-42` moves that issue to **In progress**, and a commit with `Fixes MIN-42` on the default branch moves it to **Done**; see [Work pushed without a pull request](/docs/code-work#commits-without-pull-request). User requests can go to a public [feedback board](/docs/feedback) instead of your inbox, where people vote and you turn the ones you choose into issues.
