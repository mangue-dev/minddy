/**
 * Pure builders for the public site's JSON-LD (schema.org).
 *
 * They take absolute URLs instead of reading the site origin, so a test can
 * check a graph without the server-only configuration.
 */

export interface BreadcrumbItem {
  /** Label of this level, as the page names it. */
  name: string;
  /** Absolute URL of this level. */
  url: string;
}

/**
 * The position of a page in the site, from the home page down to the page
 * itself. Google reads it to show a readable trail instead of the raw URL, and
 * needs at least two levels.
 */
export function breadcrumbList(pageUrl: string, trail: readonly BreadcrumbItem[]) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: trail.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Serializes a graph for a `<script type="application/ld+json">` element.
 * The strings come from the catalogs and the manual, but a `<` followed by
 * `/script>` would close the element: every `<` becomes its Unicode escape,
 * which `JSON.parse` reads back as the original character.
 */
export function serializeJsonLd(graph: readonly unknown[]): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replaceAll("<", "\\u003c");
}

export interface ComparedProduct {
  /** Proper name of the other product. */
  name: string;
  /** Its official site. */
  url: string;
}

/**
 * The two products a comparison page is about: minddy, by the `@id` of the
 * software node the home page declares, and the other product as its own
 * `SoftwareApplication`. Without them the page is an anonymous `WebPage`, and
 * an engine has to read the prose to learn which products it compares.
 */
export function comparisonSubjects(pageUrl: string, softwareId: string, other: ComparedProduct) {
  const otherId = `${pageUrl}#compared-software`;
  return {
    about: [{ "@id": softwareId }, { "@id": otherId }],
    node: {
      "@type": "SoftwareApplication",
      "@id": otherId,
      name: other.name,
      url: other.url,
      applicationCategory: "BusinessApplication",
    },
  };
}

/**
 * The products a list page names, in display order, as an `ItemList` of
 * `SoftwareApplication`. An engine reads the list from the graph instead of
 * guessing it from the table.
 */
export function softwareItemList(pageUrl: string, items: readonly ComparedProduct[]) {
  return {
    "@type": "ItemList",
    "@id": `${pageUrl}#tools`,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: { "@type": "SoftwareApplication", name: item.name, url: item.url },
    })),
  };
}
