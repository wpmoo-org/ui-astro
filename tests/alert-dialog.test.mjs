// AlertDialog wraps Dialog; its named slots reach Dialog's regions.
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { createRenderer } from "./helpers/render-astro.mjs";

let renderer;
before(async () => { renderer = await createRenderer(undefined, { stubIntegration: true }); });
after(async () => { await renderer?.close(); });

// The development render marks each element with its source; drop that.
const render = async (slots) =>
  (await renderer.render("components/AlertDialog.astro", {
    props: { id: "confirm", title: "Delete entry?" },
    slots: { default: "<p>Body</p>", ...slots },
  })).replace(/ data-astro-source-(?:file|loc)="[^"]*"/gu, "");
const region = (html, name) =>
  new RegExp(`<div class="${name}[^"]*">([\\s\\S]*?)</div>`, "u").exec(html)?.[1];

test("AlertDialog renders its footer slot in .modal-footer", async () => {
  const html = await render({ footer: '<button type="button" class="btn btn-primary">Delete</button>' });
  assert.match(region(html, "modal-footer") ?? "", /<button type="button" class="btn btn-primary">Delete<\/button>/u);
  assert.match(region(html, "modal-body") ?? "", /<p>Body<\/p>/u);
});

test("AlertDialog renders its header slot in place of the title", async () => {
  const html = await render({ header: '<h2 class="modal-title">Custom</h2>' });
  assert.match(html, /<div class="modal-header modal-header--alert"><h2 class="modal-title">Custom<\/h2>/u);
  assert.doesNotMatch(html, /<h1[^>]*>Delete entry\?<\/h1>/u);
  // The replaced title still names the dialog, without a dangling reference.
  assert.match(html, /aria-label="Delete entry\?"/u);
  assert.doesNotMatch(html, /aria-labelledby=/u);
});

test("AlertDialog keeps the title reference when its header carries the title id", async () => {
  const html = await render({ header: '<h2 class="modal-title" id="confirm-title">Custom</h2>' });
  assert.match(html, /aria-labelledby="confirm-title"/u);
  assert.doesNotMatch(html, /aria-label=/u);
});

test("AlertDialog ignores a title id inside another attribute name", async () => {
  const html = await render({ header: '<h2 class="modal-title" data-id="confirm-title">Custom</h2>' });
  assert.match(html, /aria-label="Delete entry\?"/u);
  assert.doesNotMatch(html, /aria-labelledby=/u);
});

test("AlertDialog reads a single-quoted title id", async () => {
  const html = await render({ header: "<h2 class='modal-title' id='confirm-title'>Custom</h2>" });
  assert.match(html, /aria-labelledby="confirm-title"/u);
  assert.doesNotMatch(html, /aria-label=/u);
});

test("AlertDialog without footer renders no .modal-footer", async () => {
  const html = await render({});
  assert.doesNotMatch(html, /modal-footer/u);
  assert.match(html, /<h1 class="modal-title" id="confirm-title">Delete entry\?<\/h1>/u);
});
