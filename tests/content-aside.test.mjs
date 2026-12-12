import assert from "node:assert/strict";
import test from "node:test";
import {
  defineSite,
  resolvePageOptions,
} from "../packages/astro/src/config/index.js";

test("content aside is optional and resolves its independent defaults", () => {
  const site = defineSite({
    defaults: { sidebar: { mode: "drawer" }, aside: {} },
  });
  assert.deepEqual(site.defaults.aside, {
    side: "right",
    columns: 3,
    breakpoint: "xl",
    sticky: false,
    stickyLast: 0,
    mobile: "stack-after",
    gap: 5,
  });
  assert.equal(Object.isFrozen(site.defaults.aside), true);
  const override = resolvePageOptions(site, "page", "single", {
    sidebar: null,
    aside: { side: "left", columns: 4, sticky: true },
  });
  assert.equal(override.sidebar, null);
  assert.equal(override.aside.columns, 4);
  assert.equal(override.aside.side, "left");
  assert.equal(
    resolvePageOptions(site, "page", "single", { aside: null }).aside,
    null,
  );
});
test("aside contract rejects unsupported sizes and modes", () => {
  for (const aside of [
    { columns: 1 },
    { columns: 7 },
    { columns: 2.5 },
    { breakpoint: "sm" },
    { side: "start" },
    { mobile: "drawer" },
    { sticky: "yes" },
    { stickyLast: -1 },
    { stickyLast: 1.5 },
    { stickyLast: "2" },
    { sticky: true, stickyLast: 1 },
    { width: "300px" },
    { gap: -1 },
    { gap: 6 },
    { gap: 2.5 },
    { gap: "gap-2" },
  ])
    assert.throws(() => defineSite({ defaults: { aside } }), /aside/);
});
test("aside gap follows type, view and entry overrides, including zero", () => {
  const site = defineSite({
    defaults: { aside: { gap: 2 } },
    types: {
      post: { aside: { gap: 4 }, views: { single: { aside: { gap: 1 } } } },
    },
  });
  assert.equal(resolvePageOptions(site, "page", "single").aside.gap, 2);
  assert.equal(resolvePageOptions(site, "post", "archive").aside.gap, 4);
  assert.equal(resolvePageOptions(site, "post", "single").aside.gap, 1);
  assert.equal(resolvePageOptions(site, "post", "single", { aside: { gap: 0 } }).aside.gap, 0);
  assert.equal(resolvePageOptions(site, "post", "single", { aside: { gap: undefined } }).aside.gap, 1);
});
test("native frame classes account for physical side, RTL and mobile policy", async () => {
  const module =
    await import("../packages/astro/src/layouts/content-frame.js").catch(
      () => ({}),
    );
  assert.equal(typeof module.contentFrameClasses, "function");
  const aside = defineSite({ defaults: { aside: {} } }).defaults.aside;
  const ltr = module.contentFrameClasses(aside, "ltr");
  const rtl = module.contentFrameClasses(aside, "rtl");
  assert.equal(ltr.main.includes("col-xl-9"), true);
  assert.equal(ltr.aside.includes("col-xl-3"), true);
  assert.equal(ltr.aside.includes("order-xl-2"), true);
  assert.equal(rtl.aside.includes("order-xl-1"), true);
  assert.equal(ltr.aside.includes("order-2"), true);
  assert.equal(
    module
      .contentFrameClasses({ ...aside, mobile: "collapse-before" }, "ltr")
      .aside.includes("order-1"),
    true,
  );
  const medium = defineSite({
    defaults: { aside: { breakpoint: "md", sticky: true } },
  }).defaults.aside;
  const frame = module.contentFrameClasses(medium);
  assert.equal(frame.main.includes("col-md-9"), true);
  assert.equal(frame.aside.includes("col-md-3"), true);
  assert.equal(frame.aside.includes("sticky-md-top"), true);
  assert.equal(frame.trigger, "d-md-none");
  assert.equal(frame.visible, "d-md-block");
});
test("stickyLast follows overrides and cannot be combined with sticky", () => {
  const site = defineSite({
    defaults: { aside: { stickyLast: 2 } },
    types: { post: { views: { single: { aside: { stickyLast: 0 } } } } },
  });
  assert.equal(resolvePageOptions(site, "page", "single").aside.stickyLast, 2);
  assert.equal(resolvePageOptions(site, "post", "single").aside.stickyLast, 0);
  assert.equal(
    resolvePageOptions(site, "page", "single", { aside: { stickyLast: 1 } }).aside.stickyLast,
    1,
  );
  assert.throws(
    () => resolvePageOptions(site, "page", "single", { aside: { sticky: true } }),
    /aside sticky and stickyLast cannot be combined/,
  );
  assert.equal(
    resolvePageOptions(site, "page", "single", { aside: { sticky: true, stickyLast: 0 } }).aside.sticky,
    true,
  );
  // The conflict is judged on the merged result, so a later layer may resolve it.
  const layered = defineSite({
    defaults: { aside: { stickyLast: 2 } },
    types: { post: { aside: { sticky: true }, views: { single: { aside: { stickyLast: 0 } } } } },
  });
  assert.equal(resolvePageOptions(layered, "post", "single").aside.sticky, true);
  assert.equal(resolvePageOptions(layered, "post", "single").aside.stickyLast, 0);
  assert.equal(resolvePageOptions(layered, "post", "archive", { aside: null }).aside, null);
  assert.throws(
    () => resolvePageOptions(layered, "post", "archive"),
    /aside sticky and stickyLast cannot be combined/,
  );
});
test("stickyLast lets the aside stretch and keeps order and mobile classes", async () => {
  const { contentFrameClasses } = await import("../packages/astro/src/layouts/content-frame.js");
  const base = defineSite({ defaults: { aside: { breakpoint: "lg" } } }).defaults.aside;
  const plain = contentFrameClasses(base);
  const pinned = contentFrameClasses({ ...base, stickyLast: 2 });
  assert.equal(plain.aside.includes("align-self-start"), true);
  assert.equal(pinned.aside.includes("align-self-start"), false);
  assert.deepEqual(
    pinned.aside,
    plain.aside.filter((name) => name !== "align-self-start"),
  );
  assert.deepEqual(pinned.main, plain.main);
  for (const mobile of ["collapse-before", "stack-after", "hidden"]) {
    const before = contentFrameClasses({ ...base, mobile });
    const after = contentFrameClasses({ ...base, mobile, stickyLast: 1 });
    assert.deepEqual(after.main, before.main);
    assert.deepEqual(after.aside, before.aside.filter((name) => name !== "align-self-start"));
    assert.equal(after.trigger, before.trigger);
    assert.equal(after.visible, before.visible);
  }
});
test("splitAsideChildren pins the last rendered boxes in authored order", async () => {
  const { splitAsideChildren } = await import("../packages/astro/src/layouts/content-frame.js");
  const html =
    '<section id="a"><p>A</p></section>\n<!-- note --><div id="b" data-x="1 > 0"><img src="b.png"></div>' +
    '<script type="module">if (1 < 2) document.body.dataset.ok = "</div>";</script>' +
    '<section id="c"><svg><path d="M0 0"/></svg></section><hr>';
  assert.equal(splitAsideChildren(html, 0), null);
  assert.equal(splitAsideChildren(html, -1), null);
  const one = splitAsideChildren(html, 1);
  assert.equal(one.pinned, "<hr>");
  assert.equal(one.before + one.pinned, html);
  const two = splitAsideChildren(html, 2);
  assert.equal(two.pinned.startsWith('<section id="c">'), true);
  assert.equal(two.before.endsWith("</script>"), true);
  const three = splitAsideChildren(html, 3);
  assert.equal(three.pinned.startsWith('<div id="b"'), true);
  assert.equal(three.before, '<section id="a"><p>A</p></section>\n<!-- note -->');
  const all = splitAsideChildren(html, 9);
  assert.equal(all.before, "");
  assert.equal(all.pinned, html);
  assert.equal(splitAsideChildren("<!-- empty -->  ", 1), null);
  assert.equal(splitAsideChildren("<script>x()</script>", 1), null);
  for (const broken of ["<div><span></div>", "<div>open", "<div class='x>", "<!-- open"])
    assert.equal(splitAsideChildren(broken, 1), null);
  // HTML keeps a self-closed non-void element open, so the split is unsafe.
  assert.equal(
    splitAsideChildren('<div/><section id="a">A</section><section id="b">B</section>', 2),
    null,
  );
  const svg = splitAsideChildren('<svg viewBox="0 0 1 1"/><section id="a">A</section>', 1);
  assert.equal(svg.pinned, '<section id="a">A</section>');
  const math = splitAsideChildren("<math><mi/></math><p>B</p>", 1);
  assert.equal(math.pinned, "<p>B</p>");
});
test("ContentAside renders the pinned group from the aside breakpoint only", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(
    new URL("../packages/astro/src/layouts/ContentAside.astro", import.meta.url),
    "utf8",
  );
  assert.match(source, /data-aside-pin=\{split \? options\.breakpoint : undefined\}/);
  assert.match(source, /data-aside-pinned/);
  for (const [name, width] of [["md", 768], ["lg", 992], ["xl", 1200], ["xxl", 1400]]) {
    const rule = new RegExp(
      `@media \\(min-width: ${width}px\\) and \\(min-height: 48rem\\) \\{[^@]*aside\\[data-aside-pin="${name}"\\] \\[data-aside-pinned\\] \\{\\s*position: sticky;\\s*top: var\\(--moo-content-aside-pin-top, 1\\.5rem\\);`,
    );
    assert.match(source, rule, name);
  }
});
