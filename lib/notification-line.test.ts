import { describe, expect, it } from "vitest";
import { notificationSentence } from "./notification-line";
import type { MyNotification } from "./types";

const sentence = (type: MyNotification["type"], title: string, locale = "en") =>
  notificationSentence({ type } as MyNotification, { actor: "Alice", title }, locale);

describe("a notification as one sentence", () => {
  it("goes on from the actor's name", () => {
    expect(sentence("mention", "Mentioned you in AUR-14")).toBe("Alice mentioned you in AUR-14");
    expect(sentence("mention", "Émet un avis", "fr")).toBe("Alice émet un avis");
  });

  it("keeps a sentence that names its own subject", () => {
    expect(sentence("numo_message", "The audit is ready")).toBe("The audit is ready");
    expect(sentence("pr_opened", "Pull request #12 opened")).toBe("Pull request #12 opened");
  });
});
