import { describe, expect, it } from "vitest";
import { appendToPlan, changedPlanTasks, parsePlan, planProgress, planTaskList } from "./plan";

/** Reading shortcut: "text" → question? for each task. */
const questionFlags = (plan: string) =>
  parsePlan(plan).tasks.map((t) => [t.text, t.question] as const);

describe("sections de questions", () => {
  it("sort les questions du compteur sans toucher aux indices des tâches", () => {
    const plan = `# Contexte

- [x] Ajouter le handler dans app/api/foo/route.ts
- [ ] Brancher le formulaire

## Questions ouvertes

- [ ] On garde l'ancien endpoint ?
- [ ] Quelle limite de taille ?`;

    // 1/2, not 1/4: both questions are not work.
    expect(planProgress(plan)).toEqual({ done: 1, total: 2 });
    // The questions remain tasks, with the same indices (the MCP targets them
    // by index: minddy_update_plan_task must not shift).
    expect(parsePlan(plan).tasks.map((t) => t.index)).toEqual([0, 1, 2, 3]);
    expect(questionFlags(plan)).toEqual([
      ["Ajouter le handler dans app/api/foo/route.ts", false],
      ["Brancher le formulaire", false],
      ["On garde l'ancien endpoint ?", true],
      ["Quelle limite de taille ?", true],
    ]);
  });

  it("ferme la section sur un titre de rang égal ou supérieur", () => {
    expect(
      questionFlags(`## Questions

- [ ] q1

## Implémentation

- [ ] t1`)
    ).toEqual([
      ["q1", true],
      ["t1", false],
    ]);

    expect(
      questionFlags(`## Questions

- [ ] q1

# Suite

- [ ] t1`)
    ).toEqual([
      ["q1", true],
      ["t1", false],
    ]);
  });

  it("garde les sous-titres plus profonds dans la section", () => {
    expect(
      questionFlags(`## Questions

### Périmètre

- [ ] q1`)
    ).toEqual([["q1", true]]);
  });

  // MIN-146: a working title that TALKS about a question does not open one.
  // It's a role, not a keyword - otherwise "The switch (to be written once the
  // question decided)” silently carried away all the rest of the plan.
  it("n'ouvre pas de section sur un titre qui mentionne une question", () => {
    expect(
      questionFlags(`## La bascule (à écrire une fois la question tranchée)

- [ ] t1`)
    ).toEqual([["t1", false]]);
  });

  it("compte le plan de MIN-146 comme son auteur le lit", () => {
    const plan = `## Contexte

Prose.

## Questions tranchées

- [x] Quelle identité de service GitLab ?
- [x] Que faire des liaisons existantes ?

## 1. Le repli honnête

- [x] Dire dans l'UI sous quel compte Numo agit
- [x] Écrire la règle en tête de targetFromLink

## 2. La bascule (à écrire une fois la question tranchée)

- [ ] Stockage de l'identité de service

## 3. Vérification

- [x] i18n-contract + tsc verts
- [-] Run d'agent sur un projet GitLab`;

    // 3/4: the two decisions do not count, nor does the canceled run — but the
    // storage, yes. It is him that the title of section 2 glossed over.
    expect(planProgress(plan)).toEqual({ done: 3, total: 4 });
  });

  it("reconnaît les intitulés FR et EN", () => {
    for (const heading of [
      "## Questions",
      "## Open questions",
      "## Questions ouvertes",
      "## Question pour toi",
      "#### Remaining questions",
    ]) {
      expect(questionFlags(`${heading}\n\n- [ ] q1`)).toEqual([["q1", true]]);
    }
  });

  it("ignore un titre à l'intérieur d'un bloc de code", () => {
    expect(
      questionFlags(`\`\`\`md
## Questions
\`\`\`

- [ ] t1`)
    ).toEqual([["t1", false]]);
  });

  it("renvoie 0/0 pour un plan qui n'est que des questions", () => {
    expect(planProgress("## Questions\n\n- [ ] q1\n- [ ] q2")).toEqual({
      done: 0,
      total: 0,
    });
  });

  it("laisse un plan sans section de questions inchangé", () => {
    const plan = "- [x] t1\n- [ ] t2\n- [-] t3";
    expect(planProgress(plan)).toEqual({ done: 1, total: 2 });
    expect(parsePlan(plan).tasks.every((t) => !t.question)).toBe(true);
  });
});

describe("appendToPlan", () => {
  it("écrit le bloc tel quel quand le plan est vide", () => {
    expect(appendToPlan(null, "- [ ] t1")).toBe("- [ ] t1");
    expect(appendToPlan("   \n", "- [ ] t1\n- [ ] t2")).toBe(
      "- [ ] t1\n- [ ] t2"
    );
  });

  it("ne touche pas un octet de l'existant — états compris", () => {
    const plan = `## Contexte

Objectif : brancher l'invitation.

- [x] Écrire le handler
- [~] Brancher le formulaire`;

    const next = appendToPlan(plan, "- [ ] Valider l'email avant l'envoi");
    expect(next).toBe(`${plan}\n- [ ] Valider l'email avant l'envoi`);
    // The original tasks keep their state and index.
    expect(parsePlan(next!).tasks.map((t) => t.state)).toEqual([
      "completed",
      "in_progress",
      "pending",
    ]);
  });

  it("sépare d'une ligne vide sauf entre deux cases à cocher", () => {
    // Two pasted lists = only one list on screen.
    expect(appendToPlan("- [ ] t1", "- [ ] t2")).toBe("- [ ] t1\n- [ ] t2");
    // Prose after tasks needs its paragraph.
    expect(appendToPlan("- [ ] t1", "Vérification : `pnpm test`.")).toBe(
      "- [ ] t1\n\nVérification : `pnpm test`."
    );
    expect(appendToPlan("Contexte.", "- [ ] t1")).toBe("Contexte.\n\n- [ ] t1");
  });

  it("recolle le bloc sous la dernière ligne utile, pas sous les blancs de fin", () => {
    expect(appendToPlan("- [ ] t1\n\n\n", "- [ ] t2")).toBe(
      "- [ ] t1\n- [ ] t2"
    );
  });

  it("insère avant la section de questions, qui reste en dernier", () => {
    const plan = `- [ ] t1

## Questions

- [ ] On garde l'ancien endpoint ?`;

    const next = appendToPlan(plan, "- [ ] t2")!;
    expect(next).toBe(`- [ ] t1
- [ ] t2

## Questions

- [ ] On garde l'ancien endpoint ?`);
    // The added task is work, not a question: it matters.
    expect(planProgress(next)).toEqual({ done: 0, total: 2 });
  });

  it("insère à la fin de la section demandée, avant le titre suivant", () => {
    const plan = `## Backend

- [ ] Handler

## Frontend

- [ ] Formulaire`;

    expect(appendToPlan(plan, "- [ ] Migration", "Backend")).toBe(`## Backend

- [ ] Handler
- [ ] Migration

## Frontend

- [ ] Formulaire`);
  });

  it("vise une section sans se soucier de la casse, questions comprises", () => {
    const plan = "- [ ] t1\n\n## Questions\n\n- [ ] q1";
    expect(appendToPlan(plan, "- [ ] q2", "questions")).toBe(
      "- [ ] t1\n\n## Questions\n\n- [ ] q1\n- [ ] q2"
    );
  });

  it("renvoie null quand la section demandée n'existe pas", () => {
    expect(appendToPlan("- [ ] t1", "- [ ] t2", "Backend")).toBeNull();
    expect(appendToPlan("", "- [ ] t2", "Backend")).toBeNull();
  });

  it("ignore un titre à l'intérieur d'un bloc de code", () => {
    const plan = `- [ ] t1

\`\`\`md
## Questions
\`\`\``;

    // The false title does not move the insertion: the block goes at the end.
    expect(appendToPlan(plan, "- [ ] t2")).toBe(`${plan}\n\n- [ ] t2`);
  });

  it("laisse le plan intact pour un bloc vide", () => {
    expect(appendToPlan("- [ ] t1", "   \n\n")).toBe("- [ ] t1");
  });
});

describe("appendToPlan outside a plan", () => {
  it("adds after a Questions heading when the text is not a plan", () => {
    const description = "Context.\n\n## Questions\n\nWhy now?";
    expect(appendToPlan(description, "More context.", null, { beforeQuestions: false })).toBe(
      "Context.\n\n## Questions\n\nWhy now?\n\nMore context.",
    );
    expect(appendToPlan(description, "- [ ] Task")).toBe(
      "Context.\n\n- [ ] Task\n\n## Questions\n\nWhy now?",
    );
  });
});

describe("task lists given to agents", () => {
  const changed = (before: string, after: string) =>
    changedPlanTasks(parsePlan(before), parsePlan(after)).map((task) => [task.task_index, task.text]);

  it("cuts a long label, keeps a short one, and flags a question", () => {
    const plan = `- [x] ${"a".repeat(30)}\n- [ ] short\n\n## Questions\n\n- [ ] why?`;
    expect(planTaskList(parsePlan(plan), 10)).toEqual([
      { task_index: 0, state: "completed", text: `${"a".repeat(10)}…` },
      { task_index: 1, state: "pending", text: "short" },
      { task_index: 2, state: "pending", text: "why?", question: true },
    ]);
  });

  it("lists only what is new, reworded or flipped when the indexes hold", () => {
    expect(changed("- [ ] a\n- [ ] b", "- [ ] a\n- [ ] b\n- [ ] c")).toEqual([[2, "c"]]);
    expect(changed("- [ ] a\n- [ ] b", "- [x] a\n- [ ] b2")).toEqual([[0, "a"], [1, "b2"]]);
    expect(changed("- [ ] a", "Intro.\n\n- [ ] a")).toEqual([]);
  });

  it("lists every task an insertion or a removal moved to another index", () => {
    expect(changed("- [ ] a\n- [ ] b", "- [ ] a\n- [ ] new\n- [ ] b")).toEqual([[1, "new"], [2, "b"]]);
    expect(changed("- [ ] a\n- [ ] b\n- [ ] c", "- [ ] b\n- [ ] c")).toEqual([[0, "b"], [1, "c"]]);
  });
});
