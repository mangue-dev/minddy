import { describe, expect, it } from "vitest";

import {
  CODE_MESSAGE_MAX_CHARS, parseCodeAttachInput, parseCodeRespondInput, parseCodeSendInput, parseCodeStartInput,
} from "./desktop";

const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
const PROJECT = "bbbbbbbb-0000-4000-8000-000000000001";

describe("code agent IPC inputs", () => {
  it("accepts a start with optional model, effort and resume id, and nothing else", () => {
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "codex", model: "gpt-6-luna",
      effort: "low", resumeId: null, nextSeq: 0 })).toEqual({
      sessionId: SESSION, projectId: PROJECT, cli: "codex", model: "gpt-6-luna", effort: "low", resumeId: null, nextSeq: 0,
    });
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "codex", nextSeq: 3 }))
      .toMatchObject({ model: null, effort: null, resumeId: null });
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "cursor", nextSeq: 0 })).toBeNull();
    expect(parseCodeStartInput({ sessionId: "../etc", projectId: PROJECT, cli: "claude", nextSeq: 0 })).toBeNull();
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "claude", nextSeq: -1 })).toBeNull();
    expect(parseCodeStartInput({ sessionId: SESSION, projectId: PROJECT, cli: "claude", nextSeq: 0,
      model: "x".repeat(201) })).toBeNull();
  });

  it("bounds a message and refuses an empty one", () => {
    expect(parseCodeSendInput({ sessionId: SESSION, text: "Fix the build" })).toMatchObject({ text: "Fix the build" });
    expect(parseCodeSendInput({ sessionId: SESSION, text: "   " })).toBeNull();
    expect(parseCodeSendInput({ sessionId: SESSION, text: "x".repeat(CODE_MESSAGE_MAX_CHARS + 1) })).toBeNull();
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
