/**
 * featureCycle — Camille's fortnight, tickets from two mixed projects.
 *
 * See `intent.md`, in particular for the offset of a column: trimmed to the edge
 * left, the board would open on an empty column and leave the 5
 * tickets completed off-camera.
 *
 * node captures/shots/cycle/shot.mjs # produces the PNGs
 * node captures/shots/cycle/shot.mjs --publish # + book on the landing
 */
import { openPage, settle, shoot, CAPTURE, CAPTURE_VARIANTS } from "../../lib/browser.mjs";
import { publishShot, writeManifest } from "../../lib/publish.mjs";
import { catalog } from "../../lib/messages.mjs";

const SLOT = "featureCycle";
const OUT = "captures/shots/cycle/out";

/** 16/10, like the other full-width slots. Widened from 1736 × 1085 when the
 * board started rendering the empty "Canceled" column too: six 352 px columns
 * no longer leave room for the four non-empty ones after the one-step scroll,
 * and the Done column — the whole proof of progress — was cut by 42 px. Same
 * 16/10 ratio, everything fits. */
const VIEWPORT = { width: 1792, height: 1120 };

/** Not one column of the board: 352 px wide + 12 px gutter. */
const COLUMN_PITCH = 364;

const PUBLISH = process.argv.includes("--publish");
const VARIANTS = CAPTURE_VARIANTS;

async function capture({ locale, theme }) {
  const { browser, page } = await openPage({ theme, locale, viewport: VIEWPORT });
  try {
    // Language-independent anchor: a ticket from Beacon, which is not in the
    // cycle only because it is cross-project. If it is missing, the image does not show
    // pas ce qu'elle doit montrer.
    await page.goto(`${CAPTURE.baseUrl}/all`, { waitUntil: "domcontentloaded" });
    await settle(page, { expect: "main h2" });

    // The Cycle tab, designated by its label read from the catalog — the
    // `?view=cycle` deep-link no longer survives a fresh browser context
    // (the app-tabs session rewrites the URL before the effect sees it).
    const cycleTab = (await catalog(locale)).Board.cycleTab;
    await page.getByRole("button", { name: cycleTab, exact: true }).click();
    // Checked on the Cycle tab: since the Lumen statistics project (MIN-878),
    // the All view's long backlog keeps BCN-8 below the fold.
    await page.locator("text=BCN-8").first().waitFor({ state: "visible", timeout: 15_000 });

    // The rings come from a separate calculation: without them the header is bare.
    await page.locator("main").getByText("%", { exact: false }).first()
      .waitFor({ state: "visible", timeout: 15_000 });

    // Since MIN-736 the board hides Done and Canceled by default. Show Done
    // (the proof of progress) and hide the empty Backlog through the board's
    // own Status filter, both read from the catalog.
    const labels = await catalog(locale);
    await page.locator("main").getByRole("button", { name: labels.Field.status, exact: true }).click();
    const statusMenu = page.getByRole("menu", { name: labels.Field.status, exact: true });
    await statusMenu.getByRole("menuitem", { name: labels.Status.done, exact: true }).click();
    await statusMenu.getByRole("menuitem", { name: labels.Status.backlog, exact: true }).click();
    await page.keyboard.press("Escape");
    await page.locator("main h2").filter({ hasText: labels.Status.done }).first()
      .waitFor({ state: "visible", timeout: 15_000 });
    await page.mouse.move(8, 8);

    // Offset by one column step, in the horizontally scrolling container.
    const scrolled = await page.evaluate((pitch) => {
      const el = [...document.querySelectorAll("main *")]
        .find((e) => e.scrollWidth > e.clientWidth + 100);
      if (!el) return null;
      el.scrollLeft = pitch;
      return { applied: el.scrollLeft, max: el.scrollWidth - el.clientWidth };
    }, COLUMN_PITCH);

    // Since MIN-736 the board hides Done and Canceled by default, so it may
    // no longer overflow: nothing to shift then.
    // With Backlog filtered out the board overflows by less than a column:
    // scrolling to its end is enough, and the framing check below still
    // refuses a column cut at the right edge.
    if (scrolled && scrolled.applied !== Math.min(COLUMN_PITCH, scrolled.max)) {
      throw new Error(
        `${locale}/${theme} — défilement impossible (${JSON.stringify(scrolled)}). ` +
          `La colonne vide serait au premier plan.`,
      );
    }

    // Control of framing AFTER scrolling, as for the hero's board.
    const check = await page.evaluate(() => {
      const heads = [...document.querySelectorAll("main h2")];
      const columns = heads.map((h) => {
        let el = h;
        while (el && el.getBoundingClientRect().width < 200) el = el.parentElement;
        const r = el.getBoundingClientRect();
        return { name: h.textContent.trim(), left: r.left, right: r.right };
      });
      const visible = columns.filter((c) => c.right > 0 && c.left < window.innerWidth);
      return {
        visible: visible.map((c) => c.name),
        straddling: columns
          .filter((c) =>
            c.left < window.innerWidth && c.right > window.innerWidth &&
            // Tolerate a sliver: only a genuinely cut column is a framing error.
            Math.min(c.right, window.innerWidth) - Math.max(c.left, 0) > 32,
          )
          .map((c) => c.name),
        // Each card on the cross-project board names its project, as text or
        // through the project mark's accessible name. Search both without
        // anchoring on the card's internal structure.
        projects: [...new Set(
          [
            document.querySelector("main")?.textContent || "",
            ...[...document.querySelectorAll("main [aria-label], main [title]")]
              .map((el) => el.getAttribute("aria-label") || el.getAttribute("title") || ""),
          ].join(" ").match(/Aurora|Beacon/g) || [],
        )],
      };
    });

    // The empty "Canceled" column renders as a 2 px sliver at the right edge —
    // tolerated; a real straddle (a card cut mid-way) is not.
    if (check.straddling.length > 0) {
      throw new Error(`${locale}/${theme} — colonne coupée : ${check.straddling.join(", ")}`);
    }
    if (check.projects.length < 2) {
      throw new Error(
        `${locale}/${theme} — un seul projet visible (${check.projects.join(", ") || "aucun"}). ` +
          `Le cycle doit montrer son caractère cross-projet.`,
      );
    }

    const path = `${OUT}/${locale}-${theme}.png`;
    await shoot(page, path);
    return { path, locale, theme, columns: check.visible, projects: check.projects };
  } finally {
    await browser.close();
  }
}

const results = [];
for (const variant of VARIANTS) {
  const r = await capture(variant);
  console.log(`  ${r.locale}/${r.theme} → ${r.path} · ${r.projects.join(" + ")} · ${r.columns.join(", ")}`);
  results.push(r);
}

if (PUBLISH) {
  console.log("\nLivraison sur la landing :");
  for (const { locale, theme, path } of results) {
    const published = await publishShot({ slot: SLOT, lang: locale, theme, input: path });
    console.log(`  ${published.name} — ${(published.bytes / 1024).toFixed(0)} Ko`);
  }
  const { published } = await writeManifest();
  console.log(`\nManifeste : ${published.length} variante(s) publiée(s).`);
} else {
  console.log("\nRegarde les images, puis relance avec --publish pour les livrer.");
}
