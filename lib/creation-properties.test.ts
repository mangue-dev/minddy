import { describe, expect, it } from "vitest";
import {
  CREATION_PROPERTIES,
  OBJECTIVE_CREATION_PROPERTIES,
  creationMenuGroups,
  creationPropertyIsSet,
  objectiveMenuGroups,
  type CreationMenuOptions,
  type CreationPropertyValues,
} from "./creation-properties";

const EMPTY: CreationPropertyValues = {
  assigneeId: null,
  dueDate: null,
  priority: "none",
  effort: null,
  categoryIds: [],
  relationCount: 0,
  objectiveId: null,
};
const FULL: CreationPropertyValues = {
  assigneeId: "u1",
  dueDate: "2026-12-24",
  priority: "high",
  effort: "s",
  categoryIds: ["c1"],
  relationCount: 1,
  objectiveId: "o1",
};
const SMART: CreationMenuOptions = { smartFill: true, linksRelations: true, assigns: false, hidesTitle: true };

describe("creationPropertyIsSet", () => {
  it("counts the default priority as empty, like the server does", () => {
    expect(CREATION_PROPERTIES.filter((property) => creationPropertyIsSet(property, EMPTY))).toEqual([]);
  });

  it("counts every value set by hand or prefilled", () => {
    expect(CREATION_PROPERTIES.filter((property) => creationPropertyIsSet(property, FULL))).toEqual([...CREATION_PROPERTIES]);
  });
});

describe("creationMenuGroups", () => {
  it("separates what Smart Fill fills from what it leaves to the author", () => {
    expect(creationMenuGroups(EMPTY, SMART)).toEqual({
      manual: ["assignee", "dueDate"],
      smartFill: ["title", "priority", "effort", "category", "relation", "objective"],
    });
  });

  it("lists everything in one group when Smart Fill is off", () => {
    expect(creationMenuGroups(EMPTY, { ...SMART, smartFill: false, assigns: true, hidesTitle: false })).toEqual({
      manual: [...CREATION_PROPERTIES],
      smartFill: [],
    });
  });

  it("follows the account: relations it does not link, a title it does not write", () => {
    expect(creationMenuGroups(EMPTY, { ...SMART, linksRelations: false, hidesTitle: false })).toEqual({
      manual: ["assignee", "dueDate", "relation"],
      smartFill: ["priority", "effort", "category", "objective"],
    });
  });

  it("gives the assignee to Smart Fill where the project assigns its issues", () => {
    const groups = creationMenuGroups(EMPTY, { ...SMART, assigns: true });
    expect(groups.manual).toEqual(["dueDate"]);
    expect(groups.smartFill).toContain("assignee");
  });

  it("drops what is set and keeps the rest in order", () => {
    const values = { ...EMPTY, priority: "high", dueDate: "2026-12-24", objectiveId: "o1" };
    expect(creationMenuGroups(values, SMART)).toEqual({
      manual: ["assignee"],
      smartFill: ["title", "effort", "category", "relation"],
    });
    expect(creationMenuGroups(FULL, { ...SMART, hidesTitle: false })).toEqual({ manual: [], smartFill: [] });
  });
});

describe("objectiveMenuGroups", () => {
  const NONE = { leadId: null, relationCount: 0, targetDate: null, color: null };
  const OPTIONS = { smartFill: true, assigns: false, hidesName: true, relations: true };

  it("leaves the lead and the relations to the author", () => {
    expect(objectiveMenuGroups(NONE, OPTIONS)).toEqual({
      manual: ["lead", "relation"],
      smartFill: ["title", "targetDate", "color"],
    });
  });

  it("moves the lead to Smart Fill where the project assigns automatically", () => {
    expect(objectiveMenuGroups(NONE, { ...OPTIONS, assigns: true, hidesName: false })).toEqual({
      manual: ["relation"],
      smartFill: ["lead", "targetDate", "color"],
    });
  });

  it("lists everything in one group when Smart Fill is off", () => {
    expect(objectiveMenuGroups(NONE, { ...OPTIONS, smartFill: false, assigns: true })).toEqual({
      manual: [...OBJECTIVE_CREATION_PROPERTIES],
      smartFill: [],
    });
  });

  it("drops what is set, and the relations of a form that has none", () => {
    expect(objectiveMenuGroups({ ...NONE, leadId: "u1", color: "#22c55e" }, { ...OPTIONS, hidesName: false })).toEqual({
      manual: ["relation"],
      smartFill: ["targetDate"],
    });
    expect(objectiveMenuGroups(NONE, { ...OPTIONS, smartFill: false, relations: false }).manual).not.toContain("relation");
  });
});
