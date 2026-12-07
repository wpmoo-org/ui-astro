import { readFile, readdir, realpath, stat } from "node:fs/promises";
import { isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { parseFrontmatter } from "astro/markdown";

import { jsonEntryId, sourceEntryId } from "./index.js";

function inside(parent, child) {
  const path = relative(parent, child);
  return (
    path === "" ||
    (path !== ".." &&
      !path.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) &&
      !isAbsolute(path))
  );
}

// A loaded entry that disagrees with its file on disk: the native store has
// not taken in a change to that file yet. `staleSource` names the file and
// the watcher event that would have reloaded it, so the dev gate can replay
// an event the watcher missed. Every other error is about the content itself.
function staleSource(message, event, path) {
  const error = new TypeError(message);
  if (typeof path === "string") error.staleSource = { event, path };
  return error;
}

function sourceFile(rootPath, filePath) {
  return typeof filePath === "string" ? join(rootPath, filePath) : undefined;
}

function localPath(value, label) {
  const url = value instanceof URL ? value : new URL(value);
  if (url.protocol !== "file:" || url.host || url.search || url.hash) {
    throw new TypeError(`${label} must be a local file URL`);
  }
  return fileURLToPath(url);
}

export function validateSelectedCollections(collections, selected) {
  if (!collections || typeof collections !== "object")
    throw new TypeError("host collections export is missing");
  for (const id of selected) {
    const collection = collections[id];
    if (!Object.hasOwn(collections, id) || !collection) {
      throw new TypeError(
        `${id} collection is not declared in the host content config`,
      );
    }
    if (
      !collection.loader ||
      typeof collection.loader.name !== "string" ||
      !collection.schema ||
      typeof collection.schema.safeParse !== "function"
    ) {
      throw new TypeError(
        `${id} collection needs a native loader and static schema`,
      );
    }
  }
}

export async function validateMarkdownSource({
  collection,
  root,
  base,
  formats,
  schema,
  entries,
}) {
  if (!Array.isArray(entries) || !Array.isArray(formats) || !formats.length) {
    throw new TypeError(
      `${collection} source needs loaded entries and declared formats`,
    );
  }
  const declaredRoot = localPath(root, `${collection} root`);
  const rootPath = await realpath(declaredRoot);
  const basePath = localPath(base, `${collection} source base`);
  if (!inside(declaredRoot, basePath))
    throw new TypeError(`${collection} source base escapes the host root`);
  const actualBase = await realpath(basePath).catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (actualBase && !inside(rootPath, actualBase)) {
    throw new TypeError(
      `${collection} source base resolves outside the host root`,
    );
  }
  if (actualBase && !(await stat(actualBase)).isDirectory()) {
    throw new TypeError(`${collection} source base must be a directory`);
  }
  const expected = new Map();
  async function visit(directory) {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      if (item.name.startsWith(".")) continue;
      const path = join(directory, item.name);
      if (item.isDirectory()) {
        await visit(path);
        continue;
      }
      if (item.isSymbolicLink())
        throw new TypeError(`${collection} source contains a symlink: ${path}`);
      if (!item.isFile()) continue;
      const extension = item.name.endsWith(".mdx")
        ? "mdx"
        : item.name.endsWith(".md")
          ? "md"
          : null;
      if (!extension || !formats.includes(extension)) continue;
      const real = await realpath(path);
      if (!inside(rootPath, real) || !inside(actualBase, real)) {
        throw new TypeError(
          `${collection} source file resolves outside its declared base: ${path}`,
        );
      }
      const id = sourceEntryId({
        entry: relative(actualBase, real).split("\\").join("/"),
      });
      expected.set(id, relative(rootPath, real).split("\\").join("/"));
    }
  }
  if (actualBase) await visit(actualBase);

  const loaded = new Map();
  for (const entry of entries) {
    if (entry?.collection !== collection || typeof entry.id !== "string") {
      throw new TypeError(
        `${collection} loaded entry has the wrong collection or ID`,
      );
    }
    if (loaded.has(entry.id))
      throw new TypeError(
        `${collection} loaded duplicate source ID ${entry.id}`,
      );
    loaded.set(entry.id, entry);
    if (!expected.has(entry.id))
      throw staleSource(
        `${collection} loaded ${entry.id} is undeclared by its source`,
        "unlink",
        sourceFile(rootPath, entry.filePath),
      );
    if (entry.filePath !== expected.get(entry.id)) {
      throw staleSource(
        `${collection} ${entry.id} filePath differs from its declared source`,
        "change",
        sourceFile(rootPath, expected.get(entry.id)),
      );
    }
    let current;
    try {
      current = parseFrontmatter(
        await readFile(join(rootPath, entry.filePath), "utf8"),
      );
    } catch {
      throw new TypeError(
        `${collection} ${entry.id} malformed Markdown source`,
      );
    }
    if (!schema || typeof schema.safeParse !== "function") {
      throw new TypeError(
        `${collection} Markdown source needs a static schema`,
      );
    }
    const parsed = schema.safeParse(current.frontmatter);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new TypeError(
        `${collection} ${entry.id} current Markdown source fails schema at ${issue.path.join(".")}: ${issue.message}`,
      );
    }
    if (!isDeepStrictEqual(entry.data, parsed.data)) {
      throw staleSource(
        `${collection} ${entry.id} data differs from its current source`,
        "change",
        sourceFile(rootPath, entry.filePath),
      );
    }
    // Astro's data store omits `body` when the Markdown file has no content,
    // so a missing body counts as empty only when the source is empty too.
    const body =
      entry.body ?? (current.content.trim() ? undefined : "");
    if (typeof body !== "string" || body !== current.content.trim()) {
      throw staleSource(
        `${collection} ${entry.id} body differs from its current source; native glob must retainBody`,
        "change",
        sourceFile(rootPath, entry.filePath),
      );
    }
  }
  for (const id of expected.keys()) {
    if (!loaded.has(id))
      throw staleSource(
        `${collection} source ${id} is missing from the native collection`,
        "add",
        sourceFile(rootPath, expected.get(id)),
      );
  }
}

function normalizedJson(schema, raw, collection, id) {
  if (!schema || typeof schema.safeParse !== "function") {
    throw new TypeError(`${collection} JSON source needs a static schema`);
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new TypeError(
      `${collection} ${id} current JSON source fails schema at ${issue.path.join(".")}: ${issue.message}`,
    );
  }
  return result.data;
}

// A JSON file source is one watched file: any stale entry reloads it.
function validateJsonEntries(collection, entries, expected, rootPath, file) {
  const stale = (message, event, filePath) =>
    file
      ? staleSource(message, "change", file)
      : staleSource(message, event, sourceFile(rootPath, filePath));
  if (!Array.isArray(entries))
    throw new TypeError(`${collection} JSON source needs loaded entries`);
  const loaded = new Set();
  for (const entry of entries) {
    if (entry?.collection !== collection || typeof entry.id !== "string") {
      throw new TypeError(
        `${collection} loaded entry has the wrong collection or ID`,
      );
    }
    if (loaded.has(entry.id))
      throw new TypeError(
        `${collection} loaded duplicate source ID ${entry.id}`,
      );
    loaded.add(entry.id);
    const source = expected.get(entry.id);
    if (!source)
      throw stale(
        `${collection} loaded ${entry.id} is undeclared by its JSON source`,
        "unlink",
        entry.filePath,
      );
    if (entry.filePath !== source.filePath) {
      throw stale(
        `${collection} ${entry.id} filePath differs from its declared JSON source`,
        "change",
        source.filePath,
      );
    }
    if (!isDeepStrictEqual(entry.data, source.data)) {
      throw stale(
        `${collection} ${entry.id} data differs from its current source`,
        "change",
        source.filePath,
      );
    }
  }
  for (const id of expected.keys()) {
    if (!loaded.has(id))
      throw stale(
        `${collection} source ${id} is missing from the native collection`,
        "add",
        expected.get(id).filePath,
      );
  }
}

async function jsonRootAndSource(root, source, collection, kind) {
  const declaredRoot = localPath(root, `${collection} root`);
  const rootPath = await realpath(declaredRoot);
  const sourcePath = localPath(source, `${collection} JSON ${kind}`);
  if (!inside(declaredRoot, sourcePath))
    throw new TypeError(`${collection} JSON ${kind} escapes the host root`);
  const actual = await realpath(sourcePath).catch((error) => {
    if (error.code === "ENOENT")
      throw new TypeError(`${collection} missing JSON source ${kind}`);
    throw error;
  });
  if (!inside(rootPath, actual))
    throw new TypeError(
      `${collection} JSON ${kind} resolves outside the host root`,
    );
  const info = await stat(actual);
  if (kind === "directory" ? !info.isDirectory() : !info.isFile()) {
    throw new TypeError(`${collection} JSON ${kind} has the wrong file type`);
  }
  return { rootPath, actual };
}

function parsedJson(text, collection, name) {
  try {
    return JSON.parse(text);
  } catch {
    throw new TypeError(`${collection} malformed JSON source: ${name}`);
  }
}

export async function validateJsonDirectorySource({
  collection,
  root,
  base,
  schema,
  entries,
}) {
  const { rootPath, actual } = await jsonRootAndSource(
    root,
    base,
    collection,
    "directory",
  );
  const expected = new Map();
  for (const item of await readdir(actual, { withFileTypes: true })) {
    if (item.isDirectory())
      throw new TypeError(
        `${collection} nested directory is not a JSON-directory source candidate`,
      );
    if (item.isSymbolicLink())
      throw new TypeError(
        `${collection} JSON-directory source contains a symlink`,
      );
    if (!item.isFile()) continue;
    if (!item.name.endsWith(".json")) {
      if (/\.json$/iu.test(item.name))
        throw new TypeError(
          `${collection} JSON candidate has the wrong extension: ${item.name}`,
        );
      continue;
    }
    if (item.name.startsWith("."))
      throw new TypeError(
        `${collection} hidden JSON candidate is not allowed: ${item.name}`,
      );
    const path = join(actual, item.name);
    const raw = parsedJson(await readFile(path, "utf8"), collection, item.name);
    const id = jsonEntryId({ entry: item.name, data: raw });
    const data = normalizedJson(schema, raw, collection, id);
    expected.set(id, {
      filePath: relative(rootPath, path).split("\\").join("/"),
      data,
    });
  }
  validateJsonEntries(collection, entries, expected, rootPath);
}

export async function validateJsonFileSource({
  collection,
  root,
  file,
  schema,
  entries,
  arrayOnly = false,
}) {
  const { rootPath, actual } = await jsonRootAndSource(
    root,
    file,
    collection,
    "file",
  );
  const raw = parsedJson(await readFile(actual, "utf8"), collection, actual);
  if (arrayOnly && !Array.isArray(raw))
    throw new TypeError(`${collection} JSON source must contain an array`);
  if (!Array.isArray(raw) && (raw === null || typeof raw !== "object")) {
    throw new TypeError(
      `${collection} JSON source must contain an array or ID-keyed object`,
    );
  }
  const values = Array.isArray(raw)
    ? raw.map((item) => [item?.id, item])
    : Object.entries(raw);
  const expected = new Map();
  for (const [id, item] of values) {
    if (typeof id !== "string" || !id) {
      throw new TypeError(
        `${collection} JSON file entry needs an explicit nonempty string id`,
      );
    }
    if (expected.has(id))
      throw new TypeError(`${collection} JSON file has duplicate ID ${id}`);
    expected.set(id, {
      filePath: relative(rootPath, actual).split("\\").join("/"),
      data: normalizedJson(schema, item, collection, id),
    });
  }
  validateJsonEntries(collection, entries, expected, rootPath, actual);
}

// The integration stores a function that sends an event to Vite's file
// watcher (`astro:server:setup`) under this key. The middleware runs in
// Vite's module runner, which has its own copy of this module, so the two
// meet on globalThis.
const devWatcherKey = Symbol.for("@wpmoo/astro/dev-watcher-event");

// The message of the last failure that outlasted the settle window. The same
// failure on a later request is current content, not a pending reload, so it
// throws without waiting again.
let settledFailure;
// Events replayed lately, by event and path, so requests that fail at the
// same time send one event, not one each.
const replayed = new Map();

function replayOnce(replay, { event, path }, windowMs) {
  const key = `${event}\0${path}`;
  const now = Date.now();
  if (now - (replayed.get(key) ?? -Infinity) < windowMs) return;
  replayed.set(key, now);
  for (const [other, at] of replayed)
    if (now - at >= windowMs) replayed.delete(other);
  replay(event, path);
}

/**
 * Validate the current content before a dev request. A save is seen by the
 * request before the native loader has reloaded the file, so a mismatch is
 * retried for up to settleMs before it fails the request. A thrown error
 * puts Astro's dev server into its error state, in which every watched file
 * change sends the browser a full reload; failing only on content that stays
 * invalid keeps an ordinary edit to one reload.
 *
 * The loader reloads a file only when the file watcher reports the change,
 * and a watcher can miss one (an edit made on the host of a bind-mounted
 * container is one case). The store then keeps the old entry, and Astro
 * keeps the route data built from it, until a restart. So when a loaded
 * entry still disagrees with its file after the settle window, the gate
 * sends the watcher the event it missed for that file, once, and validates
 * again; only an entry that still disagrees fails the request.
 *
 * Astro builds a request's route data before middleware runs, so a request
 * that had to wait for the store was routed with the old entry. It renders
 * through `rerender` (a rewrite to its own URL), which routes it again with
 * the current entry.
 */
export async function runDevContentGate(
  validate,
  next,
  {
    settleMs = 1200,
    stepMs = 50,
    replay = globalThis[devWatcherKey],
    rerender,
  } = {},
) {
  let deadline = Date.now() + settleMs;
  const sent = new Set();
  let waited = false;
  for (;;) {
    try {
      await validate();
      settledFailure = undefined;
      break;
    } catch (error) {
      const message = String(error?.message ?? error);
      waited = true;
      if (
        Date.now() < deadline &&
        (sent.size > 0 || message !== settledFailure)
      ) {
        await new Promise((resolve) => setTimeout(resolve, stepMs));
        continue;
      }
      const source = error?.staleSource;
      const key = source && `${source.event}\0${source.path}`;
      if (key && !sent.has(key) && typeof replay === "function") {
        sent.add(key);
        replayOnce(replay, source, settleMs);
        deadline = Date.now() + settleMs;
        continue;
      }
      settledFailure = message;
      throw error;
    }
  }
  return waited && typeof rerender === "function" ? rerender() : next();
}
