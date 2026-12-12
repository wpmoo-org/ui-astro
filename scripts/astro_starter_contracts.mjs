import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export const digest = (bytes, algorithm = "sha256", encoding = "hex") =>
  createHash(algorithm).update(bytes).digest(encoding);
export const readJson = async (path) =>
  JSON.parse(await readFile(path, "utf8"));

/** Certifies the shipped starter template's configuration/content boundary. */
export function assertMinimalStarterSource(names) {
  for (const name of names) {
    assert.ok(
      !/^(?:routes\/|src\/(?:layouts|views|components)\/|src\/(?:navigation\.js|routes\.js|taxonomy-links\.js|types\.ts)$)/u.test(
        name,
      ),
      `copied host rendering forbidden in minimal starter: ${name}`,
    );
  }
  for (const name of [
    "astro.config.mjs",
    "src/config.js",
    "src/definitions.js",
    "src/content.config.ts",
  ])
    assert.ok(
      names.includes(name),
      `minimal starter configuration missing: ${name}`,
    );
}

export async function treeFiles(root) {
  const result = [];
  async function visit(directory, prefix = "") {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const name = `${prefix}${entry.name}`;
      assert.equal(entry.isSymbolicLink(), false, `source symlink: ${name}`);
      if (entry.isDirectory())
        await visit(join(directory, entry.name), `${name}/`);
      else {
        assert.ok(entry.isFile(), `unsupported file: ${name}`);
        result.push(name);
      }
    }
  }
  await visit(root);
  return result.sort();
}
export async function fileHashes(root, names) {
  return Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [
        name,
        digest(await readFile(join(root, name))),
      ]),
    ),
  );
}
export async function assertStarterArchives(root, artifacts) {
  for (const [name, artifact] of Object.entries(artifacts)) {
    assert.match(
      artifact.filename,
      /^[a-zA-Z0-9._-]+\.tgz$/,
      "archive filename must be local",
    );
    const bytes = await readFile(join(root, artifact.filename));
    assert.equal(digest(bytes), artifact.sha256, `archive changed: ${name}`);
    assert.equal(
      `sha512-${digest(bytes, "sha512", "base64")}`,
      artifact.integrity,
      `archive integrity changed: ${name}`,
    );
  }
}
export function validateStarterLock(manifest, lock, artifacts) {
  assert.deepEqual(
    Object.keys(artifacts),
    ["@wpmoo/astro"],
    "one SDK artifact required",
  );
  assert.ok(
    !manifest.dependencies["@wpmoo/astro-theme-starter"] &&
      !lock.packages["node_modules/@wpmoo/astro-theme-starter"],
    "theme dependency forbidden in direct starter",
  );
  assert.equal(lock.lockfileVersion, 3, "real v3 lock required");
  assert.equal(
    manifest.workspaces,
    undefined,
    "independent project cannot use workspaces",
  );
  for (const [path, record] of Object.entries(lock.packages)) {
    assert.ok(!record.link, `workspace link forbidden: ${path}`);
    if (path)
      assert.ok(
        path.startsWith("node_modules/"),
        `source resolution forbidden: ${path}`,
      );
    if (record.resolved?.startsWith("file:")) {
      assert.ok(
        Object.keys(artifacts).some((name) => path === `node_modules/${name}`),
        `foreign file dependency: ${path}`,
      );
    }
  }
  for (const [name, artifact] of Object.entries(artifacts)) {
    const expected = `file:../${artifact.filename}`;
    const record = lock.packages[`node_modules/${name}`];
    assert.equal(
      manifest.dependencies[name],
      expected,
      `exact archive required: ${name}`,
    );
    assert.equal(lock.packages[""].dependencies[name], expected);
    assert.equal(record.resolved, expected);
    assert.equal(record.version, artifact.manifest.version);
    assert.equal(record.integrity, artifact.integrity);
  }
  for (const [name, version] of Object.entries({
    astro: "7.5.1",
    "@wpmoo/ui": "2.3.0",
    bootstrap: "5.3.8",
    "@astrojs/mdx": "8.2.0",
    "@astrojs/check": "0.9.10",
    typescript: "6.0.3",
  })) {
    assert.equal(
      lock.packages[`node_modules/${name}`]?.version,
      version,
      `pin changed: ${name}`,
    );
  }
}

export function starterRoutes(profile) {
  const main = profile.mainLanguage;
  const category = {
    category: { en: "category", de: "kategorie" },
    short: { en: "c", de: "k" },
    root: { en: "", de: "" },
  }[profile.categoryProfile];
  assert.ok(["en", "de"].includes(main) && category, "invalid profile");
  const paths = {
    en: {
      home: "",
      about: "about",
      services: "services",
      contact: "contact",
      enhanced: "enhanced",
      guide: "placement-guide",
      announcement: "blog/announcement",
      update: "blog/project-update",
      archive: "blog",
      category: [category.en, "guides"].filter(Boolean).join("/"),
      categoryCompany: [category.en, "company"].filter(Boolean).join("/"),
      categoryNews: [category.en, "news"].filter(Boolean).join("/"),
      tag: "tag/astro",
      tagMdx: "tag/mdx",
      tagRelease: "tag/release",
      sector: "foundation",
      sectorDevelopment: "development",
      native: "native-action",
      sitemap: "sitemap",
      error: "404",
    },
    de: {
      home: "",
      about: "ueber-uns",
      services: "leistungen",
      contact: "kontakt",
      enhanced: "erweitert",
      guide: "platzierungen",
      announcement: "beitraege/ankuendigung",
      update: "beitraege/projektupdate",
      archive: "beitraege",
      category: [category.de, "anleitungen"].filter(Boolean).join("/"),
      categoryCompany: [category.de, "unternehmen"].filter(Boolean).join("/"),
      categoryNews: [category.de, "neuigkeiten"].filter(Boolean).join("/"),
      tag: "schlagwort/astro",
      tagMdx: "schlagwort/mdx",
      tagRelease: "schlagwort/veroeffentlichung",
      sector: "grundlagen",
      sectorDevelopment: "entwicklung",
      native: "native-action",
      sitemap: "sitemap",
      error: "404",
    },
  };
  const result = {};
  for (const locale of ["en", "de"]) {
    for (const [key, path] of Object.entries(paths[locale])) {
      const href = `/${[locale === main ? "" : locale, path].filter(Boolean).join("/")}`;
      const file =
        href === "/"
          ? "index.html"
          : href === "/404"
            ? "404.html"
            : `${href.slice(1)}/index.html`;
      result[file] = { key, locale, href };
    }
  }
  return result;
}
const decode = (value) =>
  value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
function attrs(source) {
  return Object.fromEntries(
    [...source.matchAll(/([^\s=]+)(?:="([^"]*)"|='([^']*)')?/gu)].map(
      (match) => [match[1], decode(match[2] ?? match[3] ?? "")],
    ),
  );
}
// Hand-checked pilot membership, independent of the SDK's filtering queries.
const archiveItems = {
  archive: ["announcement", "update"],
  category: ["enhanced", "guide", "update"],
  categoryCompany: ["about", "services"],
  categoryNews: ["announcement", "update"],
  tag: ["enhanced", "guide", "services", "update"],
  tagMdx: ["enhanced"],
  tagRelease: ["announcement", "update"],
  sector: ["about", "announcement", "update"],
  sectorDevelopment: ["enhanced", "guide", "services", "update"],
};
const entryTerms = {
  home: [],
  contact: [],
  native: [],
  about: ["categoryCompany", "sector"],
  services: ["categoryCompany", "tag", "sectorDevelopment"],
  enhanced: ["category", "tag", "tagMdx", "sectorDevelopment"],
  guide: ["category", "tag", "sectorDevelopment"],
  announcement: ["categoryNews", "tagRelease", "sector"],
  update: [
    "category",
    "categoryNews",
    "tag",
    "tagRelease",
    "sector",
    "sectorDevelopment",
  ],
};
async function layoutModulePaths(root, files) {
  const pattern = /^_astro\/(Layout|SiteLayout)\.astro_[\w.-]+\.js$/u;
  const modules = files.filter((file) => pattern.test(file));
  assert.deepEqual(modules.map((file) => file.match(pattern)[1]).sort(), ["Layout", "SiteLayout"],
    "one emitted module for each layout");
  const shared = new Set();
  for (const file of modules) {
    const source = await readFile(join(root, file), "utf8");
    const imports = [...source.matchAll(/\bfrom\s*["']\.\/(bootstrap\.[\w-]+\.js)["']/gu)];
    assert.equal(imports.length, 1, "layout imports one Bootstrap module");
    assert.doesNotMatch(source, /\bwindow\.bootstrap\s*=(?!=)/u, "Bootstrap initializes in the shared module");
    shared.add(imports[0][1]);
  }
  assert.equal(shared.size, 1, "layouts share the same Bootstrap module");
  const [bootstrap] = shared;
  const source = await readFile(join(root, "_astro", bootstrap), "utf8");
  assert.equal([...source.matchAll(/\bwindow\.bootstrap\s*=(?!=)/gu)].length, 1, "one Bootstrap initialization");
  return modules.map((file) => "/" + file).sort();
}

export function inspectStarterHtml(html, route, routes, inset, runtimeModules) {
  const tags = (name) =>
    [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, "gu"))].map((match) =>
      attrs(match[1]),
    );
  const anchors = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gu)].map(
    (match) => ({
      ...attrs(match[1]),
      body: match[2],
      text: decode(match[2].replace(/<[^>]*>/gu, "")).trim(),
    }),
  );
  assert.equal(tags("html").length, 1, "one document");
  assert.equal(tags("html")[0].lang, route.locale, "selected language");
  assert.equal(
    tags("main").filter((tag) => tag.id === "main-content").length,
    1,
    "one main",
  );
  assert.equal(
    tags("div").filter((tag) => tag["data-moo-document-owner"] === "true")
      .length,
    1,
    "one document owner",
  );
  const scripts = tags("script").filter((tag) => tag.type === "module" && tag.src);
  assert.deepEqual(scripts.map((tag) => tag.src).sort(), runtimeModules, "layout runtime entrypoints");
  const rail = tags("div").filter((tag) =>
    Object.hasOwn(tag, "data-page-container"),
  );
  assert.equal(rail.length, 1, "one content inset owner");
  assert.deepEqual(
    rail[0].class.split(/\s/u).filter((name) => /^py-/u.test(name)),
    [inset],
    "project inset replacement",
  );
  assert.equal(
    tags("div").filter((tag) => tag["data-slot"] === "sidebar-wrapper").length,
    1,
    "sidebar inherited",
  );
  const urls = new Map(
    Object.values(routes).map((value) => [value.href, value]),
  );
  const taxonomyNavigation = {};
  const groupLabels =
    route.locale === "de"
      ? ["Kategorien", "Schlagwörter", "Bereiche"]
      : ["Categories", "Tags", "Sectors"];
  const groupKeys = [
    ["category", "categoryCompany", "categoryNews"],
    ["tag", "tagMdx", "tagRelease"],
    ["sector", "sectorDevelopment"],
  ];
  for (const [index, label] of groupLabels.entries()) {
    const controls = tags("button").filter(
      (tag) => tag["aria-label"] === label,
    );
    assert.equal(controls.length, 1, `one taxonomy submenu: ${label}`);
    const id = controls[0]["aria-controls"];
    assert.match(id, /^[\w-]+$/u, "submenu control target");
    const container = html.match(
      new RegExp(`<(div|ul)\\b[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/\\1>`, "u"),
    );
    assert.ok(container, "controlled submenu exists");
    taxonomyNavigation[label] = [...container[2].matchAll(/<a\b([^>]*)>/gu)]
      .map((link) => attrs(link[1]).href)
      .sort();
    assert.deepEqual(
      taxonomyNavigation[label],
      groupKeys[index]
        .map(
          (key) =>
            Object.values(routes).find(
              (value) => value.key === key && value.locale === route.locale,
            ).href,
        )
        .sort(),
      `taxonomy navigation differs: ${label}`,
    );
  }
  for (const anchor of anchors) {
    if (!anchor.href || anchor.href.startsWith("#")) continue;
    if (route.key === "sitemap" && anchor.href === "/sitemap.xml") continue;
    assert.ok(
      urls.has(anchor.href),
      `link has no emitted target: ${anchor.href}`,
    );
    if (anchor.class?.split(" ").includes("sidebar-menu-button"))
      assert.equal(
        urls.get(anchor.href).locale,
        route.locale,
        "sidebar preserves language",
      );
    if (anchor.class?.split(" ").includes("btn"))
      assert.ok(
        !/<p\b/iu.test(anchor.body),
        "Action must not contain a paragraph",
      );
  }
  const metadata = tags("link");
  const canonical = metadata.filter((tag) => tag.rel === "canonical");
  const alternates = metadata
    .filter((tag) => tag.rel === "alternate")
    .map((tag) => ({ locale: tag.hreflang, href: tag.href }))
    .sort((a, b) => a.locale.localeCompare(b.locale));
  const pair = Object.values(routes).filter((value) => value.key === route.key);
  if (route.key === "error") {
    assert.equal(canonical.length, 0, "error canonical omitted");
    assert.deepEqual(alternates, [], "error alternates omitted");
    const title =
      route.locale === "de" ? "Diese Seite fehlt" : "Page not found";
    assert.ok(html.includes(title), "resolved error title");
    assert.ok(
      html.includes(
        route.locale === "de"
          ? "Die angeforderte Seite wurde nicht gefunden."
          : "The page you requested could not be found.",
      ),
      "inherited error description",
    );
    const home = Object.values(routes).find(
      (value) => value.key === "home" && value.locale === route.locale,
    ).href;
    assert.ok(
      anchors.some(
        (a) =>
          a.href === home &&
          a.text ===
            (route.locale === "de" ? "Zur Startseite" : "Back to home"),
      ),
      "localized error recovery",
    );
  } else {
    assert.equal(canonical.length, 1, "one canonical");
    assert.equal(
      canonical[0].href,
      `https://starter.example.test${route.href}`,
      "canonical identity",
    );
    assert.deepEqual(
      alternates,
      pair
        .map((value) => ({
          locale: value.locale,
          href: `https://starter.example.test${value.href}`,
        }))
        .sort((a, b) => a.locale.localeCompare(b.locale)),
      "translated alternates",
    );
  }
  if (["enhanced", "native"].includes(route.key)) {
    const label =
      route.key === "native"
        ? route.locale === "de"
          ? "Zur Startseite"
          : "Back to home"
        : route.locale === "de"
          ? "Native Seite öffnen"
          : "Explore the native page";
    const target = Object.values(routes).find(
      (value) =>
        value.key === (route.key === "enhanced" ? "native" : "home") &&
        value.locale === route.locale,
    ).href;
    const controls = anchors.filter(
      (a) => a.text === label && a.class?.split(" ").includes("btn"),
    );
    assert.equal(controls.length, 1, "one literal Action label");
    assert.equal(controls[0].href, target, "locale Action target");
  }
  const controls = tags("button");
  const themeControls = controls.filter((tag) =>
    Object.hasOwn(tag, "data-moo-theme-toggle"),
  );
  assert.equal(themeControls.length, 1, "one configured theme control");
  assert.equal(
    themeControls[0]["data-moo-theme-label-light"],
    route.locale === "de" ? "Hellen Modus aktivieren" : "Switch to light mode",
    "localized theme action",
  );
  assert.equal(
    controls.filter(
      (tag) =>
        tag["aria-label"] === (route.locale === "de" ? "Sprache" : "Language"),
    ).length,
    1,
    "one configured language control",
  );
  const languageTargets =
    route.key === "error"
      ? Object.values(routes).filter((value) => value.key === "home")
      : pair;
  for (const target of languageTargets)
    assert.ok(
      anchors.some(
        (anchor) =>
          anchor.lang === target.locale &&
          anchor.hreflang === target.locale &&
          anchor.href === target.href,
      ),
      "prepared translation control",
    );
  const dates = tags("time").map((tag) => tag.datetime);
  const termLinks = [];
  if (Object.hasOwn(entryTerms, route.key)) {
    const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/u)?.[1];
    assert.ok(article, "entry article required");
    const metadata = article.match(
      /<dl\b[^>]*data-entry-taxonomies[^>]*>([\s\S]*?)<\/dl>/u,
    );
    if (metadata) {
      for (const link of metadata[1].matchAll(
        /<a\b([^>]*)>([\s\S]*?)<\/a>/gu,
      )) {
        assert.equal(attrs(link[1]).rel, "tag", "term relationship link");
        assert.ok(
          decode(link[2].replace(/<[^>]*>/gu, "")).trim(),
          "visible term label",
        );
        termLinks.push(attrs(link[1]).href);
      }
    }
    termLinks.sort();
    assert.deepEqual(
      termLinks,
      entryTerms[route.key]
        .map(
          (key) =>
            Object.values(routes).find(
              (value) => value.key === key && value.locale === route.locale,
            ).href,
        )
        .sort(),
      `entry taxonomy links differ: ${route.href}`,
    );
    assert.equal(
      Boolean(metadata),
      entryTerms[route.key].length > 0,
      "taxonomy metadata only for assigned entries",
    );
  }
  const items = [];
  if (Object.hasOwn(archiveItems, route.key)) {
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/u)?.[1];
    for (const item of main.matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li>/gu)) {
      const classes = attrs(item[1]).class?.split(/\s/u) ?? [];
      if (!classes.some((name) => name === "page" || name === "post")) continue;
      const anchor = item[2].match(/<a\b([^>]*)>/u);
      assert.ok(anchor, "archive item link required");
      items.push(attrs(anchor[1]).href);
    }
    items.sort();
    assert.deepEqual(
      items,
      archiveItems[route.key]
        .map(
          (key) =>
            Object.values(routes).find(
              (value) => value.key === key && value.locale === route.locale,
            ).href,
        )
        .sort(),
      `archive membership differs: ${route.href}`,
    );
    assert.equal(
      dates.length,
      archiveItems[route.key].filter((key) =>
        ["announcement", "update"].includes(key),
      ).length,
      "published item date count",
    );
  } else if (["announcement", "update"].includes(route.key)) {
    assert.equal(dates.length, 1, "published ISO date retained");
  }
  if (route.key === "sitemap") {
    assert.ok(/<h1\b[^>]*>Sitemap<\/h1>/u.test(html), "sitemap heading");
    const xmlLabel = route.locale === "de" ? "XML-Sitemap" : "XML sitemap";
    assert.ok(anchors.some((a) => a.href === "/sitemap.xml" && a.text === xmlLabel), "XML sitemap link");
    const listed = anchors.filter((a) => a.class?.split(" ").includes("text-break"));
    const expected = Object.values(routes).filter((r) => r.locale === route.locale && r.key !== "error");
    assert.deepEqual(listed.map((a) => a.href).sort(), expected.map((r) => r.href).sort(), "sitemap membership");
    for (const date of dates) assert.equal(new Date(date).toISOString(), date, "sitemap ISO lastmod");
  } else {
    for (const date of dates) assert.equal(date, "2026-10-01T10:00:00.000Z", "display language must preserve ISO time");
  }
  return {
    href: route.href,
    locale: route.locale,
    canonical: canonical[0]?.href ?? null,
    alternates,
    links: anchors
      .filter((a) => a.href)
      .map((a) => a.href)
      .sort(),
    dates,
    items,
    termLinks,
    taxonomyNavigation,
    inset,
  };
}
export async function collectStarterOutput(directory, profile, inset = "py-2") {
  const root = join(directory, "dist");
  const files = await treeFiles(root);
  const routes = starterRoutes(profile);
  assert.deepEqual(
    files.filter((name) => name.endsWith(".html")),
    Object.keys(routes).sort(),
    "complete canonical route inventory",
  );
  const runtimeModules = await layoutModulePaths(root, files);
  const observations = {};
  for (const [name, route] of Object.entries(routes))
    observations[name] = inspectStarterHtml(
      await readFile(join(root, name), "utf8"),
      route,
      routes,
      inset,
      runtimeModules,
    );
  return {
    files: await fileHashes(root, files),
    html: Object.fromEntries(
      await Promise.all(
        Object.keys(routes).map(async (name) => [
          name,
          digest(await readFile(join(root, name))),
        ]),
      ),
    ),
    observations,
  };
}
