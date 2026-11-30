// parts.pageHeader.cover places a Single entry's cover after its page header
// (the default) or before it, on the built-in post route; the shared Single
// view reads the same resolved parts on the page route.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { buildFixture, fixtureSite, linkSdk } from "./helpers/sitemap-fixture.mjs";

let root;
const write = async (name, text) => {
  const path = join(root, name);
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, text);
};
const cover = 'cover:\n  src: "/cover.png"\n  alt: "Cover image"\n  width: 1200\n  height: 675\n';
before(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), "moo-single-cover-")));
  await linkSdk(root);
  await write("package.json", JSON.stringify({ private: true, type: "module" }));
  await write(
    "astro.config.mjs",
    `import { defineConfig } from "astro/config";
import moo from "@wpmoo/astro";
import { page } from "@wpmoo/astro/plugins/page";
import { post } from "@wpmoo/astro/plugins/post";
export default defineConfig({ site: "${fixtureSite}", trailingSlash: "always", cacheDir: "./.astro-cache",
  integrations: [moo({ site: { brand: "Cover Fixture", seo: { htmlSitemap: false } }, plugins: [page(), post()] })] });`,
  );
  await write(
    "src/content.config.ts",
    `import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { sourceEntryId } from "@wpmoo/astro/content";
import { pageSchema } from "@wpmoo/astro/plugins/page/content";
import { postSchema } from "@wpmoo/astro/plugins/post/content";
const loader = (name) => glob({ base: new URL(\`./content/\${name}/\`, import.meta.url), pattern: "**/*.md", generateId: sourceEntryId });
export const collections = {
  page: defineCollection({ loader: loader("page"), schema: pageSchema }),
  post: defineCollection({ loader: loader("post"), schema: postSchema }),
};`,
  );
  await write("public/cover.png", "");
  await write("src/content/page/index.md", '---\ntitle: "Home"\nslug: "index"\nstatus: publish\n---\nHome.');
  const post = (slug, extra = "") =>
    write(
      `src/content/post/${slug}.md`,
      `---\ntitle: "${slug} title"\nslug: "${slug}"\nstatus: publish\npublished_at: "2026-11-01T10:00:00Z"\n${cover}${extra}---\nBody.`,
    );
  await post("after");
  await post("before", "options:\n  parts:\n    pageHeader:\n      cover: before\n");
});
after(async () => {
  if (root) await rm(root, { recursive: true, force: true });
});

// Positions of the cover image and the page header title inside <article>.
const order = (html) => {
  const article = html.slice(html.indexOf("<article"));
  const image = article.search(/<img\b[^>]*alt="Cover image"/u);
  const header = article.search(/<h1\b/u);
  assert.ok(image >= 0 && header >= 0, "the article renders a cover and a page header");
  return image < header ? "before" : "after";
};

test("Single puts the cover after the page header by default and before it on request", async () => {
  const result = buildFixture(root);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const postPath = (slug) => readFile(join(root, "dist/posts", slug, "index.html"), "utf8");
  assert.equal(order(await postPath("after")), "after");
  assert.equal(order(await postPath("before")), "before");
});
