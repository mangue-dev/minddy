import { describe, expect, it } from "vitest";

import {
  CODE_MESSAGE_MAX_CHARS, isCodeBranchName, parseCodeAttachInput, parseCodePermissionModeInput, parseCodeRespondInput, parseCodeSendInput,
  parseCodeStartInput, parseCodeWorktreeRemoveInput,
} from "./desktop";

const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
const PROJECT = "bbbbbbbb-0000-4000-8000-000000000001";

describe("code agent IPC inputs", () => {
  it("accepts a start with optional model, effort and resume id, and nothing else", () => {
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "codex", model: "gpt-6-luna",
      effort: "low", resumeId: null, nextSeq: 0 })).toEqual({
      sessionId: SESSION, projectId: PROJECT, cli: "codex", model: "gpt-6-luna", effort: "low", resumeId: null, nextSeq: 0,
      workspace: null,
    });
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "codex", nextSeq: 3 }))
      .toMatchObject({ model: null, effort: null, resumeId: null });
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "claude", nextSeq: 0, fast: true }))
      .toMatchObject({ fast: true });
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "claude", nextSeq: 0, fast: "yes" }))
      .not.toHaveProperty("fast");
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "cursor", nextSeq: 0 })).toBeNull();
    expect(parseCodeStartInput({ sessionId: "../etc", projectId: PROJECT, cli: "claude", nextSeq: 0 })).toBeNull();
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "claude", nextSeq: -1 })).toBeNull();
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "claude", nextSeq: 0,
      model: "x".repeat(201) })).toBeNull();
  });

  it("takes a start without a project only when it asks for no folder either (MIN-1308)", () => {
    const start = (input: Record<string, unknown>) => parseCodeStartInput({ sessionId: SESSION, cli: "claude", nextSeq: 0, ...input });
    expect(start({ projectId: null, withoutFolder: true })).toMatchObject({ projectId: null, withoutFolder: true });
    expect(start({ projectId: PROJECT, withoutFolder: true })).toMatchObject({ projectId: PROJECT, withoutFolder: true });
    expect(start({ projectId: PROJECT, withoutFolder: "yes" })).not.toHaveProperty("withoutFolder");
    expect(start({ projectId: null })).toBeNull();
    expect(start({ projectId: "../etc", withoutFolder: true })).toBeNull();
    expect(start({ withoutFolder: true })).toBeNull();
  });

  it("takes the main conversation of a side chat by ids that cannot become an option or a path (MIN-1279)", () => {
    const main = "cccccccc-0000-4000-8000-000000000001";
    const start = (sideChat: unknown) => parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "claude", nextSeq: 0, sideChat });
    expect(start({ sessionId: main, nativeSessionId: "ses_1", cwd: "/etc" }))
      .toMatchObject({ sideChat: { sessionId: main, nativeSessionId: "ses_1" } });
    expect(start({ sessionId: main })).toMatchObject({ sideChat: { nativeSessionId: null } });
    expect(start(null)).not.toHaveProperty("sideChat");
    expect(start(null)).not.toHaveProperty("neverAsks");
    for (const nativeSessionId of ["--model", "../../etc", "a b", "", 3]) expect(start({ sessionId: main, nativeSessionId })).toBeNull();
    expect(start({ sessionId: "main" })).toBeNull();
    expect(start({ sessionId: SESSION })).toBeNull();
  });

  it("takes a workspace request by issue, branch and kind, never a path", () => {
    const start = (workspace: unknown) =>
      parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "claude", nextSeq: 0, workspace })?.workspace;
    expect(start({ kind: "issue", issueId: PROJECT, branch: "min-42-login" }))
      .toEqual({ kind: "issue", issueId: PROJECT, branch: "min-42-login" });
    expect(start({ kind: "pull_request", branch: "feature/x", fromFork: true }))
      .toEqual({ kind: "pull_request", issueId: null, branch: "feature/x", fromFork: true });
    expect(start({ kind: "issue", issueId: PROJECT, branch: "feature/x", pullRequestHead: true, path: "/etc" }))
      .toEqual({ kind: "issue", issueId: PROJECT, branch: "feature/x", pullRequestHead: true });
    expect(start({ kind: "issue", issueId: PROJECT, branch: "min-42", worktree: true }))
      .toEqual({ kind: "issue", issueId: PROJECT, branch: "min-42", worktree: true });
    // Anything else than a plain yes works in the repository folder.
    expect(start({ kind: "issue", issueId: PROJECT, branch: "min-42", worktree: "yes" })).not.toHaveProperty("worktree");
    expect(start({ kind: "issue", branch: "min-42" })).toBeUndefined();
    expect(start({ kind: "free", branch: "../../etc" })).toBeUndefined();
    expect(start({ kind: "worktree", branch: "main" })).toBeUndefined();
    const worktree = `${PROJECT}/min-42-login`;
    expect(parseCodeWorktreeRemoveInput({ ids: [worktree, worktree], force: "yes" }))
      .toEqual({ ids: [worktree], force: false, unusedOnly: false });
    for (const id of ["/tmp", `${PROJECT}/..`, `${PROJECT}/a/b`, `${PROJECT}/`, "min-42-login"]) {
      expect(parseCodeWorktreeRemoveInput({ ids: [id], force: true })).toBeNull();
    }
  });

  it("knows a branch name from a path or an option", () => {
    for (const name of ["main", "min-42-login", "feature/new-ui", "release-1.2", "minddy-3f2a9c81",
      "dependabot/npm_and_yarn/@types/node-24", "fix/c++#12", "été"]) {
      expect(isCodeBranchName(name), name).toBe(true);
    }
    for (const name of ["", "-x", "/abs", "a..b", "a//b", "a/.b", "x.lock", "a@{1}", "end/", "end.", "sp ace", "a\\b", "@", "$(id)", "a;b", "a\nb"]) {
      expect(isCodeBranchName(name), name).toBe(false);
    }
  });

  it("bounds a message and refuses an empty one", () => {
    expect(parseCodeSendInput({ sessionId: SESSION, text: "Fix the build" })).toMatchObject({ text: "Fix the build" });
    expect(parseCodeSendInput({ sessionId: SESSION, text: "   " })).toBeNull();
    expect(parseCodeSendInput({ sessionId: SESSION, text: "Go", permissionMode: "acceptEdits" }))
      .toMatchObject({ permissionMode: "acceptEdits" });
    expect(parseCodeSendInput({ sessionId: SESSION, text: "Go", permissionMode: "x".repeat(51) })).toBeNull();
    expect(parseCodeSendInput({ sessionId: SESSION, text: "Go", permissionMode: 3 })).toBeNull();
    expect(parseCodeSendInput({ sessionId: SESSION, text: "x".repeat(CODE_MESSAGE_MAX_CHARS + 1) })).toBeNull();
  });

  it("takes a permission mode by its bounded id only (MIN-1317)", () => {
    expect(parseCodePermissionModeInput({ sessionId: SESSION, mode: " default ", cwd: "/tmp" })).toEqual({ sessionId: SESSION, mode: "default" });
    for (const input of [{ sessionId: "../x", mode: "default" }, { sessionId: SESSION }, { sessionId: SESSION, mode: "" },
      { sessionId: SESSION, mode: "x".repeat(51) }, null]) {
      expect(parseCodePermissionModeInput(input)).toBeNull();
    }
  });

  it("accepts up to five files from the person's chat storage, with or without text (MIN-1203)", () => {
    const file = (overrides: Record<string, unknown> = {}) => ({
      storage_path: "chat/cccccccc-0000-4000-8000-000000000001/a1", file_name: "shot.png",
      mime_type: "IMAGE/PNG", data: new Uint8Array([1]), ...overrides,
    });
    const send = (attachments: unknown[], text = "") => parseCodeSendInput({ sessionId: SESSION, text, attachments });
    expect(send([file()])?.attachments).toEqual([{ ...file(), mime_type: "image/png" }]);
    expect(send([])).toBeNull();
    expect(send(Array.from({ length: 6 }, () => file()), "Look")).toBeNull();
    expect(send([file({ storage_path: "issues/cccccccc-0000-4000-8000-000000000001/a1" })])).toBeNull();
    expect(send([file({ storage_path: "chat/cccccccc-0000-4000-8000-000000000001/../a1" })])).toBeNull();
    expect(send([file({ data: "AAAA" })])).toBeNull();
    expect(send([file({ data: new Uint8Array(20 * 1024 * 1024 + 1) })])).toBeNull();
  });

  it("accepts an approval decision or question answers, nothing else", () => {
    expect(parseCodeRespondInput({ sessionId: SESSION, requestId: "r1", answer: { kind: "approval", decision: "deny" } }))
      .toEqual({ sessionId: SESSION, requestId: "r1", answer: { kind: "approval", decision: "deny" } });
    expect(parseCodeRespondInput({ sessionId: SESSION, requestId: "r1",
      answer: { kind: "question", answers: [{ question: "Name?", answer: "minus" }] } })).not.toBeNull();
    expect(parseCodeRespondInput({ sessionId: SESSION, requestId: "r1", answer: { kind: "approval", decision: "always" } }))
      .toBeNull();
    expect(parseCodeRespondInput({ sessionId: SESSION, answer: { kind: "approval", decision: "allow" } })).toBeNull();
  });

  it("attaches from a seq, -1 meaning from the start", () => {
    expect(parseCodeAttachInput({ sessionId: SESSION, afterSeq: -1 })).toEqual({ sessionId: SESSION, afterSeq: -1 });
    expect(parseCodeAttachInput({ sessionId: SESSION, afterSeq: 1.5 })).toBeNull();
  });
});
