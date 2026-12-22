import assert from "node:assert/strict";
import test from "node:test";
import * as published from "@wpmoo/ui/moo-ui.js";
import * as facade from "../packages/astro/src/runtime/moo-ui.js";

// The Core component module each aggregate export comes from.
const sources = {
  Combobox: ["combobox", "default"],
  ConsentManager: ["consent", "default"],
  ContextMenu: ["context-menu", "default"],
  DataTable: ["datatable", "default"],
  Datepicker: ["datepicker", "default"],
  FloatingPanel: ["floating-panel", "default"],
  ImageGallery: ["image-gallery", "default"],
  ImageNote: ["image-note", "default"],
  MooCalendar: ["datepicker", "MooCalendar"],
  MooDateRangePicker: ["datepicker", "MooDateRangePicker"],
  OverlayScrollbar: ["overlay-scrollbar", "default"],
  PasswordRequirements: ["password-requirements", "default"],
  Sidebar: ["sidebar", "default"],
  Slider: ["slider", "default"],
  TableOfContents: ["toc", "default"],
  initSheets: ["sheet", "initSheets"],
};
const component = async (name) => {
  const [module, key] = sources[name];
  return (await import(`@wpmoo/ui/${module}.js`))[key];
};

test("the facade keeps Core's aggregate exports, built from the component modules", async () => {
  const names = [
    "Combobox",
    "ConsentManager",
    "ContextMenu",
    "DataTable",
    "Datepicker",
    "FloatingPanel",
    "ImageGallery",
    "ImageNote",
    "MooCalendar",
    "MooDateRangePicker",
    "OverlayScrollbar",
    "PasswordRequirements",
    "Sidebar",
    "Slider",
    "TableOfContents",
  ];
  assert.deepEqual(
    Object.keys(facade).sort(),
    [...names, "initSheets", "loadChart", "default"].sort(),
  );
  // The same names as Core's aggregate, so existing hosts keep working.
  assert.deepEqual(Object.keys(facade).sort(), Object.keys(published).sort());
  assert.deepEqual(Object.keys(facade.default).sort(), Object.keys(published.default).sort());
  for (const name of names) {
    // Layout and the component facades use the component modules; sharing
    // their constructors lets a host find Layout's instances.
    assert.equal(facade[name], await component(name), name);
    assert.equal(facade.default[name], facade[name]);
    assert.equal(typeof facade[name].getOrCreateInstance, "function");
    assert.equal(facade[name].getInstance(null), null);
    assert.equal(typeof facade[name].prototype.dispose, "function");
  }
  assert.equal("Chart" in facade, false);
  assert.equal("Chart" in facade.default, false);
});

test("the lazy loader shares the direct Chart constructor and its lifecycle", async () => {
  assert.equal(typeof facade.loadChart, "function");
  assert.equal(facade.default.loadChart, facade.loadChart);
  const promise = facade.loadChart();
  assert.equal(typeof promise.then, "function");
  const [Chart, again, direct] = await Promise.all([
    promise,
    facade.default.loadChart(),
    import("@wpmoo/ui/chart.js"),
  ]);
  assert.equal(Chart, again);
  assert.equal(Chart, direct.default);
  assert.equal(typeof Chart.getOrCreateInstance, "function");
  assert.equal(Chart.getInstance(null), null);
  assert.equal(typeof Chart.prototype.dispose, "function");
});

test("the Sheet initializer forwards the Sheet module and its explicit lifecycle", async () => {
  assert.equal(typeof facade.initSheets, "function");
  assert.equal(facade.initSheets, await component("initSheets"));
  assert.equal(facade.default.initSheets, facade.initSheets);
  const root = {
    nodeType: 9,
    defaultView: { bootstrap: { Offcanvas: {} } },
    querySelectorAll: () => [],
  };
  const dispose = facade.initSheets(root);
  assert.equal(typeof dispose, "function");
  assert.equal(facade.default.initSheets(root), dispose);
  dispose();
  const next = facade.initSheets(root);
  assert.notEqual(next, dispose);
  next();
});

// Each Core component module has its own facade, so a page loads only the
// modules it uses instead of the whole Moo UI bundle.
const componentModules = {
  chart: ["default"],
  combobox: ["default"],
  "context-menu": ["default"],
  datatable: ["default"],
  datepicker: ["default", "MooCalendar", "MooDateRangePicker"],
  "floating-panel": ["default"],
  "image-gallery": ["default", "initImageGalleries"],
  "image-note": ["default", "initImageNotes"],
  "overlay-scrollbar": ["default"],
  "password-requirements": ["default", "passwordRequirementStates"],
  sheet: ["initSheets"],
  sidebar: ["default"],
  slider: ["default"],
  toc: ["default"],
};

test("each component facade forwards its own published Core module", async () => {
  for (const [name, exports] of Object.entries(componentModules)) {
    const [own, core] = await Promise.all([
      import(`../packages/astro/src/runtime/${name}.js`),
      import(`@wpmoo/ui/${name}.js`),
    ]);
    assert.deepEqual(Object.keys(own).sort(), [...exports].sort(), name);
    for (const key of exports) assert.equal(own[key], core[key], `${name} ${key}`);
    if (own.default) {
      assert.equal(typeof own.default.getOrCreateInstance, "function", name);
      assert.equal(own.default.getInstance(null), null, name);
    }
  }
});

test("each component facade is a public export with its own types", async () => {
  const { readFile } = await import("node:fs/promises");
  const manifest = JSON.parse(
    await readFile(new URL("../packages/astro/package.json", import.meta.url), "utf8"),
  );
  for (const name of Object.keys(componentModules)) {
    assert.equal(manifest.exports[`./runtime/${name}.js`], `./src/runtime/${name}.js`, name);
    assert.ok(manifest.files.includes(`src/runtime/${name}.d.ts`), name);
  }
});

test("Layout loads only the Core modules it uses, not the whole bundle", async () => {
  const { readFile } = await import("node:fs/promises");
  const layout = await readFile(
    new URL("../packages/astro/src/layouts/Layout.astro", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(layout, /runtime\/moo-ui\.js/u);
  for (const name of ["overlay-scrollbar", "sidebar", "toc"])
    assert.match(layout, new RegExp(`from "\\.\\./runtime/${name}\\.js"`, "u"), name);
});
