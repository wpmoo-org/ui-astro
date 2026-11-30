// A content edit in `astro dev` reloads the browser once and then stays put.
// The dev content gate used to throw while the native loader was still
// reloading the saved file; that error put Astro's dev server into its error
// state, in which every watched file change sends {"type":"full-reload"}.
// Astro's background dev server (started for agents) appends every request
// to .astro/dev.log, so each page load reloaded the browser again. Here the
// server runs in the foreground and the test appends to a watched file after
// every request, as that log does.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { appendFile, mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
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
const about = (word) => `---\ntitle: "About"\nslug: "about"\nstatus: publish\n---\nSome ${word} text.\n`;
const freePort = () =>
  new Promise((resolve) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

before(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), "moo-dev-reload-")));
  await linkSdk(root);
  await write("package.json", JSON.stringify({ private: true, type: "module" }));
  await write(
    "astro.config.mjs",
    `import { defineConfig } from "astro/config";
import moo from "@wpmoo/astro";
import { page } from "@wpmoo/astro/plugins/page";
export default defineConfig({ site: "https://example.test", trailingSlash: "always", integrations: [moo({ plugins: [page()] })] });`,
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
  await write("src/content/page/about.md", about("first"));
});
after(async () => {
  server?.kill();
  if (root) await rm(root, { recursive: true, force: true });
});

test("a content edit sends one reload, not one per later request", async () => {
  const port = await freePort();
  // --ignore-lock keeps the server in the foreground, also under an agent.
  server = spawn(join(sdk, "node_modules/.bin/astro"), ["dev", "--ignore-lock", "--host", "127.0.0.1", "--port", String(port)], { cwd: root });
  server.stdout.on("data", (chunk) => (output += chunk));
  server.stderr.on("data", (chunk) => (output += chunk));
  const origin = `http://127.0.0.1:${port}`;
  const load = async () => {
    const response = await fetch(`${origin}/about/`, { headers: { accept: "text/html" } });
    const body = await response.text();
    await appendFile(join(root, "requests.log"), `${response.status} /about/\n`);
    return { status: response.status, body };
  };
  let ready = false;
  for (let attempt = 0; attempt < 200 && !ready; attempt += 1) {
    try {
      ready = (await load()).status === 200;
    } catch {
      await pause(100);
    }
  }
  assert.ok(ready, output);

  // The dev sitemap loads native content and the SDK context through Vite.
  const sitemap = await fetch(`${origin}/sitemap/`);
  const sitemapHtml = await sitemap.text();
  assert.equal(sitemap.status, 200, sitemapHtml.slice(0, 2000));
  assert.match(sitemapHtml, /href="\/about\/"/u);
  assert.match(sitemapHtml, /About/u);

  const messages = [];
  const socket = new WebSocket(`ws://127.0.0.1:${port}/`, "vite-hmr");
  socket.onmessage = (event) => messages.push(JSON.parse(String(event.data)));
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  const reloads = () => messages.filter((message) => message.type === "full-reload").length;
  try {
    await write("src/content/page/about.md", about("second"));
    // Requests during and right after the save: none fails on a pending reload.
    let current = false;
    for (let attempt = 0; attempt < 40 && !current; attempt += 1) {
      const { status, body } = await load();
      assert.equal(status, 200, body.slice(0, 2000));
      current = body.includes("Some second text.");
      if (!current) await pause(100);
    }
    assert.ok(current, output);
    await pause(1500);
    const afterEdit = reloads();
    assert.ok(afterEdit >= 1, "the edit reloads the page");
    for (let index = 0; index < 10; index += 1) {
      assert.equal((await load()).status, 200);
      await pause(150);
    }
    await pause(500);
    assert.equal(reloads() - afterEdit, 0, "no reload after the edit has settled");
    assert.deepEqual(messages.filter((message) => message.type === "error"), []);
  } finally {
    socket.close();
  }
});
