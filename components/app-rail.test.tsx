import { describe, expect, it } from "vitest";

import { railSectionForPath } from "@/components/app-rail";

describe("railSectionForPath", () => {
  it("selects Code review on the pull request pages", () => {
    expect(railSectionForPath("/pull-requests")).toBe("code-review");
    expect(railSectionForPath("/pull-requests/min-3f2a9c81")).toBe("code-review");
  });

  it("selects Agents on the code agents' page", () => {
    expect(railSectionForPath("/agents")).toBe("agents");
  });

  it("selects no section on the account pages reached from the rail's foot", () => {
    expect(railSectionForPath("/settings")).toBeNull();
    expect(railSectionForPath("/settings/notifications")).toBeNull();
    expect(railSectionForPath("/billing")).toBeNull();
    expect(railSectionForPath("/admin")).toBeNull();
  });

  it("keeps Home selected everywhere else, project pages included", () => {
    expect(railSectionForPath("/home")).toBe("home");
    expect(railSectionForPath("/all")).toBe("home");
    expect(railSectionForPath("/projects/min-3f2a9c81")).toBe("home");
    expect(railSectionForPath("/settingsless")).toBe("home");
  });
});
