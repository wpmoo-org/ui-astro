// An edit the file watcher never reports still reaches the page in
// `astro dev`. The native glob loader reloads a file only on a watcher event,
// and a watcher can miss one (an edit made on the host of a bind-mounted
// devcontainer, 2026-12-07 on ibeb-berlin.de). The store then kept the old
// entry, and the dev content gate answered every request with 500 ("body
// differs from its current source") until a restart. Here Vite's watcher
// ignores the content folder, so no edit is reported; the gate replays the
// missed event for the edited file and the page shows each edit.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { linkSdk, sdk } from "./helpers/sitemap-fixture.mjs";

let root;
let server;
let output = "";
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const write = async (name, text) => {
  const path = join(root, name);
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, text);
};
const about = (title, word) =>
  `---\ntitle: "${title}"\nslug: "about"\nstatus: publish\n---\nSome ${word} text.\n`;
const freePort = () =>
  new Promise((resolve) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

before(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), "moo-dev-refresh-")));
  await linkSdk(root);
  await write("package.json", JSON.stringify({ private: true, type: "module" }));
  await write(
    "astro.config.mjs",
    `import { defineConfig } from "astro/config";
import moo from "@wpmoo/astro";
import { page } from "@wpmoo/astro/plugins/page";
export default defineConfig({
  site: "https://example.test",
  trailingSlash: "always",
  integrations: [moo({ plugins: [page()] })],
  vite: { server: { watch: { ignored: ["**/src/content/page/**"] } } },
});`,
  );
  await write(
    "src/content.config.ts",
    `import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { sourceEntryId } from "@wpmoo/astro/content";
import { pageSchema } from "@wpmoo/astro/plugins/page/content";
export const collections = { page: defineCollection({ loader: glob({ base: new URL("./content/page/", import.meta.url), pattern: "**/*.md", generateId: sourceEntryId }), schema: pageSchema }) };`,
  );
  await write("src/content/page/index.md", '---\ntitle: "Home"\nslug: "index"\nstatus: publish\n---\nHome.\n');
  await write("src/content/page/about.md", about("About", "first"));
});
after(async () => {
  server?.kill();
  if (root) await rm(root, { recursive: true, force: true });
});

test("edits the watcher misses render after startup instead of failing every request", async () => {
  const port = await freePort();
  // --ignore-lock keeps the server in the foreground, also under an agent.
  server = spawn(join(sdk, "node_modules/.bin/astro"), ["dev", "--ignore-lock", "--host", "127.0.0.1", "--port", String(port)], { cwd: root });
  server.stdout.on("data", (chunk) => (output += chunk));
  server.stderr.on("data", (chunk) => (output += chunk));
  const origin = `http://127.0.0.1:${port}`;
  const load = async () => {
    const response = await fetch(`${origin}/about/`, { headers: { accept: "text/html" } });
    return { status: response.status, body: await response.text() };
  };
  let first;
  for (let attempt = 0; attempt < 200 && first?.status !== 200; attempt += 1) {
    try {
      first = await load();
    } catch {
      await pause(100);
    }
  }
  assert.equal(first?.status, 200, output);
  assert.match(first.body, /Some first text\./u);

  // Body edit, then frontmatter and body, then the same mismatch message a
  // second time: every request renders, and the page shows the edit.
  for (const [title, word] of [
    ["About", "second"],
    ["About us", "third"],
    ["About us", "fourth"],
  ]) {
    await write("src/content/page/about.md", about(title, word));
    // As after an ordinary save, Astro's route data may need a moment after
    // the store has the edit; no request may fail meanwhile.
    const started = Date.now();
    let shown = [];
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const { status, body } = await load();
      shown = body.match(/<h1[^>]*>[^<]*<\/h1>|<p>Some [^<]*<\/p>/gu) ?? [];
      assert.equal(status, 200, `${body.slice(0, 2000)}\n${output}`);
      if (
        body.includes(`Some ${word} text.`) &&
        new RegExp(`>\\s*${title}\\s*<`, "u").test(body)
      )
        break;
      await pause(100);
    }
    const report = `${Date.now() - started} ms; ${shown.join(" ")}\n--- server ---\n${output}`;
    assert.ok(shown.includes(`<p>Some ${word} text.</p>`), report);
    assert.ok(shown.some((html) => html.endsWith(`>${title}</h1>`)), report);
  }
  assert.doesNotMatch(output, /differs from its current source/u);
});
