import { describe, expect, it } from "vitest";
import { mcpToolCatalog } from "./catalog";
import { CREATE_ROUTINE_DESCRIPTION, ROUTINE_TRIGGER_SCHEMA } from "../routine-tool-schema";

const tool = (name: string) => {
  const found = mcpToolCatalog().find((t) => t.name === name);
  expect(found, name).toBeDefined();
  return found!;
};
const paramNames = (name: string) => tool(name).params.map((param) => param.name);

describe("MCP routine contract", () => {
  it("creates repository-optional Numo conversations", () => {
    expect(tool("minddy_create_routine").description).toBe(CREATE_ROUTINE_DESCRIPTION);
    expect(CREATE_ROUTINE_DESCRIPTION).toContain("private Numo conversation");
    expect(CREATE_ROUTINE_DESCRIPTION).toContain("does not need a linked repository");
    expect(CREATE_ROUTINE_DESCRIPTION).toContain("never gets instance administration");
    expect(paramNames("minddy_create_routine")).toContain("trigger");
    expect(ROUTINE_TRIGGER_SCHEMA.safeParse({ type: "event", event: "issue.created" }).success).toBe(true);
  });

  it("does not expose legacy code settings", () => {
    for (const name of ["minddy_create_routine", "minddy_update_routine"]) {
      for (const legacy of ["base_branch", "reasoning_level", "model"]) {
        expect(paramNames(name), name).not.toContain(legacy);
      }
    }
  });
});
