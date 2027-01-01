import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { expect, test } from "@playwright/test";

const manifest = JSON.parse(readFileSync(new URL("../public-release.json", import.meta.url), "utf8"));
const api = "https://pmersion-pmero-public.pmersion-lab.workers.dev/api/p-mero";

test("every delivered file matches the release manifest", () => {
  const root = new URL("../", import.meta.url);
  const entries = Object.entries(manifest.files);
  expect(entries.length).toBeGreaterThan(0);
  for (const [path, expected] of entries) {
    const url = new URL(path, root);
    expect(url.href.startsWith(root.href), path).toBe(true);
    const digest = createHash("sha256").update(readFileSync(url)).digest("hex");
    expect(digest, path).toBe(expected);
  }
  for (const path of manifest.removePublishedPaths) {
    expect(existsSync(new URL(path, root)), path).toBe(false);
  }
});

async function guardReadOnlyPmero(page, baseURL) {
  const local = new URL(baseURL).hostname === "127.0.0.1";
  const methods = [];
  await page.route(api, (route) => {
    const method = route.request().method();
    methods.push(method);
    if (method === "POST") return route.abort();
    if (!local) return route.continue();
    return route.fulfill({
      json: { enabled: true, access: "visitor", data_scope: "fictional-demo" },
      headers: { "Access-Control-Allow-Origin": baseURL },
    });
  });
  return () => expect(methods).not.toContain("POST");
}

export async function exactSource(request) {
  await expect.poll(async () => {
    try {
      const response = await request.get("/public-release.json", { timeout: 8000 });
      if (!response.ok()) return null;
      const { sourceCommit, version } = await response.json();
      return { sourceCommit, version };
    } catch {
      return null;
    }
  }, { timeout: 120_000 }).toEqual({ sourceCommit: manifest.sourceCommit, version: manifest.version });
}

test("the new home opens by default, in French, and leads to the delays drawn as arches", async ({ page, request }, info) => {
  await exactSource(request);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const width = page.viewportSize().width;
  const capture = (view) => page.screenshot({
    path: info.outputPath(`direction-d-${view}-${width}.jpg`),
    type: "jpeg",
    quality: 78,
    animations: "disabled",
  });
  const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.goto("/beta/");
  await expect(page.getByRole("heading", { name: "Faites vos erreurs ici. Pas sur le vrai projet." })).toBeVisible();
  const menu = page.getByRole("navigation", { name: "Outils PMersion" });
  for (const name of ["Projets", "Apprendre", "S’entraîner", "Décider", "P-Mero"])
    await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
  const trades = page.getByRole("group", { name: "Quel est votre métier ?" }).getByRole("button");
  await expect(trades).toHaveCount(24);
  const scene = page.getByRole("img", { name: /^Le signe pm en grand/ });
  await expect.poll(() => scene.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Santé", exact: true }).click();
  await expect(scene).toHaveAccessibleName(/« Santé »/);
  await expect.poll(() => scene.evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.getByRole("button", { name: "Tous", exact: true }).click();
  await fits();
  await capture("accueil");

  await page.getByRole("button", { name: "Mode nuit" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
  await page.getByRole("button", { name: "Mode jour" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "day");

  // Le texte et les boutons restent au-dessus de l'image, quelle que soit la largeur.
  const [actions, world] = await page.evaluate(() => {
    const box = document.querySelector(".welcome-scene > div").getBoundingClientRect();
    return [
      document.querySelector(".welcome-actions").getBoundingClientRect().bottom,
      box.top + box.height * (innerWidth < 600 ? 0.465 : 0.418),
    ];
  });
  expect(actions).toBeLessThanOrEqual(world);

  await page.getByRole("button", { name: "Voir les treize volets" }).click();
  await page.getByRole("link", { name: "Ouvrir ce volet : Délais" }).click();
  await expect(page.getByRole("heading", { name: "3 jalons à venir en retard" })).toBeVisible();
  await expect(page.getByRole("img", { name: /^Le projet en arches/ })).toHaveAccessibleName(/Site prêt : 9 jours ouvrés de retard/);
  await fits();
  await capture("projects");

  await menu.getByRole("link", { name: "Apprendre", exact: true }).click();
  await expect(page).toHaveURL(/\/beta\/#\/learn$/);
  await expect(page.getByRole("heading", { name: "Apprendre", exact: true })).toBeVisible();
  await fits();
  await capture("learn");

  await menu.getByRole("link", { name: "Décider", exact: true }).click();
  await expect(page).toHaveURL(/\/beta\/#\/decision-lab$/);
  await expect(page.getByRole("region", { name: "Tableau comparatif des variantes" })).toBeVisible();
  await fits();
  await capture("decision-lab");

  await menu.getByRole("link", { name: "S’entraîner", exact: true }).click();
  await expect(page).toHaveURL(/\/beta\/#\/simulate$/);
  await expect(page.getByRole("heading", { name: "S’entraîner", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Simuler le projet Hôtel/ })).toBeVisible();
  await fits();
  await capture("simulate");
  expect(errors).toEqual([]);
});

test("the former windowed desk stays reachable with its commands and saved simulation", async ({ page, request }) => {
  await exactSource(request);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/beta/?workspace=d");
  const dock = page.getByRole("navigation", { name: "Outils PMersion" });
  await expect(dock).toBeVisible();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Commandes PMersion" });
  await expect(palette).toHaveAttribute("aria-modal", "true");
  const search = palette.getByRole("combobox");
  await expect(search).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(palette).toHaveCount(0);

  await dock.getByRole("button", { name: "S’entraîner", exact: true }).click();
  const simulation = page.getByRole("region", { name: "S’entraîner", exact: true });
  await expect(simulation.getByText("J58", { exact: true })).toBeVisible();
  await simulation.getByRole("button", { name: "Maintenir", exact: true }).click();
  await expect(simulation.getByText("J68", { exact: true })).toBeVisible();
  await page.reload();
  await expect(simulation.getByText("J68", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the privacy address leads to the data page and the installation files are served", async ({ page, request }) => {
  await exactSource(request);
  await page.goto("/beta/confidentialite.html");
  await expect(page).toHaveURL(/\/#\/donnees$/);
  await expect(page.getByRole("heading", { name: "Données et sauvegardes", exact: true })).toBeVisible();
  const installation = await request.get("/beta/manifest.webmanifest");
  expect(installation.ok()).toBe(true);
  for (const { src } of JSON.parse(await installation.text()).icons)
    expect((await request.get(src)).ok()).toBe(true);
  const icon = await request.get("/favicon.svg");
  expect(createHash("sha256").update(await icon.body()).digest("hex")).toBe(manifest.files["favicon.svg"]);
});

test("the public Studio connects Hôtel simulation and comparison and preserves the historical link", async ({ page, request, baseURL }) => {
  await exactSource(request);
  const assertReadOnly = await guardReadOnlyPmero(page, baseURL);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/?workspace=pages");
  await expect(page.getByRole("heading", { name: "Faites vos erreurs ici. Pas sur le vrai projet." })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Outils PMersion" });
  await expect(navigation).toBeVisible();
  await page.getByRole("link", { name: "Explorer le projet Hôtel" }).click();
  await page.getByRole("link", { name: "Simulation", exact: true }).click();
  await expect(page.getByRole("img", { name: "Hôtel fictif de 120 chambres en 3D" })).toBeVisible();
  await page.getByRole("button", { name: "Maintenir", exact: true }).click();
  await page.getByRole("link", { name: "Comparaison", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("ouverture J68");
  await page.reload();
  await expect(page.getByRole("status")).toContainText("ouverture J68");
  await page.getByRole("button", { name: "Poser une question à P-Mero" }).click();
  await expect(page).toHaveURL(/#\/p-mero\?contexte=simulate$/);
  await page.reload();
  await expect(page.getByText("Contexte de l’écran · S’entraîner")).toBeVisible();
  await navigation.getByRole("link", { name: "P-Mero", exact: true }).click();
  await expect(page.getByText("Contexte de l’écran · Accueil")).toBeVisible();
  await page.goto("/hotel?vue=planning");
  await expect(page).toHaveURL(/\/#\/hotel\?vue=planning$/);
  await expect(navigation).toBeVisible();
  expect(errors).toEqual([]);
  assertReadOnly();
});

test("the public Projects dashboard can be scrolled with the keyboard", async ({ page, request }) => {
  await exactSource(request);
  await page.goto("/?workspace=pages#/projects/atelier");
  const planning = page.getByRole("region", { name: "Planning des tâches" });
  await planning.focus();
  await expect(planning).toBeFocused();
  if (await planning.evaluate((element) => element.scrollWidth > element.clientWidth)) {
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => planning.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  }
  const risks = page.getByRole("region", { name: "Risques et décision" });
  await risks.focus();
  await expect(risks).toBeFocused();
});

test("the exact Hôtel model is served and the public P-Mero composer is ready", async ({ page, request, baseURL }) => {
  await exactSource(request);
  const assertReadOnly = await guardReadOnlyPmero(page, baseURL);
  const modelPath = "beta/models/hotel120.glb";
  const model = await request.get(`/${modelPath}`);
  expect(model.ok()).toBe(true);
  expect(createHash("sha256").update(await model.body()).digest("hex")).toBe(manifest.files[modelPath]);
  await page.goto("/?workspace=pages");
  await page.getByRole("navigation", { name: "Outils PMersion" }).getByRole("link", { name: "P-Mero", exact: true }).click();
  const panel = page.getByRole("region", { name: "Assistant P-Mero", exact: true });
  const question = panel.getByRole("textbox", { name: "Question à P-Mero" });
  await expect(question).toBeEnabled();
  await expect(question).toHaveAccessibleDescription(/Utilise des données fictives.*transmis\./);
  await expect(panel.getByRole("log", { name: "Conversation P-Mero" })).toBeEmpty();
  await expect(panel.getByRole("button", { name: "Envoyer", exact: true })).toBeDisabled();
  await expect(panel.getByRole("button", { name: "Comment construire un planning fiable ?" })).toBeVisible();
  await page.getByRole("link", { name: "Données et sauvegardes", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Données et sauvegardes", exact: true })).toBeVisible();
  await expect(page.getByText(/son service reçoit le message et le contexte de l’échange/)).toBeVisible();
  assertReadOnly();
});

test("discovery has an available LinkedIn preview and an accessible demo entrance", async ({ page, request }) => {
  await exactSource(request);
  await page.goto("/?workspace=pages");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://pmersion.com/beta/share-card.png");
  const image = await request.get("/beta/share-card.png");
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/png");
  const bytes = await image.body();
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
  await page.getByRole("link", { name: "Espace démo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Démo Hôtel gratuite" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Créer mon accès" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Me connecter" })).toBeVisible();
  await expect(page.getByText(/Sur invitation, scénarios supplémentaires et outils de pilotage/)).toBeVisible();
  await page.getByRole("link", { name: "Explorer le projet Hôtel sans compte" }).click();
  await expect(page.getByRole("heading", { name: "Hôtel · 120 chambres" })).toBeVisible();
});

test("the site policy blocks nothing the pages need and the root files are served", async ({ page, request, baseURL }) => {
  await exactSource(request);
  const assertReadOnly = await guardReadOnlyPmero(page, baseURL);
  const blocked = [];
  page.on("console", (message) => {
    if (/Content.Security.Policy/i.test(message.text())) blocked.push(message.text());
  });
  for (const route of ["/", "/projects/derive?exemple=entrepot", "/projects/pilotage", "/projects/risques", "/secteurs", "/hotel", "/simulate/hotel-episode", "/projects/hotel/simulation", "/decision-lab?outil=edition", "/espace", "/p-mero"]) {
    await page.goto(`/#${route}`);
    await page.reload();
    await expect(page.locator("h1").first()).toBeAttached();
    await page.waitForLoadState("networkidle");
  }
  expect(blocked).toEqual([]);
  await page.goto("/404.html");
  await expect(page.getByRole("heading", { name: "Cette page n’existe pas." })).toBeVisible();
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: https://pmersion.com/sitemap.xml");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("<loc>https://pmersion.com/</loc>");
  assertReadOnly();
});
