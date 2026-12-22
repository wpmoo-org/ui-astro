// CheckboxGroup renders Moo UI choice cards with checkbox controls.
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { createRenderer } from "./helpers/render-astro.mjs";

let renderer;
before(async () => { renderer = await createRenderer(undefined, { stubIntegration: true }); });
after(async () => { await renderer?.close(); });

// The development render marks each element with its source; drop that.
const clean = (html) =>
  html.replace(/ data-astro-source-(?:file|loc)="[^"]*"/gu, "").replace(/\s+/gu, " ");
const render = async (props) =>
  clean(await renderer.render("components/CheckboxGroup.astro", { props }));

test("cards render checkbox choice cards that allow several selections", async () => {
  const html = await render({
    name: "support",
    legend: "How would you like to support us?",
    variant: "cards",
    items: [
      { id: "support_a", name: "support_a", value: "1", label: "Mentoring", description: "Coach a <team>", checked: true },
      { id: "support_b", name: "support_b", value: "1", label: "Jury", checked: true },
      { id: "support_c", label: "Venue", disabled: true },
    ],
  });
  assert.match(html, /^<fieldset class="checkbox-group"[^>]*> ?<legend class="form-label">How would you like to support us\?<\/legend>/u);
  assert.equal(html.match(/<div class="form-check form-check-card">/gu)?.length, 3);
  assert.equal(html.match(/type="checkbox"/gu)?.length, 3);
  assert.doesNotMatch(html, /type="radio"|required/u);
  assert.match(html, /name="support_a" id="support_a" value="1" checked aria-labelledby="support_a-label" aria-describedby="support_a-description"/u);
  assert.match(html, /name="support_b" id="support_b" value="1" checked aria-labelledby="support_b-label"/u);
  assert.match(html, /name="support" id="support_c" disabled aria-labelledby="support_c-label"/u);
  assert.match(html, /<span class="form-check-card-content"> ?<span class="form-check-card-title" id="support_a-label">Mentoring<\/span> ?<span class="form-text" id="support_a-description">Coach a &lt;team&gt;<\/span>/u);
});

test("the default variant renders plain checkboxes, bare and invalid", async () => {
  const html = await render({
    name: "topics", bare: true, invalid: true, feedback: "Pick at least one.",
    items: [{ id: "topics-news", label: "News" }],
  });
  assert.doesNotMatch(html, /<fieldset|form-check-card/u);
  assert.match(html, /class="form-check-input is-invalid"/u);
  assert.match(html, /aria-invalid="true" aria-describedby="topics-feedback"/u);
  assert.match(html, /<div class="invalid-feedback d-block" id="topics-feedback">Pick at least one\.<\/div>/u);
});

test("missing fields and unknown variants are rejected", async () => {
  const item = [{ id: "a", label: "A" }];
  for (const [props, message] of [
    [{ name: " ", legend: "L", items: item }, /name is required/u],
    [{ name: "n", legend: " ", items: item }, /legend is required/u],
    [{ name: "n", legend: "L", items: [] }, /at least one item/u],
    [{ name: "n", legend: "L", items: [{ id: " ", label: "A" }] }, /item id is required/u],
    [{ name: "n", legend: "L", items: [{ id: "a", label: " " }] }, /item label is required/u],
    [{ name: "n", legend: "L", items: item, variant: "tiles" }, /Unknown Checkbox Group variant/u],
  ])
    await assert.rejects(() => render(props), message);
});

test("both groups keep an empty value and omit a missing one, as Core does", async () => {
  // A checked box without a value attribute submits "on".
  const props = { name: "g", legend: "Group", items: [
    { id: "empty", value: "", label: "None" }, { id: "missing", label: "Default" },
  ] };
  for (const component of ["CheckboxGroup", "RadioGroup"]) {
    for (const variant of ["default", "cards"]) {
      const html = clean(await renderer.render(`components/${component}.astro`, { props: { ...props, variant } }));
      const input = (id) => html.match(new RegExp(`<input[^>]* id="${id}"[^>]*>`, "u"))[0];
      assert.match(input("empty"), / value(?:=""|[ >])/u, `${component} ${variant}`);
      assert.doesNotMatch(input("missing"), / value/u, `${component} ${variant}`);
    }
  }
});
