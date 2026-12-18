import { describe, expect, it } from "vitest";

import { canonicalSql, readMigration } from "@/test/sql-migrations";

const sql = canonicalSql(
  readMigration("20270109200242_numo_history_last_activity_at.sql"),
);

describe("Numo history last-activity migration (MIN-1202)", () => {
  const history = sql.slice(
    sql.indexOf("create or replace view public.numo_conversation_history"),
    sql.indexOf("create or replace view public.numo_user_conversation_history"),
  );

  it("appends the latest message of any role after the previous columns", () => {
    expect(history).toContain("with (security_invoker = true)");
    expect(history).toMatch(
      /answer\.created_at as last_answer_at,[^]*?greatest\(c\.created_at, activity\.created_at\) as last_activity_at\s+from/,
    );
    const activity = history.slice(history.indexOf(") answer on true"));
    expect(activity).toContain("where m.conversation_id = c.id order by m.created_at desc");
    expect(activity).not.toContain("m.role");
  });

  it("keeps routine and background conversations out of the user history", () => {
    expect(sql).toMatch(/numo_user_conversation_history with \(security_invoker = true\)/);
    expect(sql).toContain("where not public.is_numo_routine_conversation(history.legacy_id)");
    expect(sql).toContain("and not public.is_numo_background_conversation(history.legacy_id)");
  });
});
