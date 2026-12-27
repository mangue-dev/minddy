import { describe, expect, it } from "vitest";

import { workflowSource } from "./import";
import type { WorkflowContent } from "./schema";
import { citedSkills, readWorkflowFile, workflowFileSlug, writeWorkflowFile } from "./skill-file";

const workflow: WorkflowContent = {
  title: "Prepare a “release”: v2",
  summary: "Follows a checklist: nothing ships # untested.",
  icon: "tag",
  category: "check",
  steps: [{ title: "Read", detail: "The merged pull requests." }, { title: "Check", detail: "" }],
  instructions: "# Method\n\nRead the changes.\n\n---\n\nminddy-title: not metadata",
  result: "A page of notes",
  changesCode: false,
  repeatable: true,
};

describe("a workflow as a SKILL.md", () => {
  it("reads back exactly what it wrote", () => {
    expect(readWorkflowFile(writeWorkflowFile(workflow))).toEqual(workflow);
    const bare = { ...workflow, steps: [], result: "", changesCode: true, repeatable: false };
    expect(readWorkflowFile(writeWorkflowFile(bare))).toEqual(bare);
  });

  it("reads an ordinary skill, and assumes it changes code", () => {
    expect(readWorkflowFile("---\nname: ui-review\ndescription: Review a screen.\n---\n\nLook at the screen.")).toMatchObject({
      title: "Ui review", summary: "Review a screen.", instructions: "Look at the screen.", steps: [], result: "", changesCode: true,
    });
    expect(readWorkflowFile("Just do the work.", "my-method")).toMatchObject({ title: "My method", instructions: "Just do the work." });
  });

  it("leaves out metadata that does not hold", () => {
    const file = "---\nname: x\ndescription: Y\nmetadata:\n  minddy-icon: \"skull\"\n  minddy-steps: \"[{\"\n---\n\nDo it.";
    expect(readWorkflowFile(file)).toMatchObject({ icon: "tools", steps: [] });
  });

  it("removes characters the person would not see", () => {
    const hidden = "Read the code.\u200B\u202E\u{E0041}\u{E0042} Then stop.";
    expect(readWorkflowFile(hidden)?.instructions).toBe("Read the code. Then stop.");
  });

  it("refuses what holds no instructions, or too many", () => {
    expect(readWorkflowFile("---\nname: x\ndescription: y\n---\n")).toBeNull();
    expect(readWorkflowFile("a".repeat(30_001))).toBeNull();
    expect(readWorkflowFile("binary\0")).toBeNull();
  });

  it("names the file after any title", () => {
    expect(workflowFileSlug("Préparer une version !")).toBe("preparer-une-version");
    expect(workflowFileSlug("版本")).toBe("workflow");
  });

  it("finds the skills the instructions cite", () => {
    expect(citedSkills("Use the `changelog` skill, then `/ui-review`. Read .claude/skills/no-slop/SKILL.md, not the \"readme\" file."))
      .toEqual(["changelog", "ui-review", "no-slop"]);
  });
});

describe("workflowSource", () => {
  const TOKEN = "abcdefghijklmnopqrst-_";

  it("reads a minddy link, on any server", () => {
    const url = `https://minddy.example/w/${TOKEN}/SKILL.md`;
    expect(workflowSource(`https://minddy.example/w/${TOKEN}`)).toEqual({ kind: "minddy", token: TOKEN, url });
    expect(workflowSource(`  minddy.example/w/${TOKEN}/?utm=1#x `)).toEqual({ kind: "minddy", token: TOKEN, url });
    expect(workflowSource(`https://minddy.example/w/${TOKEN}x`)).toBeNull();
  });

  it.each([
    ["https://github.com/acme/tools", "https://raw.githubusercontent.com/acme/tools/HEAD/SKILL.md", "tools"],
    ["https://github.com/acme/tools/blob/main/skills/audit/SKILL.md", "https://raw.githubusercontent.com/acme/tools/main/skills/audit/SKILL.md", "audit"],
    ["https://github.com/acme/tools/tree/main/skills/audit", "https://raw.githubusercontent.com/acme/tools/main/skills/audit/SKILL.md", "audit"],
    ["https://raw.githubusercontent.com/acme/tools/main/method.md", "https://raw.githubusercontent.com/acme/tools/main/method.md", "method"],
  ])("reads %s", (address, url, name) => {
    expect(workflowSource(address)).toEqual({ kind: "github", url, name });
  });

  it.each([
    "", "not a link", "ftp://github.com/a/b", "https://github.com/acme",
    "https://github.com/acme/tools/issues/1", "https://github.com/acme/tools/blob/main/run.sh", "https://example.com/SKILL.md",
    "http://192.168.1.50/w/short",
  ])("refuses %s", (address) => {
    expect(workflowSource(address)).toBeNull();
  });

  it("refuses an address that carries credentials", () => {
    const address = new URL("https://github.com/acme/tools");
    address.username = "user";
    address.password = "pass";
    expect(workflowSource(address.href)).toBeNull();
  });
});
