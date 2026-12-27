import { describe, expect, it } from "vitest";
import { crashDetail, crashPage, crashReportText } from "./crash-detail";

describe("crashDetail", () => {
  it("names the error kind and message on one line", () => {
    expect(crashDetail(new TypeError("undefined is not an object\n  (evaluating 'a.b')")))
      .toBe("TypeError: undefined is not an object (evaluating 'a.b')");
  });

  it("appends the server digest that matches a production log", () => {
    expect(crashDetail(Object.assign(new Error("boom"), { digest: "3141592653" })))
      .toBe("Error: boom (3141592653)");
  });

  it("keeps a long message readable on a phone", () => {
    const detail = crashDetail(new Error("x".repeat(500)));
    expect(detail.length).toBeLessThanOrEqual("Error: ".length + 400);
    expect(detail.endsWith("…")).toBe(true);
  });

  it("falls back to the kind when the message is empty", () => {
    expect(crashDetail(new RangeError(""))).toBe("RangeError");
  });

  it("describes a thrown value that is not an error", () => {
    expect(crashDetail("boom")).toBe("Error: boom");
    expect(crashDetail(null)).toBe("Error");
  });
});

describe("crash report", () => {
  it("never names the token of an invitation or share link", () => {
    expect(crashPage("/join/s3cret")).toBe("/join/[token]");
    expect(crashPage("/projects/min-3f2a9c81")).toBe("/projects/min-3f2a9c81");
  });

  it("lists the rows of the screen", () => {
    expect(crashReportText([{ label: "Page", value: "/home" }, { label: "Error", value: "Error: boom" }]))
      .toBe("- Page: /home\n- Error: Error: boom");
  });
});
