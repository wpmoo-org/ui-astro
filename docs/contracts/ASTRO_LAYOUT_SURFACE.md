# Astro Layout and Package Boundary

The Core HTML repository (`wpmoo-org/ui`) owns the Moo UI `app`/`page` semantics and published Core CSS/runtime. Astro implements the same visible contract natively. The local HTML `dev` checkout is used only for the reviewed development snapshot; the RC9 release boundary reads the published package and retained packed-consumer proof.

## Development contract

`packages/astro/contracts/layout-surface.snapshot.json` records the HTML layout registry, three source hashes, source commit, and finite app/Page values. The current reviewed source is HTML `dev` commit `f1561d9ffd61e39d6f424693d42d08acfaa465b0` (Core 2.2.0; before 2026-11-11 `414bf45de507d5b2c8cf29307ace84784e19182d`); its layout source hashes and semantic registry match the earlier snapshot. Refresh it only after reviewing an HTML source change, from this repository's
root with a Core HTML checkout beside it, then run the maintainers' workspace
boundary gate (`make ui-astro-boundary MODE=dev`):

```bash
node scripts/sync_layout_contract.mjs --write --html-root ../html
```

Development mode recomputes the HTML registry, semantic surface, source commit, and hashes independently in Python. It does not infer release provenance from `make sync` or require the installed local development package to equal the published RC9 bytes.

## Published RC9 boundary

The parent-owned record `astro-public-surface.json` is kept in the maintainers' workspace, not in this repository. It independently lists all 24 published `@wpmoo/ui@1.0.0-rc.9` exports with target hashes, all 59 Astro exports, the exact 67-file adapter archive, the required private transitives (Icon and safe navigation href helper), dependencies, and the consumer fixture hash. The Astro child records its own surface under `packages/astro/contracts/`.

After producing a retained packed-consumer proof outside the workspace with Docker networking disabled, run from the maintainers' workspace:

```bash
make ui-astro-boundary MODE=release ASTRO_PROOF_ROOT=/absolute/path/to/proof
```

Release mode checks the workspace manifest and lock, installed Core export bytes, retained tarball contents against live Astro files, installed consumer package and Core bytes, consumer lock provenance, fixture identity, and built HTML. The parent verifier does not invoke the Astro child checker. A release pass means the exact RC9 package boundary and rendered Layout were observed from an offline packed install; it does not publish the adapter.

The visible Layout contract has a first-body `.moo-ui` document owner and published `state.js` before content. With an explicit Sidebar option, the keyed app wrapper contains the published state script, direct Sidebar, and direct Page; without it, the app contains only the direct Page and no trigger. Page contains one focusable main whose child page container carries `data-page-container`. The Sidebar trigger controls the direct aside when present. The accepted browser checks also cover mobile Offcanvas, desktop collapse, theme/direction persistence, keyboard focus, and the available-width Page grid. The adapter adds no presentation CSS; `src/styles.css` imports the published `moo-ui.css` only.
