// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  databaseCellProps,
  registerDatabaseCellPublisher,
  resetDatabaseCellPresence,
} from "./database-cell-presence";

function cell(database: string, entry: string, property: string, canWrite = true) {
  const element = document.createElement("div");
  for (const [name, value] of Object.entries(databaseCellProps(database, entry, property, canWrite))) {
    element.setAttribute(name, value);
  }
  const button = document.createElement("button");
  element.append(button);
  document.body.append(element);
  return button;
}

afterEach(() => {
  resetDatabaseCellPresence();
  document.body.replaceChildren();
});

describe("database cell presence", () => {
  it("publishes the cell that takes the focus and withdraws it when focus leaves", () => {
    const publish = vi.fn();
    registerDatabaseCellPublisher("db", publish);
    const first = cell("db", "entry-1", "status");
    const outside = document.createElement("button");
    document.body.append(outside);

    first.focus();
    expect(publish).toHaveBeenLastCalledWith({ entry: "entry-1", property: "status" });
    outside.focus();
    expect(publish).toHaveBeenLastCalledWith(null);
  });

  it.each(["data-radix-popper-content-wrapper", "data-database-cell-editor"])(
    "keeps the cell while what it opened (%s) has the focus", (layerAttribute) => {
    const publish = vi.fn();
    registerDatabaseCellPublisher("db", publish);
    const trigger = cell("db", "entry-1", "status");
    const layer = document.createElement("div");
    layer.setAttribute(layerAttribute, "");
    const option = document.createElement("button");
    layer.append(option);
    document.body.append(layer);

    trigger.focus();
    option.focus();
    expect(publish).toHaveBeenCalledTimes(1);
  });

  it("never publishes a cell its viewer cannot edit", () => {
    const publish = vi.fn();
    registerDatabaseCellPublisher("db", publish);
    cell("db", "entry-1", "status", false).focus();
    expect(publish).not.toHaveBeenCalled();
  });

  it("tells the database left behind when focus moves to another one", () => {
    const first = vi.fn();
    const second = vi.fn();
    registerDatabaseCellPublisher("db-1", first);
    registerDatabaseCellPublisher("db-2", second);
    cell("db-1", "a", "p").focus();
    cell("db-2", "b", "p").focus();
    expect(first).toHaveBeenLastCalledWith(null);
    expect(second).toHaveBeenLastCalledWith({ entry: "b", property: "p" });
  });
});
