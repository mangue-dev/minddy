import { describe, expect, it } from "vitest";

import { canonicalSql, readMigration } from "@/test/sql-migrations";
import { CONVERSATION_BUSY_SQLSTATE } from "./turn-admission";

const previous = canonicalSql(readMigration("20270109200049_drop_code_agent_schema.sql"));
const sql = canonicalSql(readMigration("20270109200230_numo_conversation_busy_code.sql"));

function beginBody(source: string) {
  const start = source.indexOf("create or replace function public.begin_numo_turn(");
  return source.slice(start, source.indexOf("$function$;", start));
}

describe("begin_numo_turn conversation_busy code (MIN-1120)", () => {
  it("raises the typed SQLSTATE the application matches, with the message the previous release matches", () => {
    expect(sql).toContain(
      `raise exception 'conversation_busy' using errcode = '${CONVERSATION_BUSY_SQLSTATE.toLowerCase()}'`,
    );
  });

  it("changes only that raise of the previous definition", () => {
    const before = beginBody(previous);
    const after = beginBody(sql);
    expect(before).toContain("errcode = '55000'");
    expect(after.replace(`errcode = '${CONVERSATION_BUSY_SQLSTATE.toLowerCase()}'`, "errcode = '55000'"))
      .toBe(before);
  });
});
