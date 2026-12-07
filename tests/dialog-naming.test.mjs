// Dialog naming when a slot replaces the title heading, and Combobox's
// single-selection state.
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { createRenderer } from "./helpers/render-astro.mjs";

let renderer;
before(async () => { renderer = await createRenderer(undefined, { stubIntegration: true }); });
after(async () => { await renderer?.close(); });

// The development render marks each element with its source; drop that.
const clean = (html) => html.replace(/ data-astro-source-(?:file|loc)="[^"]*"/gu, "");
const dialog = async (slots) =>
  clean(await renderer.render("components/Dialog.astro", {
    props: { id: "confirm", title: "Delete entry?" },
    slots: { default: "<p>Body</p>", ...slots },
  }));
const opening = (html) => /<div[^>]*class="modal fade[^"]*"[^>]*>/u.exec(html)?.[0] ?? "";

test("a content slot that carries the title id keeps the title reference", async () => {
  const tag = opening(await dialog({ content: '<h2 id="confirm-title">Delete account?</h2>' }));
  assert.match(tag, /aria-labelledby="confirm-title"/u);
  assert.doesNotMatch(tag, /aria-label=/u);
});

test("a content slot without the title id names the dialog by its title", async () => {
  const tag = opening(await dialog({ content: "<h2>Delete account?</h2>" }));
  assert.match(tag, /aria-label="Delete entry\?"/u);
  assert.doesNotMatch(tag, /aria-labelledby=/u);
});

test("a data-id is not the title id", async () => {
  const tag = opening(await dialog({ header: '<h2 class="modal-title" data-id="confirm-title">Custom</h2>' }));
  assert.match(tag, /aria-label="Delete entry\?"/u);
  assert.doesNotMatch(tag, /aria-labelledby=/u);
});

test("a single-quoted title id keeps the title reference", async () => {
  const tag = opening(await dialog({ header: "<h2 class='modal-title' id='confirm-title'>Custom</h2>" }));
  assert.match(tag, /aria-labelledby="confirm-title"/u);
});

test("a title id is matched as HTML parses it", async () => {
  for (const header of [
    '<h2 class="modal-title" id="confirm&#45;title">Custom</h2>',
    '<h2 class="modal-title" id="confirm&#x2D;title">Custom</h2>',
    '<h2 class="modal-title" ID="confirm-title">Custom</h2>',
    '<h2 class="modal-title" data-note="a > b" id=confirm-title>Custom</h2>',
    '<h2 class="modal-title" data-note="<!--" id="confirm-title">Custom</h2>',
  ]) {
    const tag = opening(await dialog({ header }));
    assert.match(tag, /aria-labelledby="confirm-title"/u, header);
  }
});

test("a title id in a comment or in text is not the title id", async () => {
  for (const header of [
    '<!-- <h2 id="confirm-title"> --><h2 class="modal-title">Custom</h2>',
    '<h2 class="modal-title">Use id="confirm-title" here</h2>',
  ]) {
    const tag = opening(await dialog({ header }));
    assert.match(tag, /aria-label="Delete entry\?"/u, header);
    assert.doesNotMatch(tag, /aria-labelledby=/u, header);
  }
});

test("a sheet header is matched the same way", async () => {
  const sheet = async (header) =>
    /<div[^>]*class="offcanvas[^"]*"[^>]*>/u.exec(clean(await renderer.render("components/Sheet.astro", {
      props: { id: "menu", title: "Menu" },
      slots: { default: "<p>Body</p>", header },
    })))?.[0] ?? "";
  assert.match(await sheet('<h2 ID="menu&#45;title">Menu</h2>'), /aria-labelledby="menu-title"/u);
  assert.match(await sheet("<h2>Menu</h2>"), /aria-label="Menu"/u);
});

test("single selection marks only the option it shows and submits", async () => {
  const html = clean(await renderer.render("components/Combobox.astro", {
    props: {
      id: "fruit",
      ariaLabel: "Fruit",
      selected: "a",
      items: [
        { value: "a", label: "Apple" },
        { value: "b", label: "Banana", selected: true },
      ],
    },
  }));
  const selected = [...html.matchAll(/<button[^>]*role="option"[^>]*>/gu)]
    .map(([tag]) => [/data-value="([^"]*)"/u.exec(tag)?.[1], /aria-selected="([^"]*)"/u.exec(tag)?.[1]]);
  assert.deepEqual(selected, [["a", "true"], ["b", "false"]]);
});

test("grouped options get index-based group label ids", async () => {
  const html = clean(await renderer.render("components/Combobox.astro", {
    props: {
      id: "food",
      ariaLabel: "Food",
      items: [
        { label: "Fruit and veg", options: [{ value: "a", label: "Apple" }] },
        { label: "Fruit and veg", options: [{ value: "b", label: "Bean" }] },
      ],
    },
  }));
  assert.match(html, /aria-labelledby="food-group-1"/u);
  assert.match(html, /id="food-group-2"/u);
  assert.doesNotMatch(html, /Fruit and veg-group/u);
});
