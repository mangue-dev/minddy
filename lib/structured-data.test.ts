import { describe, expect, it } from "vitest";
import { breadcrumbList, comparisonSubjects, serializeJsonLd, softwareItemList } from "@/lib/structured-data";

describe("public structured data", () => {
  it("numbers a breadcrumb trail from the home page down to the page", () => {
    const page = "https://minddy.example/docs/pages";
    const trail = breadcrumbList(page, [
      { name: "minddy", url: "https://minddy.example" },
      { name: "Documentation", url: "https://minddy.example/docs" },
      { name: "Pages", url: page },
    ]);

    expect(trail["@id"]).toBe(`${page}#breadcrumb`);
    expect(trail.itemListElement.map(({ position }) => position)).toEqual([1, 2, 3]);
    expect(trail.itemListElement.at(-1)).toMatchObject({ name: "Pages", item: page });
  });

  it("keeps catalog text from closing the script element", () => {
    const graph = [{ "@type": "WebPage", name: "</script><script>alert(1)</script>" }];
    const serialized = serializeJsonLd(graph);

    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)["@graph"]).toEqual(graph);
  });

  it("names both products of a comparison page", () => {
    const page = "https://minddy.example/alternatives/jira";
    const { about, node } = comparisonSubjects(page, "https://minddy.example/#software", {
      name: "Jira",
      url: "https://www.atlassian.com/software/jira",
    });

    expect(about).toEqual([{ "@id": "https://minddy.example/#software" }, { "@id": node["@id"] }]);
    expect(node).toMatchObject({ "@type": "SoftwareApplication", name: "Jira", url: "https://www.atlassian.com/software/jira" });
    expect(node["@id"]).not.toBe("https://minddy.example/#software");
  });

  it("lists the products of a list page in display order", () => {
    const page = "https://minddy.example/best/issue-trackers";
    const list = softwareItemList(page, [
      { name: "Kaneo", url: "https://kaneo.app" },
      { name: "minddy", url: "https://minddy.example/" },
    ]);

    expect(list).toMatchObject({ "@type": "ItemList", "@id": `${page}#tools`, numberOfItems: 2 });
    expect(list.itemListElement.map(({ position, item }) => [position, item.name])).toEqual([[1, "Kaneo"], [2, "minddy"]]);
  });
});
