import { expect, it } from "vitest";
import { APP_RAIL_WIDTH, APP_TOP_BAR_HEIGHT, SECONDARY_SIDEBAR_WIDTH } from "./app-chrome-layout";

it("keeps the rail's 36 px buttons centered between 10 px gutters", () => {
  expect(APP_TOP_BAR_HEIGHT).toBe(44);
  expect(APP_RAIL_WIDTH).toBe(10 + 36 + 10);
  expect(SECONDARY_SIDEBAR_WIDTH).toBe(320);
});
