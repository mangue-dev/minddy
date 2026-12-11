import { describe, expect, it } from "vitest";

import { buildPageTree, type PageRow } from "./pages";
import { computePageMove, dropModeAt, favoriteDropEffect, favoritePlacement, type PageDropMode } from "./pages-move";

/**
 * MIN-270 — drag and drop of the tree.
 *
 * What is pinned here is what we do NOT see when rereading the code: that a
 * move “after my neighbor below” moves the page (and does not rest it
 * not where it was), and that a deposit in its own descendants is
 * refused BEFORE the network — this is the only thing that separates the tree from an
 * infinite recursion if ever the server guard were to pass.
 */

function page(id: string, parent: string | null, position: string): PageRow {
  return { id, parent_id: parent, title: id, position };
}

/** The tree rendered as paths “a/b/c”, in display order. */
function paths(pages: PageRow[]): string[] {
  const out: string[] = [];
  const walk = (nodes: ReturnType<typeof buildPageTree<PageRow>>, prefix: string) => {
    for (const node of nodes) {
      const path = prefix ? `${prefix}/${node.id}` : node.id;
      out.push(path);
      walk(node.children, path);
    }
  };
  walk(buildPageTree(pages), "");
  return out;
}

/** Applies the move to the flat list, like the cache does. */
function moved(
  pages: PageRow[],
  dragId: string,
  targetId: string,
  mode: PageDropMode
): PageRow[] {
  const move = computePageMove(pages, dragId, targetId, mode);
  if (!move) throw new Error("déplacement refusé");
  return pages.map((p) =>
    p.id === dragId
      ? { ...p, parent_id: move.parent_id, position: move.position }
      : p
  );
}

describe("dropModeAt", () => {
  it("découpe la ligne en trois bandes", () => {
    expect(dropModeAt(2, 30)).toBe("before");
    expect(dropModeAt(15, 30)).toBe("inside");
    expect(dropModeAt(28, 30)).toBe("after");
  });

  it("dépose DEDANS sur une ligne sans hauteur mesurable", () => {
    expect(dropModeAt(0, 0)).toBe("inside");
  });
});

describe("computePageMove", () => {
  const flat = [
    page("a", null, "1"),
    page("b", null, "2"),
    page("c", null, "3"),
  ];

  it("réordonne dans la fratrie, sans changer de parent", () => {
    expect(paths(moved(flat, "c", "a", "before"))).toEqual(["c", "a", "b"]);
    expect(paths(moved(flat, "a", "b", "after"))).toEqual(["b", "a", "c"]);
  });

  it("déplace bien vers le bas — la page déplacée sort du calcul", () => {
    // The trap: “a after b” with `a` still counted in the siblings would give
    // a position between a and b, therefore no visible movement.
    expect(paths(moved(flat, "a", "b", "after"))).toEqual(["b", "a", "c"]);
  });

  it("reparente en déposant DEDANS, en fin de sous-pages", () => {
    const nested = [...flat, page("a1", "a", "1")];
    expect(paths(moved(nested, "c", "a", "inside"))).toEqual([
      "a",
      "a/a1",
      "a/c",
      "b",
    ]);
  });

  it("remonte une sous-page à la racine", () => {
    const nested = [page("a", null, "1"), page("a1", "a", "1")];
    const after = moved(nested, "a1", "a", "after");
    expect(after.find((p) => p.id === "a1")?.parent_id).toBeNull();
    expect(paths(after)).toEqual(["a", "a1"]);
  });

  it("refuse de déposer une page sur elle-même", () => {
    expect(computePageMove(flat, "a", "a", "inside")).toBeNull();
  });

  it("refuse de déposer une page dans sa propre descendance", () => {
    const deep = [
      page("a", null, "1"),
      page("b", "a", "1"),
      page("c", "b", "1"),
    ];
    expect(computePageMove(deep, "a", "c", "inside")).toBeNull();
    expect(computePageMove(deep, "a", "c", "before")).toBeNull();
    // But an offspring sibling is still a valid target.
    expect(computePageMove(deep, "c", "b", "after")).not.toBeNull();
  });

  it("rend null sur une cible inconnue", () => {
    expect(computePageMove(flat, "a", "zzz", "inside")).toBeNull();
  });

  it("produit une position qui trie entre ses deux voisines", () => {
    const move = computePageMove(flat, "c", "a", "after");
    expect(move).not.toBeNull();
    expect(move!.position > "1").toBe(true);
    expect(move!.position < "2").toBe(true);
  });
});

describe("favoriteDropEffect", () => {
  const favoriteRootIds = new Set(["fav", "fav-2"]);
  const favoriteSectionIds = new Set(["fav", "fav-child", "fav-2"]);
  const effect = (draggedFavorite: boolean, targetId: string, mode: PageDropMode, draggedId = "dragged") =>
    favoriteDropEffect({ draggedId, draggedFavorite, targetId, mode, favoriteRootIds, favoriteSectionIds });

  it("pins a regular page dropped beside a favorite root", () => {
    expect(effect(false, "fav", "before")).toBe("pin");
    expect(effect(false, "fav", "after")).toBe("pin");
  });

  it("still nests a regular page dropped inside a favorite", () => {
    expect(effect(false, "fav", "inside")).toBe("move");
  });

  it("only moves a regular page dropped beside a favorite's subpage", () => {
    expect(effect(false, "fav-child", "after")).toBe("move");
  });

  it("unpins a favorite dropped in the regular tree", () => {
    expect(effect(true, "plain", "before")).toBe("unpin-and-move");
    expect(effect(true, "plain", "inside")).toBe("unpin-and-move");
  });

  it("keeps a favorite pinned when it moves within the favorites section", () => {
    expect(effect(true, "fav-child", "inside")).toBe("move");
  });

  it("reorders the favorites when a favorite root is dropped beside another", () => {
    expect(effect(true, "fav-2", "before", "fav")).toBe("reorder");
    expect(effect(true, "fav-2", "inside", "fav")).toBe("move");
    // A favorite nested under another one still moves in the tree.
    expect(effect(true, "fav-2", "before", "fav-child")).toBe("move");
  });
});

describe("favoritePlacement", () => {
  const placed = [
    { id: "a", favorite_position: "1" },
    { id: "b", favorite_position: "2" },
    { id: "c", favorite_position: "3" },
  ];

  it("writes only the dropped page between placed neighbors", () => {
    const keys = favoritePlacement(placed, "new", "b", "before")!;
    expect(keys).toHaveLength(1);
    expect(keys[0].id).toBe("new");
    expect(keys[0].favorite_position > "1" && keys[0].favorite_position < "2").toBe(true);
    const last = favoritePlacement(placed, "new", "c", "after")!;
    expect(last[0].favorite_position > "3").toBe(true);
  });

  it("moves a favorite within the list", () => {
    const keys = favoritePlacement(placed, "c", "a", "before")!;
    expect(keys).toEqual([{ id: "c", favorite_position: expect.any(String) }]);
    expect(keys[0].favorite_position < "1").toBe(true);
  });

  it("writes nothing when the page already stands there", () => {
    expect(favoritePlacement(placed, "b", "a", "after")).toBeNull();
    expect(favoritePlacement(placed, "b", "c", "before")).toBeNull();
    expect(favoritePlacement(placed, "b", "b", "after")).toBeNull();
  });

  it("numbers every root once when some favorite has no place yet", () => {
    const mixed = [{ id: "a", favorite_position: "1" }, { id: "b" }, { id: "c", favorite_position: null }];
    const keys = favoritePlacement(mixed, "new", "b", "after")!;
    expect(keys.map((key) => key.id)).toEqual(["a", "b", "new", "c"]);
    const positions = keys.map((key) => key.favorite_position);
    expect([...positions].sort()).toEqual(positions);
    expect(new Set(positions).size).toBe(4);
  });
});
