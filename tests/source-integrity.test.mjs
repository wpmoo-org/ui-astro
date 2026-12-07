import assert from "node:assert/strict";
import test, { after } from "node:test";

import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "astro/zod";

import {
  runDevContentGate,
  validateJsonDirectorySource,
  validateJsonFileSource,
  validateMarkdownSource,
  validateSelectedCollections,
} from "../packages/astro/src/content/integrity.js";
import { pageSchema } from "../packages/astro/src/plugins/page/content.js";

const directory = await mkdtemp(join(tmpdir(), "moo-astro-native-md-"));
const root = pathToFileURL(`${directory}/`);
const base = new URL("./src/content/page/", root);
await mkdir(new URL("./guide/", base), { recursive: true });
for (const id of ["contact.md", "draft.md", "guide/setup.md"]) {
  await writeFile(
    new URL(id, base),
    `---\ntitle: ${id}\nstatus: publish\n---\nBody.\n`,
  );
}
after(() => rm(directory, { recursive: true, force: true }));

function entry(id) {
  return {
    id,
    collection: "page",
    data: { title: id, status: "publish" },
    filePath: `src/content/page/${id}`,
    body: "Body.",
  };
}

const loaded = [
  entry("contact.md"),
  entry("draft.md"),
  entry("guide/setup.md"),
];

test("the declared native Markdown source matches every exact loaded file and path", async () => {
  await assert.doesNotReject(() =>
    validateMarkdownSource({
      collection: "page",
      root,
      base,
      formats: ["md"],
      entries: loaded,
      schema: pageSchema,
    }),
  );
  await assert.doesNotReject(() =>
    validateMarkdownSource({
      collection: "page",
      root,
      base: new URL("./missing/", root),
      formats: ["md"],
      entries: [],
      schema: pageSchema,
    }),
  );
});

test("skipped and unexpected entries fail the complete source-set gate", async () => {
  await assert.rejects(
    () =>
      validateMarkdownSource({
        collection: "page",
        root,
        base,
        formats: ["md"],
        entries: loaded.slice(1),
        schema: pageSchema,
      }),
    /page.*contact\.md.*missing/i,
  );
  await assert.rejects(
    () =>
      validateMarkdownSource({
        collection: "page",
        root,
        base,
        formats: ["md"],
        entries: [...loaded, entry("phantom.md")],
        schema: pageSchema,
      }),
    /page.*phantom\.md.*undeclared|page.*phantom\.md.*unexpected/i,
  );
});

test("the same ID from another source path cannot impersonate the declared file", async () => {
  await assert.rejects(
    () =>
      validateMarkdownSource({
        collection: "page",
        root,
        base,
        formats: ["md"],
        schema: pageSchema,
        entries: loaded.map((item) =>
          item.id === "contact.md"
            ? { ...item, filePath: "src/content/other/contact.md" }
            : item,
        ),
      }),
    /page.*contact\.md.*filePath|page.*contact\.md.*source/i,
  );
  await assert.rejects(
    () =>
      validateMarkdownSource({
        collection: "page",
        root,
        base,
        formats: ["md"],
        schema: pageSchema,
        entries: loaded.map((item) =>
          item.id === "contact.md" ? { ...item, filePath: undefined } : item,
        ),
      }),
    /page.*contact\.md.*filePath|page.*contact\.md.*source/i,
  );
});

test("the Markdown gate blocks an invalid edit even when the native loader retains its last valid record", async () => {
  const file = new URL("contact.md", base);
  const input = {
    collection: "page",
    root,
    base,
    formats: ["md"],
    entries: loaded,
    schema: pageSchema,
  };
  try {
    await writeFile(
      file,
      "---\ntitle: []\nstatus: draft\n---\nInvalid draft.\n",
    );
    await assert.rejects(
      () => validateMarkdownSource(input),
      /page contact\.md.*current Markdown.*title/i,
    );
    await writeFile(
      file,
      "---\ntitle: contact.md\nstatus: draft\n---\nBody.\n",
    );
    await assert.rejects(
      () => validateMarkdownSource(input),
      /page contact\.md.*data.*current source/i,
    );
    await writeFile(
      file,
      "---\ntitle: contact.md\nstatus: publish\n---\nEdited body.\n",
    );
    await assert.rejects(
      () => validateMarkdownSource(input),
      /page contact\.md.*body.*current source/i,
    );
    const current = loaded.map((item) =>
      item.id === "contact.md" ? { ...item, body: "Edited body." } : item,
    );
    await assert.doesNotReject(() =>
      validateMarkdownSource({ ...input, entries: current }),
    );
    await writeFile(file, "---\ntitle: [\nstatus: draft\n---\nInvalid YAML.\n");
    await assert.rejects(
      () => validateMarkdownSource(input),
      /page contact\.md.*malformed Markdown/i,
    );
  } finally {
    await writeFile(
      file,
      "---\ntitle: contact.md\nstatus: publish\n---\nBody.\n",
    );
  }
});

test("an empty Markdown body needs no stored body, while a dropped body still fails", async () => {
  const file = new URL("contact.md", base);
  const input = { collection: "page", root, base, formats: ["md"], schema: pageSchema };
  // Astro's data store leaves out `body` for an entry without content.
  const withoutBody = loaded.map((item) => {
    if (item.id !== "contact.md") return item;
    const { body: _body, ...rest } = item;
    return rest;
  });
  try {
    await writeFile(file, "---\ntitle: contact.md\nstatus: publish\n---\n\n");
    await assert.doesNotReject(() =>
      validateMarkdownSource({ ...input, entries: withoutBody }),
    );
    await writeFile(file, "---\ntitle: contact.md\nstatus: publish\n---\nBody.\n");
    await assert.rejects(
      () => validateMarkdownSource({ ...input, entries: withoutBody }),
      /page contact\.md.*body.*retainBody/i,
    );
  } finally {
    await writeFile(
      file,
      "---\ntitle: contact.md\nstatus: publish\n---\nBody.\n",
    );
  }
});

test("a selected missing collection fails while an empty declared collection remains valid", () => {
  assert.throws(
    () => validateSelectedCollections({ page: undefined }, ["page"]),
    /page.*collection|collection.*page/i,
  );
  assert.throws(
    () => validateSelectedCollections({}, ["page"]),
    /page.*collection|collection.*page/i,
  );
  assert.doesNotThrow(() =>
    validateSelectedCollections(
      { page: { loader: { name: "glob-loader" }, schema: { safeParse() {} } } },
      ["page"],
    ),
  );
  assert.doesNotThrow(() => validateSelectedCollections({}, []));
});

test("Markdown source containment also accepts a symlinked host root spelling", async () => {
  const directory = await mkdtemp(join(tmpdir(), "moo-astro-md-root-"));
  try {
    await mkdir(join(directory, "content"));
    await writeFile(
      join(directory, "content/contact.md"),
      "---\ntitle: Contact\nstatus: publish\n---\n",
    );
    await assert.doesNotReject(() =>
      validateMarkdownSource({
        collection: "page",
        root: pathToFileURL(`${directory}/`),
        base: pathToFileURL(`${directory}/content/`),
        formats: ["md"],
        schema: pageSchema,
        entries: [
          {
            collection: "page",
            id: "contact.md",
            filePath: "content/contact.md",
            body: "",
            data: { title: "Contact", status: "publish" },
          },
        ],
      }),
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

const jsonSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  status: z.enum(["publish", "draft"]),
});

test("taxonomy array mode rejects ID-keyed maps even when native loaded data matches", async () => {
  const directory = await mkdtemp(join(tmpdir(), "moo-astro-taxonomy-array-"));
  const file = pathToFileURL(join(directory, "terms.json"));
  const raw = { root: { id: "root", title: "Root", status: "publish" } };
  const input = {
    collection: "category",
    root: pathToFileURL(`${directory}/`),
    file,
    schema: jsonSchema,
    arrayOnly: true,
    entries: [
      {
        collection: "category",
        id: "root",
        filePath: "terms.json",
        data: raw.root,
      },
    ],
  };
  try {
    await writeFile(file, JSON.stringify(raw));
    await assert.rejects(
      () => validateJsonFileSource(input),
      /category.*JSON source.*array/,
    );
    await writeFile(file, JSON.stringify([raw.root]));
    await assert.doesNotReject(() => validateJsonFileSource(input));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("JSON-directory source binds exact IDs, file paths, and current normalized data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "moo-astro-json-dir-"));
  const basePath = join(directory, "src/content/team");
  const filePath = join(basePath, "alice.json");
  try {
    await mkdir(basePath, { recursive: true });
    await writeFile(
      filePath,
      JSON.stringify({ id: "alice", title: "Alice", status: "publish" }),
    );
    const input = {
      collection: "team",
      root: pathToFileURL(`${directory}/`),
      base: pathToFileURL(`${basePath}/`),
      schema: jsonSchema,
      entries: [
        {
          collection: "team",
          id: "alice",
          filePath: "src/content/team/alice.json",
          data: { id: "alice", title: "Alice", status: "publish" },
        },
      ],
    };
    await assert.doesNotReject(() => validateJsonDirectorySource(input));
    await writeFile(
      filePath,
      JSON.stringify({ id: "alice", title: "Changed", status: "publish" }),
    );
    await assert.rejects(
      () => validateJsonDirectorySource(input),
      /team alice.*data.*current source/i,
    );
    await writeFile(
      filePath,
      JSON.stringify({ id: "alice", title: "Alice", status: "publish" }),
    );
    await assert.rejects(
      () =>
        validateJsonDirectorySource({
          ...input,
          entries: [{ ...input.entries[0], filePath: "src/other/alice.json" }],
        }),
      /team alice.*filePath/i,
    );
    await writeFile(
      join(basePath, "bob.json"),
      JSON.stringify({ id: "bob", title: "Bob", status: "draft" }),
    );
    await assert.rejects(
      () => validateJsonDirectorySource(input),
      /team source bob.*missing/i,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("JSON-directory candidates must remain flat and filename-identified", async () => {
  const directory = await mkdtemp(join(tmpdir(), "moo-astro-json-shape-"));
  const basePath = join(directory, "records");
  const input = {
    collection: "team",
    root: pathToFileURL(`${directory}/`),
    base: pathToFileURL(`${basePath}/`),
    schema: jsonSchema,
    entries: [],
  };
  try {
    await mkdir(basePath);
    await assert.doesNotReject(() => validateJsonDirectorySource(input));
    await writeFile(
      join(basePath, "alice.json"),
      JSON.stringify({ id: "wrong", title: "Alice", status: "publish" }),
    );
    await assert.rejects(
      () => validateJsonDirectorySource(input),
      /filename.*id/i,
    );
    await rm(join(basePath, "alice.json"));
    await mkdir(join(basePath, "nested"));
    await assert.rejects(
      () => validateJsonDirectorySource(input),
      /nested.*directory/i,
    );
    await rm(join(basePath, "nested"), { recursive: true });
    await writeFile(join(basePath, ".hidden.json"), "{}");
    await assert.rejects(
      () => validateJsonDirectorySource(input),
      /hidden.*candidate/i,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("JSON file source detects stale records and malformed or missing source bytes", async () => {
  const directory = await mkdtemp(join(tmpdir(), "moo-astro-json-file-"));
  const filePath = join(directory, "people.json");
  const entry = {
    collection: "team",
    id: "alice",
    filePath: "people.json",
    data: { id: "alice", title: "Alice", status: "publish" },
  };
  const input = {
    collection: "team",
    root: pathToFileURL(`${directory}/`),
    file: pathToFileURL(filePath),
    schema: jsonSchema,
    entries: [entry],
  };
  try {
    await writeFile(
      filePath,
      JSON.stringify([{ id: "alice", title: "Alice", status: "publish" }]),
    );
    await assert.doesNotReject(() => validateJsonFileSource(input));
    await writeFile(
      filePath,
      JSON.stringify([{ id: "alice", title: "Updated", status: "publish" }]),
    );
    await assert.rejects(
      () => validateJsonFileSource(input),
      /team alice.*data.*current source/i,
    );
    await writeFile(filePath, "{");
    await assert.rejects(
      () => validateJsonFileSource(input),
      /team.*malformed JSON/i,
    );
    await rm(filePath);
    await assert.rejects(
      () => validateJsonFileSource(input),
      /team.*missing JSON source/i,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("JSON array identity preserves existing non-directory IDs without rewriting", async () => {
  const directory = await mkdtemp(join(tmpdir(), "moo-astro-json-legacy-id-"));
  const file = pathToFileURL(join(directory, "people.json"));
  const records = [
    { id: "cng_1", title: "Member", status: "publish" },
    { id: "Member.2", title: "Another member", status: "draft" },
  ];
  const entries = records.map((data) => ({
    collection: "team",
    id: data.id,
    filePath: "people.json",
    data: { ...data },
  }));
  const input = {
    collection: "team",
    root: pathToFileURL(`${directory}/`),
    file,
    schema: jsonSchema,
    entries,
  };
  try {
    await writeFile(file, JSON.stringify(records));
    await assert.doesNotReject(() => validateJsonFileSource(input));
    assert.deepEqual(
      entries.map((item) => item.id),
      ["cng_1", "Member.2"],
    );
    await writeFile(
      file,
      JSON.stringify([records[0], { ...records[1], id: "cng_1" }]),
    );
    await assert.rejects(
      () => validateJsonFileSource(input),
      /team.*duplicate ID cng_1/,
    );
    await writeFile(file, JSON.stringify([{ ...records[0], id: "" }]));
    await assert.rejects(
      () => validateJsonFileSource(input),
      /team.*explicit.*id/i,
    );
    await writeFile(file, JSON.stringify([{ ...records[0], id: 123 }]));
    await assert.rejects(
      () => validateJsonFileSource(input),
      /team.*explicit.*id/i,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("development request validation completes before rendering and blocks stale content", async () => {
  const order = [];
  const result = await runDevContentGate(
    async () => {
      order.push("validate");
    },
    async () => {
      order.push("render");
      return "ok";
    },
  );
  assert.equal(result, "ok");
  assert.deepEqual(order, ["validate", "render"]);
  let rendered = false;
  await assert.rejects(
    () =>
      runDevContentGate(
        async () => {
          throw new Error("stale source");
        },
        async () => {
          rendered = true;
        },
      ),
    /stale source/,
  );
  assert.equal(rendered, false);
});

test("a loaded entry that disagrees with its file names the file and the missed event; invalid content does not", async () => {
  const input = {
    collection: "page",
    root,
    base,
    formats: ["md"],
    schema: pageSchema,
  };
  const file = (id) => join(directory, "src/content/page", id);
  const stale = async (entries, event, path) => {
    const error = await validateMarkdownSource({ ...input, entries }).then(
      () => assert.fail("the gate accepted a stale entry"),
      (caught) => caught,
    );
    assert.deepEqual(error.staleSource, { event, path }, error.message);
  };
  // The store still holds the body and the frontmatter from before an edit.
  await stale(
    loaded.map((item) =>
      item.id === "contact.md" ? { ...item, body: "Old body." } : item,
    ),
    "change",
    file("contact.md"),
  );
  await stale(
    loaded.map((item) =>
      item.id === "contact.md"
        ? { ...item, data: { ...item.data, title: "Old title" } }
        : item,
    ),
    "change",
    file("contact.md"),
  );
  // A new file the store has not seen, and a deleted one it still holds.
  await stale(loaded.slice(1), "add", file("contact.md"));
  await stale([...loaded, entry("phantom.md")], "unlink", file("phantom.md"));
  const contact = new URL("contact.md", base);
  try {
    await writeFile(contact, "---\ntitle: contact.md\nstatus: nope\n---\nBody.\n");
    const error = await validateMarkdownSource({
      ...input,
      entries: loaded,
    }).then(
      () => assert.fail("the gate accepted an invalid source"),
      (caught) => caught,
    );
    assert.match(error.message, /fails schema/);
    assert.equal(error.staleSource, undefined);
  } finally {
    await writeFile(contact, "---\ntitle: contact.md\nstatus: publish\n---\nBody.\n");
  }
});

function staleError(
  message = "page about.md body differs from its current source",
  path = "/site/src/content/page/about.md",
) {
  const error = new TypeError(message);
  error.staleSource = { event: "change", path };
  return error;
}

test("an edit the watcher never reports is replayed once for its file, then renders", async () => {
  let current = false;
  const events = [];
  const result = await runDevContentGate(
    async () => {
      if (!current) throw staleError();
    },
    async () => "rendered",
    {
      settleMs: 30,
      stepMs: 5,
      replay: (event, path) => {
        events.push(`${event} ${path}`);
        current = true;
      },
    },
  );
  assert.equal(result, "rendered");
  assert.deepEqual(events, ["change /site/src/content/page/about.md"]);

  // A request failed on this mismatch before (no event helped then), so its
  // message is settled. The next edit is missed the same way and gives the
  // same message: the gate replays the event instead of failing every later
  // request until a restart.
  current = false;
  // Past the window in which a repeat of the same event is skipped.
  await new Promise((resolve) => setTimeout(resolve, 40));
  await assert.rejects(
    () =>
      runDevContentGate(
        async () => {
          throw staleError();
        },
        async () => assert.fail("rendered a stale entry"),
        { settleMs: 30, stepMs: 5, replay: () => events.push("no-op") },
      ),
    /body differs/,
  );
  await new Promise((resolve) => setTimeout(resolve, 40));
  await runDevContentGate(
    async () => {
      if (!current) throw staleError();
    },
    async () => "rendered",
    {
      settleMs: 30,
      stepMs: 5,
      replay: () => {
        events.push("replay");
        current = true;
      },
    },
  );
  assert.deepEqual(events.slice(1), ["no-op", "replay"]);
});

test("each stale file gets its own event, and requests that fail together send one", async (t) => {
  // The replay window is measured in time, so the clock moves only when the
  // test moves it: a slow machine cannot let the window lapse mid-test.
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.now() });
  const current = new Set();
  const events = [];
  const validate = async () => {
    for (const id of ["index.md", "news.md"])
      if (!current.has(id))
        throw staleError(`page ${id} body differs from its current source`, `/site/${id}`);
  };
  const options = {
    settleMs: 20,
    stepMs: 5,
    replay: (event, path) => {
      events.push(path);
      setTimeout(() => current.add(path.slice("/site/".length)), 10);
    },
  };
  let settled = false;
  const results = Promise.all(
    [1, 2, 3].map(() => runDevContentGate(validate, async () => "ok", options)),
  ).finally(() => {
    settled = true;
  });
  // Let every pending callback run, then move the clock one step.
  const idle = () => new Promise((resolve) => setImmediate(resolve));
  for (let step = 0; !settled && step < 100; step += 1) {
    await idle();
    t.mock.timers.tick(5);
  }
  assert.deepEqual(await results, ["ok", "ok", "ok"]);
  assert.deepEqual(events, ["/site/index.md", "/site/news.md"]);
});

test("the dev gate replays only stale entries, once per file, and still fails what stays wrong", async () => {
  let events = 0;
  const replay = () => {
    events += 1;
  };
  await assert.rejects(
    () =>
      runDevContentGate(
        async () => {
          throw new TypeError("page about.md current Markdown source fails schema at status: bad");
        },
        async () => assert.fail("rendered invalid content"),
        { settleMs: 20, stepMs: 5, replay },
      ),
    /fails schema/,
  );
  assert.equal(events, 0, "invalid content is not a missed event");
  await assert.rejects(
    () =>
      runDevContentGate(
        async () => {
          throw staleError(
            "page draft.md body differs from its current source; native glob must retainBody",
            "/site/draft.md",
          );
        },
        async () => assert.fail("rendered a stale entry"),
        { settleMs: 20, stepMs: 5, replay },
      ),
    /body differs/,
  );
  assert.equal(events, 1, "one event per file, then the mismatch fails");
});

test("a request that waited for the store renders again; one that did not renders once", async () => {
  const calls = [];
  const options = {
    settleMs: 30,
    stepMs: 5,
    replay: () => {},
    rerender: async () => {
      calls.push("rerender");
      return "rerendered";
    },
  };
  const next = async () => {
    calls.push("next");
    return "rendered";
  };
  assert.equal(await runDevContentGate(async () => {}, next, options), "rendered");
  let attempts = 0;
  assert.equal(
    await runDevContentGate(
      async () => {
        attempts += 1;
        if (attempts < 3) throw staleError("page late.md body differs from its current source", "/site/late.md");
      },
      next,
      options,
    ),
    "rerendered",
  );
  assert.deepEqual(calls, ["next", "rerender"]);
});
