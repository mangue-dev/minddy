---
{
  "id": "workflows",
  "locale": "en",
  "title": "Workflows",
  "summary": "Have your code agent follow a method up to a result: choose a workflow, read its result card, write your own, share it, import one or run it on a schedule.",
  "topic": "Numo and integrations",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 3,
  "sourceRevision": 3,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-30",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop"
    ],
    "evidence": [
      "components/workflows/workflow-collection.tsx",
      "components/workflows/workflow-dialog.tsx",
      "components/workflows/result-card.tsx",
      "components/workflows/workflow-share.tsx",
      "components/workflows/import-workflow-dialog.tsx",
      "components/workflows/routine-workflow.tsx",
      "lib/workflows/result-actions.ts",
      "lib/workflows/instructions.ts",
      "lib/server/project-workflows.ts",
      "lib/server/workflow-import.ts",
      "lib/server/workflow-shares.ts",
      "lib/server/routine-workflows.ts"
    ]
  },
  "review": {
    "revision": 3,
    "fact": "agent:claude-code (MIN-1423: the Convert skills workflow, checked against lib/workflows/instructions.ts, lib/workflows/catalog.ts and lib/server/project-workflows.ts; covered by tests, a full conversion with a code agent not walked through; collection figure recaptured on 2026-12-30 from a local build against the preview demo account and inspected, result card kept; agent review, not human acceptance); agent:claude-code (MIN-1377: workflows offered on the Routines page, checked against components/routines/routines-home.tsx; covered by tests, not walked through in a browser; figures unaffected, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: new article, checked against the listed evidence and walked through on a local build against the preview database: use, result cards, creation by Claude Code, undo, share, import, revocation, routine and its new version; both figures captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (en MIN-1423 row and section self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1377 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1284 article self-written in English; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "code-agent",
    "scheduled-routines",
    "repository-skills"
  ],
  "aliases": [],
  "tags": [
    "Follow a method with the code agent"
  ],
  "figures": [
    {
      "id": "workflows-collection",
      "kind": "screenshot",
      "src": "/documentation/en/workflows-collection.webp",
      "alt": "Workflow collection of the Aurora project: its own workflow first, then the ten provided by minddy.",
      "caption": "The collection, with example data.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        937
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "workflows-result",
      "kind": "screenshot",
      "src": "/documentation/en/workflows-result.webp",
      "alt": "Result card of a workflow: an opinion, two arguments for, one against, a proposal, and the buttons to create an issue or save a page.",
      "caption": "A result card, with example data.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-27",
      "viewport": [
        948,
        435
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "workflows-collection",
    "workflows-result"
  ]
}
---

A workflow is a method the [code agent](/docs/code-agent) follows with you, step by step, up to a result: an opinion on an idea, a security report, a pull request. minddy provides ten of them, and each project can have its own. The agent runs as in any other conversation, on your computer and with your own subscription.

## Use a workflow {#workflows}

On the **Agents** page, open **Workflows** at the top of the sidebar, above your conversations. The project's own workflows come first, then those provided by minddy. You can filter them by **Think**, **Check**, **Improve** and **Understand**.

A card opens the workflow's window: its steps, what you get and whether it changes the code. Choose **Use** to attach it to your message, write what the agent should look at, then send. The message can stay empty when the workflow is enough. In a conversation that has already started, type `/` and choose the workflow.

minddy provides these workflows:

| Workflow | What the agent does | Changes the code |
| --- | --- | --- |
| **Challenge an idea** | Reads the project, asks up to three questions, argues the opposite case and concludes: go ahead, reduce or drop. | No |
| **Security review** | Looks for flaws, tries to prove each one wrong, and fixes those whose fix is safe. | Yes |
| **Interface pass** | Finds what gets in the way on a screen, then fixes it. | Yes |
| **Try to break it** | Tries the cases nobody planned for and reports the bugs it could reproduce. | No |
| **Explore a redesign** | Compares several approaches before the code is touched. | No |
| **Explain the project** | Tells a newcomer how the code is organized. | No |
| **Find what is slow** | Measures first, then fixes what costs the most and measures again. | Yes |
| **Test what matters** | Adds tests for the riskiest parts and checks that each one catches a fault. | Yes |
| **Review the wording** | Makes the interface’s texts clearer and shorter, in every language of the project. | Yes |
| **Convert skills** | Turns the skills of your repositories into workflows, among those you choose. | No |

A workflow that changes the code delivers its work in a pull request.

![Workflow collection of the Aurora project: its own workflow first, then the ten provided by minddy.](/documentation/en/workflows-collection.webp)

## Read the result {#workflow-result}

The conversation ends with a result card: one sentence that gives the outcome, then what supports it, such as arguments, findings, options to compare or measures. The issues, pages and pull requests the agent created or changed appear in it with their current state.

The buttons under the card depend on what remains to be done. **Create the issue** and **Save as a page** keep the result in the project, **Review the pull request** opens the proposed changes, and **Repeat every month** turns a workflow worth repeating into a routine. You can go on writing to the agent after the card.

![Result card of a workflow: an opinion, two arguments for, one against, a proposal, and the buttons to create an issue or save a page.](/documentation/en/workflows-result.webp)

## Create or change a workflow {#create-workflow}

The project's owner and members can write its workflows; readers can only use them. Choose **New workflow** in the collection and describe the method in your own words. The agent looks at the project, asks for what is missing, then saves the workflow. There is no form to fill in. You can also ask for a workflow in any conversation with an agent connected to the [minddy MCP server](/docs/minddy-mcp), without opening the collection.

To change one, open its window, choose **Edit** in the **…** menu and say what should be different. The result card lists what the agent added, changed or removed. **Undo the changes** brings back the previous version, as long as nobody has changed the workflow since. **Try it** starts a conversation with it. Workflows provided by minddy cannot be changed.

A workflow can name the project's files and commands. Don't put secrets in it: every member can read it, and it can be shared.

## Convert your repositories’ skills {#convert-skills}

If your repositories already hold [skills](/docs/repository-skills), use **Convert skills**. The agent asks which projects to cover, reads their skills and recommends the ones worth converting. Once you have chosen, it rewrites each one as a workflow in the project of its repository. This needs the owner or member role in that project.

Rules an agent must apply during other work, such as code conventions, are better left as skills. The skills stay unchanged in the repository, and later changes to them don’t reach the workflow. Use **Convert skills** again to update it.

## Share and import a workflow {#share-workflow}

In the window of one of the project's workflows, choose **Share**, then **Create a link**. Anyone with the link can read the whole method and your name, without a minddy account, and add a copy to their own project. Your conversations, your results and the project's name are not shown. **Disable the link** closes the page for good; the copies already made stay where they are. **Download the file** gives you the same method as a `SKILL.md`, the format of [repository skills](/docs/repository-skills).

To import one, choose **Import** in the collection, then paste a minddy link or the address of a `SKILL.md` in a public GitHub repository, or drop the file. Choose the project, then **View the workflow**. minddy shows the full text under **What the agent will follow**, and the skills it names that the project's repository doesn't have. Nothing is added until you confirm.

An imported workflow gives instructions to an agent that acts on your computer, with the permissions you give it. Read the full text before you add it, and import only from people you trust. The copy belongs to your project: later changes to the original don't reach it.

## Follow a workflow in a routine {#workflow-routine}

The owner of a project can have a workflow followed at set times: open the menu next to **Use**, then **Make it a routine**. The rest is set up like any [routine that runs a code agent](/docs/scheduled-routines#code-agent-routines). The workflows worth repeating are also offered on the project's **Routines** page, under **Workflows**.

Nobody is there to answer during a run, so the agent never asks questions: it takes the most careful option and lists in the card what is left for you to decide.

A routine keeps its own copy of a project workflow. When someone changes the workflow, the routine page shows **A newer version is waiting for your approval**, and runs keep using the copy until the owner chooses **Review**, then **Use this version**. Workflows provided by minddy are always followed in their current version.

## Delete a workflow {#delete-workflow}

In the window of one of the project's workflows, open the **…** menu and choose **Delete**. The workflow goes to the [trash](/docs/trash-and-recovery) and its link stops working. Routines that follow it keep running with their copy.
