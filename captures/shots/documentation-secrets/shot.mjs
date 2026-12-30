/**
 * Secrets (MIN-1277): the project settings tab, for the manual.
 *
 *   CAPTURE_LOCALES=en,fr node captures/shots/documentation-secrets/shot.mjs
 *   node scripts/documentation-figures-webp.mjs
 *
 * The secrets come from this file through an intercepted response: the demo
 * project keeps none, and every business write is refused.
 */
import { openPage, settle, CAPTURE, CAPTURE_LOCALES } from "../../lib/browser.mjs";
import { auroraProjectId } from "../../lib/config.mjs";
import { settleDocumentationPage, captureDocumentationControl } from "../../lib/documentation-frame.mjs";

const locales = process.env.CAPTURE_LOCALES?.split(",").filter(Boolean) ?? CAPTURE_LOCALES;
const projectId = auroraProjectId(CAPTURE.baseUrl);

// Name and note of a text, a file and a secret still waiting for its value.
const TEXTS = {
  en: [["Local environment", "To place at the root of the repository"], ["Stripe test key", "Dashboard → Developers → API keys"], ["Weather API token", ""]],
  fr: [["Environnement local", "À placer à la racine du dépôt"], ["Clé de test Stripe", "Dashboard → Développeurs → Clés API"], ["Token de l’API météo", ""]],
  de: [["Lokale Umgebung", "Gehört in das Stammverzeichnis des Repositorys"], ["Stripe-Testschlüssel", "Dashboard → Entwickler → API-Schlüssel"], ["Token der Wetter-API", ""]],
  es: [["Entorno local", "Va en la raíz del repositorio"], ["Clave de prueba de Stripe", "Dashboard → Desarrolladores → Claves de API"], ["Token de la API del tiempo", ""]],
  it: [["Ambiente locale", "Va nella radice del repository"], ["Chiave di test Stripe", "Dashboard → Sviluppatori → Chiavi API"], ["Token dell’API meteo", ""]],
  "pt-BR": [["Ambiente local", "Fica na raiz do repositório"], ["Chave de teste da Stripe", "Dashboard → Desenvolvedores → Chaves de API"], ["Token da API do clima", ""]],
};

function secrets(locale, owner) {
  const [file, text, waiting] = TEXTS[locale];
  return [
    { ...named(file), fileName: ".env.local", bytes: 1480, isText: true, revision: 2 },
    { ...named(text), fileName: null, bytes: 107, isText: true, revision: 1 },
    { ...named(waiting), fileName: null, bytes: null, isText: null, revision: 0 },
  ].map((secret, index) => ({
    ...secret, id: `6a1f0c3e-5b7d-4e21-9c84-0d2e4f6a8b1${index}`, projectId, createdBy: owner,
    createdAt: CAPTURE.frozenNow, updatedAt: CAPTURE.frozenNow,
  }));
}
const named = ([name, note]) => ({ name, note });

for (const locale of locales) {
  const { browser, context, page } = await openPage({
    locale, theme: "light", viewport: { width: 1440, height: 1400 }, launchArgs: ["--force-color-profile=srgb", "--disable-lcd-text"],
  });
  try {
    await context.route("**/api/**", (route) =>
      route.request().method() === "GET" || new URL(route.request().url()).pathname.startsWith("/api/me/app-tabs")
        ? route.fallback() : route.abort("blockedbyclient"));
    await context.route(`**/api/projects/${projectId}/secrets`, async (route) => {
      const { members } = await (await context.request.get(`${CAPTURE.baseUrl}/api/projects/${projectId}/members`)).json();
      const owner = members.find((member) => member.is_owner).user_id;
      const people = members.filter((member) => !member.is_owner).slice(0, 2).map((member) => member.user_id);
      await route.fulfill({ json: { access: "manage", ready: true, secrets: secrets(locale, owner), people } });
    });
    await page.goto(`${CAPTURE.baseUrl}/projects/${projectId}/settings?tab=secrets`, { waitUntil: "load" });
    const section = page.locator("#settings-section-project-secrets");
    await section.getByText(TEXTS[locale][2][0], { exact: true }).waitFor();
    await page.getByRole("switch").first().waitFor();
    await settle(page);
    await settleDocumentationPage(page, locale);
    await page.mouse.move(8, 8);
    await captureDocumentationControl(page, section.locator("xpath=ancestor::div[contains(@class, 'gap-8')][1]"), `public/documentation/${locale}/project-secrets.png`);
    console.log(`${locale}: project-secrets captured`);
  } finally {
    await browser.close();
  }
}
