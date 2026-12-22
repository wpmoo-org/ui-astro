// ImageNote renders Moo UI's native details note on an image.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test, { after, before } from "node:test";
import { createRenderer } from "./helpers/render-astro.mjs";

let renderer;
before(async () => { renderer = await createRenderer(undefined, { stubIntegration: true }); });
after(async () => { await renderer?.close(); });

// The development render marks each element with its source; drop that.
const clean = (html) =>
  html.replace(/ data-astro-source-(?:file|loc)="[^"]*"/gu, "").replace(/\s+/gu, " ");
const render = async (props, slots) =>
  clean(await renderer.render("components/ImageNote.astro", { props, slots }));

test("a note is a closed native details with a named summary", async () => {
  const html = await render({ text: "Photo: <Example>", label: "Image credit", id: "credit", class: "extra" });
  assert.match(html, /<details class="image-note extra" id="credit" data-image-note(?:="[^"]*")?>/u);
  assert.doesNotMatch(html, /<details[^>]* open/u);
  assert.match(html, /<summary class="image-note-trigger">.*<span class="visually-hidden">Image credit<\/span> ?<\/summary>/u);
  assert.match(html, /<svg class="image-note-sign"[^>]* aria-hidden="true" focusable="false">/u);
  assert.match(html, /<div class="image-note-slip">Photo: &lt;Example&gt;<\/div>/u);
});

test("the slot replaces the text for a note with markup", async () => {
  const html = await render({}, { default: 'Photo: <a href="/license/">CC BY</a>' });
  assert.match(html, /<div class="image-note-slip">Photo: <a href="\/license\/">CC BY<\/a><\/div>/u);
});

test("placement end moves the sign to the other corner", async () => {
  assert.match(await render({ text: "Photo", placement: "end" }), /<details class="image-note image-note-end"/u);
  await assert.rejects(() => render({ text: "Photo", placement: "left" }), /Unknown Image Note placement/u);
});

test("text and label are required", async () => {
  await assert.rejects(() => render({ text: " " }), /text is required/u);
  await assert.rejects(() => render({ text: "Photo", label: " " }), /label is required/u);
});

test("a card holds a note inside its image frame", async () => {
  const card = async (slots) =>
    clean(await renderer.render("components/Card.astro", {
      props: { title: "Card", image: { src: "/photo.jpg", alt: "Hills" } }, slots,
    }));
  assert.match(
    await card({ default: "Body", "image-note": "<details data-image-note></details>" }),
    /<div class="card-image"> ?<img[^>]*> ?<details data-image-note><\/details> ?<\/div>/u,
  );
  assert.match(await card({ default: "Body" }), /<div class="card-image"> ?<img[^>]*> ?<\/div>/u);
});

test("the behavior comes from Core's public module", async () => {
  const source = (path) => readFile(new URL(`../packages/astro/src/${path}`, import.meta.url), "utf8");
  assert.equal(
    (await source("runtime/image-note.js")).trim(),
    'export { default, initImageNotes } from "@wpmoo/ui/image-note.js";',
  );
  const component = await source("components/ImageNote.astro");
  assert.match(component, /import \{ initImageNotes \} from "\.\.\/runtime\/image-note\.js";/u);
  assert.doesNotMatch(component, /<style/u);
});
