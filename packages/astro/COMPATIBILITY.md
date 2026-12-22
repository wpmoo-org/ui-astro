# Compatibility and local certification

`@wpmoo/astro` 0.4.0 is licensed under MIT. Its public integration,
component, content and theme contracts use exact dependency pins; dated proof
records identify which archive/version pairs were validated. A broader Astro
peer range requires new certification and migration evidence before it is
advertised.

## Version contract

| Dependency or contract   | Version     | Ownership                                                                     |
| ------------------------ | ----------- | ----------------------------------------------------------------------------- |
| Astro                    | 7.5.1       | One exact host peer; also the local development dependency                    |
| Moo UI                   | 2.5.0       | Published registry archive; exact integrity and exported target hashes       |
| Bootstrap                | 5.3.8       | Exact runtime dependency                                                      |
| Plugin API               | 1           | Built-in and separately packaged descriptors                                  |
| Node                     | >=22.23.4   | Declared minimum, as Astro 7.5.1 requires; current validation on 22.23.5      |
| Astro checker            | 0.9.10      | Consumer verification tooling                                                 |
| TypeScript               | 6.0.3       | Consumer verification tooling                                                 |
| Official MDX integration | 8.2.0       | Explicit optional host integration, tested with Astro 7.5.1                   |

MD-only consumers do not install MDX. All certification profiles are independent
of React, CMS, authentication and database dependencies. An editor adapter and
a site's publication workflow have their own compatibility contracts.

The 2026-10-16 host update selects Astro 7.3.8 and MDX 8.0.3 while retaining
TypeScript 6.0.3: checker 0.9.10 supports TypeScript 5/6, and verification
uses the classic compiler API. Current validation covers the SDK/demo and
independent packed MD/MDX consumers on Node 22.23.2. Earlier sealed matrices
retain their original host versions and do not certify this update. The
separate Starter checkout requires its own intake before using this SDK.

The 2026-12-07 host update for SDK 0.2.0 selects Astro 7.4.7 (maintainer
decision: update). It closes Astro's own advisories for 7.4.4 and earlier and
for 7.4.6 and earlier; its transitive vite, zod, undici and fast-uri also move
to patched releases. Astro 7.4.2 raised its Node floor to 22.23.4, so the SDK
declares the same floor and CI and the certification image move to 22.23.5.
MDX 8.0.3 (peer `^7.2.10`), checker 0.9.10 and TypeScript 6.0.3 are kept. The
7.4 minor releases add optional build, font, image-service and prerender
features that the SDK does not adopt. Of the 7.4 fixes, ClientRouter now uses
the browser's native scroll restoration on reload and restores back/forward
scroll instantly; the update needs a browser check of view transitions.

The 2026-12-12 host update for SDK 0.3.0 selects Astro 7.5.1 and MDX 8.2.0
(maintainer decision: update; reviewed 7.4.8 to 7.5.1). The range has no
removed API, deprecation or Node floor change; the floor stays 22.23.4. Astro
7.5 depends on `@astrojs/markdown-satteri` 0.5, which MDX 8.0.3 does not
accept as a peer (`^0.4.0`), so MDX moves to 8.2.0 (peers `astro ^7.5.0` and
satteri `^0.5.0`). Checker 0.9.10 and TypeScript 6.0.3 are kept. The SDK
adopts none of the new optional features (`serverIslands.routePrefix`,
relocatable server output, experimental `collectionMetadata` and
`collectionStorageDrivers`). Fixes that touch SDK behavior: the `file()`
loader now fails the build on unparseable data; content-layer fixes for stale
paths after renames and for schema changes with data files in development;
non-string template values that stringify to text are now HTML-escaped;
`image.domains` and `image.remotePatterns` without a protocol allow only http
and https; ClientRouter records scroll positions only when leaving a page,
which adds to the pending browser check of view transitions. The version is
0.3.0 because the exact Astro peer changes.

SDK 0.4.0 keeps the Astro 7.5.1 host and moves `@wpmoo/ui` from 2.3.0 to 2.5.0.
It adds the `CheckboxGroup` and `ImageNote` components, the
`runtime/image-note.js` facade and the `image-note` slot of `Card`; no public
export is removed. Choice cards now lead with their control, because Core 2.4.0
moved it. The version is 0.4.0 because of the new public components.

The static profile uses native Astro collections, prerendered routes and local
declared sources. Active multilingual routing is an explicit native Astro
configuration, not a database or CMS. SSR/admin/editor runtime, remote loaders,
automatic locale fallbacks and other Astro/MDX combinations require separate
certification. Plugin `apiVersion: 1` versions descriptors; it does not version
frontmatter, Layout options, storage or the Astro peer contract.

`moo()` adds `@wpmoo/astro` to `vite.ssr.noExternal` and to Astro 7's separate
`vite.environments.prerender.resolve.noExternal`, merged with host entries, so
prerendered host pages can import SDK server APIs (`context`, `seo`, `config`)
in plain JS; client settings are untouched.

## Package boundary

The explicit public export/file ledger is `contracts/astro-public-surface.json`.
It includes the 47 component wrappers, Layout, shared includes/views, pure
configuration/schema factories and server APIs. Private implementation and
injected route files stay closed to deep imports. CSS and browser interaction
come from the published Moo UI and Bootstrap contracts.

The archive contains package source, licenses, documentation and release
provenance. It excludes demo content/configuration, test fixtures, scripts,
installed dependencies and sibling HTML source. A theme supplies its own
configuration, content, routes and section renderers through the public API.

## Consumer profiles

The local controller prepares one main archive and retains its exact bytes,
execution locks, fixture sources, installed package files, command logs and
actual container inspection. Its runner uses network `none`, a prepared proof
mount and a read-only primed npm cache. Packing and cache preparation happen
outside that runner; no workspace checkout or dependency tree is mounted.

The required matrix is:

1. `default`: all public entrypoints, Page routing, runtime and types.
2. `theme`: host routes/slots, shared preferences and entry overrides.
3. `ui-only`: all component wrappers without content integration.
4. `page-only`: Page without Post or MDX.
5. `post-only`: Post with a host-selected namespace, without Page or MDX.
6. `mdx`: native MD/MDX identity, official activation and host Astro sections.
7. `external-plugin`: a separately packed API-1 content plugin.
8. `taxonomy`: German-default Page/Post/Projects, localized category prefixes,
   shared root tag/sector archives, canonical links and translation alternates.
9. `external-taxonomy`: built-in/separately packed types, independent category,
   root tag and custom sector prefixes in a single-language site.
10. `content-editing`: CMS-free Markdown and flat JSON directories, stable
    identity, native references and host-owned finite section data.
11. `not-found`: default English/German native error pages without collections.
12. `not-found-host`: explicit host ownership, copy overrides and public slots.

The two error profiles and additional literal errors are the current unpublished
candidate. Historical ten-profile certification does not cover these new bytes.

## Native error contract

Every integration registers native root and configured locale 404 pages by
default, even with content plugins disabled. `notFound.routeOwner: "host"`
requires one prerendered literal project page at each error pattern instead.
The root fallback always exists, including a prefixed default language.
Page/term URLs cannot take an error address; neighboring `/404/child` content
remains valid. Error preferences inherit Page single options and Layout owns
the content inset.

`getNotFoundOptions` is server-only and collection-free. Each message field
resolves requested project copy, requested built-in copy, main-language
project/built-in copy, then English. Fallback copy keeps the selected locale
and recovery URL. The same certified string-locale profile applies when
content is disabled; manual routing, alias objects, domains and automatic
fallback pages require separate certification. Recovery uses canonical host
base/slash rules, including UI-only integration hosts.

Error Layouts use `metadata: null`: no canonical, translation alternates,
Open Graph, Twitter or JSON-LD are asserted for a nonexistent page. Generation
does not prove HTTP 404, unknown-request handling or locale error selection on
a static deployment. Those depend on native runtime/static-host behavior;
rendered acceptance and real HTTP checks remain separate gates.

The preceding RC9 candidate ran all ten on Linux ARM64 Node 22.23.2 and
26.8.1, using immutable identities of existing local images. Its parent proof
checked archives, source paths, installed bytes, namespaces, type-check logs
and output. Its mutation suite rejected corrupted evidence with the child
success unchanged; its browser checks covered 48 desktop/narrow,
light/dark and LTR/RTL states, including Sidebar keyboard and ARIA behavior.
Those retained results remain historical and do not certify changed RC10 bytes.
The 2026-10-03 RC10 local certification covers all ten profiles on these exact
Linux ARM64 runtimes:

| Node    | npm     | Profiles |
| ------- | ------- | -------- |
| 22.12.0 | 10.9.0  | 10/10    |
| 22.23.2 | 10.9.8  | 10/10    |
| 26.8.1  | 11.19.0 | 10/10    |

Each runtime has independent parent validation. The 46 parent contract and
mutation tests reject corrupted evidence without relying on child success.
Image identities, archive hashes and actual execution records are retained in
the parent handoff, outside the npm archive.

Each retained proof identifies its own artifact and runtime. Final packed
documentation changes require repeating that proof against the final archive;
a historical successful output is not reused for different package bytes.

## Unpublished flexible archive URL API

The candidate adds taxonomy `archive.basePath` and
`locales.<locale>.basePath`, actual-pattern selection in `getTaxonomyPaths`,
and the named `getRootPaths` export through the existing context subpath.
Explicit prefixes apply to any selected taxonomy. Omitted prefixes preserve
the legacy `/topics/[taxonomy]/[slug]` fallback. Public subpaths remain 79;
the five new private implementation files raise the reviewed archive inventory
from 121 to 126 regular members, without exposing private deep imports.

Root archives share one producer with built-in Pages in each selected locale.
Host themes adopting this configuration must replace their separate Page/root
archive routes with the discriminated `getRootPaths` dispatcher. Host-owned
Page companion routes remain supported when no root group shares that
producer. All active builds now verify emitted published content and archive
URLs, including single-language hosts; a declared but empty host producer no
longer passes. Custom type Single prefixes remain owned by their plugin
definitions and independent of taxonomy memberships.

These are unpublished API and validation changes, not a dependency upgrade or
a release. Existing sites must compare canonical inventories and plan their
own redirects when changing prefixes or the main language. The repository
guide contains complete definition and native route recipes. Current URL
certification is recorded separately in the dated parent handoff; prior browser
and acceptance evidence below remains historical. Live warm-save/browser
inspection of this URL change was not executed because access was blocked.

## Unpublished SEO robots API

Entries take `seo: { noindex: true }`, and `Layout` and `SiteLayout` take a
`noindex` prop. Either one writes one
`<meta name="robots" content="noindex, follow">` and drops JSON-LD. The SDK
404 route always writes it, and `Layout` now writes it on every error page,
host-owned ones (`notFound.routeOwner: "host"`) included, which wrote no robots
meta before: a 404 or 500 response status, or a path after `base` of `404` or
`500`, alone or behind one configured locale (`/de/404/`, `/500.html`). The
sitemap scan uses the same rule, so it now also leaves out a locale-prefixed
`500` page. A host error page that also writes its own robots meta in the
`head` slot now has two; drop its own. `SeoMetadata.jsonLd` is now optional, so typed
callers must handle its absence. These are unpublished API changes, not a
release.

## Unpublished sitemap API

The integration writes `sitemap.xml` and `robots.txt` at build, on by default.
The list is every built page whose canonical is its own URL under `site` and
that has no robots `noindex`; alternates and `lastmod` come from the same head
(`hreflang` links, JSON-LD `dateModified` else `datePublished`). Above 50,000
URLs `sitemap.xml` is an index of `sitemap-1.xml`, `sitemap-2.xml`, ...
`site.seo` takes `sitemap?: boolean`, `htmlSitemap?: boolean` and
`robots?: boolean | { disallow?: string[] }`. With the sitemap on, the build
also writes `sitemap.xsl` (line 2 of every sitemap file references it) and,
unless `htmlSitemap: false`, an HTML sitemap page per locale at `/sitemap/`
(`/de/sitemap/` ...), injected like the 404 route and listed in
`sitemap.xml`. `moo()` takes a new `sitemap?: { messages?: Record<locale,
Partial<SitemapMessages>> }` option for that copy (and, since, the page
owner `routeOwner`, see below); the on/off switches live under `site.seo`. The page's Updated column shows
the `YYYY-MM-DD` part of `lastmod` in `<time datetime>`; the XML keeps the
full value. Known limit: the XSL transform has no automated test (no XSLT
processor in the guest); it was verified once by hand with `xsltproc --nonet`
on the demo `sitemap.xml` (exit 0, 24 data rows plus header, noindex meta,
stylesheet link and sitemap page link present). Browsers without XSLT show the
plain XML, which stays valid. Behavior changes for existing hosts:

- A build with the sitemap on and no Astro `site` fails; set `site` or
  `site.seo.sitemap: false`.
- A host `/sitemap/` page (route or public file) at any locale, or a host
  `public/sitemap.xsl`, fails the build; remove it or set
  `site.seo.htmlSitemap: false` (the page) or `site.seo.sitemap: false`.
  With `sitemap.routeOwner: "host"` (below) the host route is required
  instead; a public file there still fails.
- A host `public/robots.txt` or `public/sitemap.xml`, a host route for those
  files, a file already in the output, or another integration named like a
  sitemap or robots writer (such as `@astrojs/sitemap`) fails the build; turn
  the SDK output off to keep the other one.
- An alternate that is not a listed page, a duplicate canonical, or several
  canonicals on one page fail the build.
- The default copy of the HTML sitemap page and of `sitemap.xsl` no longer
  links or mentions sitemaps.org; the page intro links only the XML sitemap
  (same tab). The `protocolLabel` field and the `{protocol}` placeholder are
  gone: a host `sitemap.messages` entry with `protocolLabel` fails as
  unsupported, and an `intro` or `xmlIntro` holding `{protocol}` fails
  validation; drop the field and the placeholder.

Taking this SDK version:

- A site that already writes its own sitemap or robots.txt, such as the
  wilhelmstadtschulen theme integration, must remove that writer or turn the
  SDK output off. Until then the build fails by design.
- Collision detection by integration name is a heuristic. It cannot see an
  unnamed integration, or a post-build script that writes these files after
  the SDK.

Known limits:

- Under a `base`, robots.txt is not at the host root.
- Sitemaps are split by URL count only, not at the 50 MB size limit.

The proof suites (starter, theme pilot, packed consumers) were not run for
this change, because the guest has no Docker and no Playwright. They must run
before any release.

These are unpublished API changes, not a release.

### Host-owned HTML sitemap page

`moo({ sitemap: { routeOwner: "plugin" | "host" } })`, default `"plugin"`
(validated like `notFound.routeOwner`). With `"host"` the SDK injects no
sitemap route; each locale's sitemap path (`/sitemap`, `/de/sitemap` ...)
must be exactly one literal, prerendered host page, otherwise
`astro:routes:resolved` fails and names every failing locale with its path
and the expected file (missing, rendered by a dynamic route, owned by
another integration, an endpoint, not prerendered, several routes). The
host page places the new public component
`@wpmoo/astro/blocks/SitemapContent.astro` (the intro and the template group
the build fills) and reads title, copy, href and locale links with
`getSitemapOptions(locale)` from the new subpath `@wpmoo/astro/sitemap`. The
build:done fill is unchanged and applies to host pages: a host page without
`SitemapContent`, with a changed template or without its own self-canonical
fails the build with a message naming `SitemapContent`. `SitemapContent`
itself fails on any other path or while `site.seo.htmlSitemap` is off.

The SDK route now renders its body through `SitemapContent`; the demo's
`/sitemap/` and `/de/sitemap/` pages, `sitemap.xml` and `sitemap.xsl` are
byte-identical before and after (sha256 compared). Sites that render through
their own shell should set `routeOwner: "host"`: the default page uses
SiteLayout's own chrome, not the site's shell. Existing hosts need no change.

A site with `moo({ plugins: [] })` now builds with the SDK 404 and sitemap routes (`SiteLayout` no longer pulls in the content context; `getSiteChrome` in `src/site/chrome.js` takes its content queries as a second argument); before, such a site failed with "virtual:wpmoo-astro/routes is unavailable before Astro config resolves". This was already broken before `2d90315`; the commit that introduced it was not identified.

## Local evidence and capability limits

Packed browser inspection covers 24 selected routes across all ten profiles
at desktop and narrow widths: 48 light/dark LTR states, nine mobile Sidebar
keyboard/modal/focus-return checks, and two host section Action navigations.
A representative theme profile adds 16 dark RTL states and five modal checks;
this is not full RTL coverage of every consumer. Output equivalence binds the
retained observations to the final consumer builds. Live inspection also
covers Chart initialization and the corrected contained mobile Sidebar.

The maintainer accepted the Page with sections and taxonomy foundation layouts
on 2026-10-03. All 40 positive acceptance tests pass without skips, including
shared Layout spacing, section identity/order, mixed canonical links and
responsive Sidebar behavior. Acceptance certifies these foundation contracts;
finished theme styling and an in-browser editor are separate products.

The controller leaves certification flags pending for external parent,
browser and minimum-runtime readers; it cannot approve itself. Their actual
results and the scoped source/handoff commits are recorded separately. Local
certification does not authorize publication or broaden the supported host,
editor or runtime profiles.

RC10 removes the historical contained mobile Sidebar flow override.
Remaining capability gaps include configurable Core runtime labels, a public
Icon renderer for arbitrary glyph/Avatar/Toast parity, and full structured
Sidebar account/workspace dropdown, item-action and subtitle anatomy for the
catalog Blocks. Supported floating/inset shells compose through existing
Layout props; there is no dedicated Astro Block export or full Block-parity
claim. These gaps require their own contract/release decision. PageHeader also
cannot replace Typography's fixed
weight/color styles: incompatible utility overrides fail explicitly.
Development sync bytes retain separate provenance.

For active content in development, the integration defaults Vite's native
`awaitWriteFinish` watcher setting to 100ms stability and 20ms polling. This
prevents save/format bursts inside the native 50ms change throttle from leaving
stale collection data. Explicit host settings, including `false` and
`watch: null`, remain authoritative. Source integrity validation stays fatal;
no replacement loader, private store mutation or request retry is introduced.

## Known issues

- The consent policy table's service privacy link
  (`blocks/consent/ConsentPolicy.astro`) opens in a new tab without the
  external-link icon and new-tab hint the workspace rule requires. Follow-up;
  not fixed.

## Release intake and upgrade procedure

The current baseline is published Core `2.5.0`, adopted on 2026-12-22.
Its registry integrity and all public exported target hashes are recorded in
`contracts/ui-2.5.0-package.json`. Active SDK and consumer locks use this exact
archive. `npm audit signatures` verified its registry signature and SLSA
provenance attestation, built by `.github/workflows/npm-publish.yml` from the
release tag `v2.5.0` at `40666a54ad6478e349745245faacc8204c02076b`; the archive
SHA-256 is `8be84b9a542ca883663f7bd9b03f9e8cc0ee8114a580efdcf525f907ec87e5e3`.
Core 2.4.0 was not adopted on its own; this intake covers both releases.

Core 2.5.0 preserves the 32 previous export targets and adds `image-note.js`
(ImageNote, initImageNotes), also exported from the aggregate runtime. The new
`ImageNote` component and the `image-note` slot of `Card` use its styles and
module. From Core 2.4.0 the stylesheet brings the site header rules, including
right-to-left drawers, dropdown carets and close buttons, choice cards that
lead with their control, and the `.checkbox-group` legend reset. The Consent
module also removes `__Secure-` and `__Host-` cookies on withdrawal, and Chart
copies only plain JSON-shaped options.

The earlier `2.3.0` record keeps its original bytes; the `2.3.0` intake notes
follow.

Core 2.3.0 preserves the 31 previous export targets and adds `consent.js`
(ConsentManager, initConsent, consentRevision), also exported from the
aggregate runtime. Its stylesheets change only by the release banner; the
Consent block adds no CSS. The Consent blocks import `@wpmoo/ui/consent.js`
through the typed runtime facade.

Core 2.2.0 preserves the 30 previous export targets and adds
`image-gallery.js`. Its stylesheet differs from 2.1.0 only by additions: the
`.ratio-3x2` and `.columns-*` utilities, the Item component, the
`.gallery-*` rules and the `animate-breathe` utility. ImageGallery now imports
`@wpmoo/ui/image-gallery.js` and takes its rules from the Core stylesheet; the
SDK's bridge copies `image-gallery.js` and `image-gallery.css` are removed.
The Core module is the built form of the source the copy mirrored. Core keeps
the `.gallery-*` rules inside its `.moo-ui` scope, where the bridge declared
them globally, and names the slideshow line `.gallery-progress` after the
Progress rule instead of `.progress.gallery-progress`; a gallery under
`Layout` or `SiteLayout` computes the same values. VideoPlay's ring now
breathes for visitors who allow motion, as the block always declared. The
runtime also carries the Core 2.1.1 fixes for Sidebar flyout keyboard use,
Combobox, Context Menu, DataTable sorting, the date picker and Chart
tooltips. The runtime facade forwards the new `ImageGallery` aggregate
export; the SDK adds no Item wrapper in this intake.

The earlier `2.1.0` record keeps its original bytes; the `2.1.0` intake notes
follow. Core 2.1.0 preserves the 29 previous export targets and adds
`password-requirements.js`. Core 2.0.0 externalized Chart.js as an optional
peer, and the SDK keeps it opt-in: it declares the same optional
`chart.js >=4.6.1 <5` peer and installs nothing. A host that renders Chart
installs `chart.js` itself (the demo and packed consumer pin `4.6.1`). The
aggregate imports `chart.js/auto` only inside the chunk that `loadChart()`
fetches, so a host without Chart.js still builds and never requests it; a
chart-free fixture was rebuilt with Chart.js absent to prove this. The CSS adds
only the owner
`--moo-heading-font-weight` token (default 600) and the opt-in
`data-shell-mode="document"` app shell. The SDK adds no wrapper for the new
modules in this intake.

The earlier `1.5.0` record keeps its original bytes. The `1.5.0` intake notes
below describe that baseline. The earlier `1.4.3`, `1.4.0`, `1.3.0`, `1.2.1`, `1.2.0`, `1.1.0` and `1.0.0` records retain their original bytes
and dated evidence; they are not certification of the current intake.

Core1.5.0 preserves the28 previous export targets and adds `floating-panel.js`.
The exact archive SHA-256 is
`53a16fb22282264a3a3cdfd2f4980828148d72467387c9d18516b22b12e95c29`.
The existing runtime facade forwards FloatingPanel with matching lifecycle and
setVisible typing. This intake adds no Astro FloatingPanel component wrapper;
visual composition needs its own public contract and consumer proof.
As in1.4.3, the state script hides the document-native scrollbar independently of
OverlayScrollbar initialization. This leaves a known intake compatibility gap:
`overlayScrollbar: false` restores the native indicator on main-content roots,
but not on the document root used by narrow contained layouts. This candidate
does not silently redefine the prior native-scrollbar opt-out as certified,
patch published Core bytes, or add an adapter-only visual workaround.


The maintainer approved the exact published Core `1.1.0` intake on 2026-10-10.
It replaces the private `1.1.0-dev.1` package in the SDK and updates the active
consumer lock templates. Astro, Bootstrap, checker, TypeScript and optional
MDX resolutions remain unchanged. The verified registry archive and all 27
public export hashes are recorded in `contracts/ui-1.1.0-package.json`,
including the preferred `toc.js` entrypoint and its `table-of-contents.js`
compatibility entrypoint. Registry metadata has no `gitHead`, so that field
remains null. The active SDK archive carries this record and the historical
`1.0.0` record; RC9/RC10 and private development records remain immutable in
the source repository and retained evidence.

The 2026-10-04 stable SDK/consumer evidence is retained in the dated parent
handoff, outside npm. Each result identifies its exact archive bytes and
execution runtime. That evidence and earlier RC10 browser/layout acceptance
are historical and do not certify the current 1.1.0 intake. Foundation
publication remains a separate decision.

RC10 replaces the synchronous aggregate `Chart` export with
`await MooUI.loadChart()` or `await loadChart()`. The dedicated Core Chart
subpath remains available; repeat loads share its constructor. `initSheets()`
is explicit and returns a host-owned disposer. Bootstrap remains `5.3.8`.
The current Astro host is `7.5.1`. A version change alone does not
certify compatibility or authorize publication.

For later package, theme or plugin upgrades, the maintainer owns the intake:

1. Review official releases, migration notes and security advisories during
   active development and before an upgrade. Record review date, owner, target
   and the update/hold decision. Separate required security/compatibility work
   from optional feature adoption; do not activate features through a host bump.
2. Retain the previous dependency/doc snapshots, archive, lockfiles, authored
   fixtures and proof. Add a version-keyed official documentation snapshot and
   inspect the candidate's installed public APIs. A development checkout or
   unpinned latest documentation does not replace published provenance.
3. Propose exact host, Core, Bootstrap, tooling and optional integration pairs,
   with their peer closure. Obtain dependency approval, then update each tested
   package/consumer lockfile. Do not broaden peers or infer a missing registry
   commit. A new Core pin gets its own immutable release record.
4. Assess schemas, descriptor/API shape, queries/rendering, source IDs, term
   identity, hierarchy, references, slug normalization, canonical site locale,
   namespace/base/trailing slash and native route ownership. Record before/after
   URLs and explicit redirects if already published paths change. Also assess
   editable storage, field/section capabilities, parser/compiler behavior and
   stale/fatal validation; no automatic file or database migration is implied.
5. Run retained old content/configuration unchanged against the candidate,
   every advertised Astro/MDX pair and the declared Node floor plus current
   runtimes. Run the full ten offline consumers, independent parent checks and
   useful invalid-source/reference/graph/URL companions. Type-check real theme
   and external-plugin code, including exhaustive handling of public enums.
6. Inspect browser behavior and obtain acceptance for visible changes before
   adding positive regressions. Update the certified table and migration notes
   only for the exact final packed bytes. Retain archive hashes, runtime/image
   identities and command/browser records outside the archive in the handoff.
7. Themes, starters and plugins update their tested dependencies and committed
   locks independently, satisfy prerequisites, explicitly adopt new settings,
   then check/build/accept their own site before deployment. Releasing the
   foundation performs none of those application actions automatically.

## Layout and theme extension policy

Each proposed field/value must identify its published Moo, registered
Bootstrap or documented Astro counterpart and its behavior when omitted.
Record the supported package/host/Core versions, schema, public type,
five-layer resolver and rendering mapping changes, then classify compatibility.
An arbitrary CSS string, second controller or unrelated dependency is not a
configuration extension.

The initial unpublished `parts` contract adds shared normalized preferences
and changes outer content spacing from zero to Bootstrap `py-4`, applied once
by Layout. Arrays replace rather than append; `[]` clears configurable defaults.
Sidebar defaults to disabled; an omitted field inherits its existing default.
MD/MDX/JSON metadata renamed `layout` to `options` to avoid the official MDX
layout import. These are recorded unpublished changes, not compatibility claims
for an earlier released layout contract. Public Layout/schema/resolver names
remain unchanged; there is no extra frontmatter version flag.

The skip link text now follows the page language when the host sets no
`parts.header.skipLabel` and passes no Layout `skipText`: German pages (`de`,
`de-*`) render "Zum Hauptinhalt springen" instead of "Skip to main content";
English and other languages are unchanged. Host values win at every level as
before. Resolved `parts.header.skipLabel` is now absent unless the host set it.

Later extensions preserve the previous released fixtures and replay them
unchanged. Test the actual new option, omission/inheritance and old-package
unsupported-field/value diagnostics. Check real callers' exhaustive enum
handling and all advertised runtime/host combinations. Browser acceptance and
positive regression gates apply to changed presentation and interaction.

## Content and editor compatibility

Exact relative `.md`/`.mdx` source IDs, JSON IDs and term IDs are separate from
slugs, labels and display language. Route identity follows canonical source/
site-locale rules. A display-locale override only changes copy/date formatting.
Source kind/base, filename rules, graph membership and stable locale translation
keys are compatibility contracts, even when the generated page looks unchanged.

Root JSON arrays and flat JSON directories have explicit native loaders and
source declarations. A migration preflight compares all IDs, references,
parents and canonical URLs before changing the authority. An incompatible ID
blocks conversion; it is not silently rewritten. Editor capabilities are
equally explicit: ordered `{id,type,props}` section data has a finite host
schema/renderer, while pure editor metadata remains separate from Astro imports.

The current `content-editing` fixture is CMS-free storage and rendering evidence.
It certifies neither a selected CMS nor panel round trips. An editor adapter
must prove no-op preservation, stable file keys, section operations, revision
conflicts, invalid-content repair and partial-failure recovery through its real
public field extensions. Its first preview is a saved published revision from
a fresh successful Astro build. Draft/unsaved preview, media and an online admin
runtime require separate review. Removing the editor's config/dependencies must
leave the authored files, IDs, URLs and ordinary build unchanged. MDX/native
code is read-only to a content-only editor unless separately certified.

## Versioning and rollout

Compatible additive capabilities are feature changes; compatible corrections
are patches. Renamed/removed fields or values, changed defaults or meaning,
incompatible public types, schema rejection, storage identity or URL/output
changes require a breaking decision and migration. Before `1.0.0`, record exact
before/after versions and the breaking pre-1.0 release decision; an incompatible
change must never be presented as a patch.

Each SDK release certifies its archive against twelve independent consumers
and six Starter profiles before publishing that same file to npm. The tagged
GitHub Actions run records its exact package integrity and test results.

## Shared Table of Contents

The SDK consumes published `@wpmoo/ui@2.5.0` with exact registry integrity and
exported target hashes. Stable release validation rejects local development
pins, file dependencies and changed Core bytes. The earlier private intake is
retained in `contracts/ui-1.1.0-dev.1-package.json` as historical provenance.
The release workflow verifies the consumer and Starter profiles against each
new SDK archive.

`components/TableOfContents.astro` accepts plain `items` with `targetId` and
`label`, a unique `id`, `presentation` (`list` or `compact`), localized `label`
and `overviewLabel`, and optional `contentId`/`scrollRootId`. Native fragments
are encoded, labels escaped and duplicate or whitespace targets rejected.
The heading-aware `blocks/TableOfContents.astro` keeps its existing
`headings`, `depths` and `label` inputs and forwards optional presentation/scope
inputs. The optional Core constructor is
forwarded by the runtime facade; Astro does not ship a second section tracker.

Default integration views coordinate `SiteLayout` and `Single`/`Archive` with
`compactToc`. They project the same prepared TOC data into the header and wide
aside for `mobile: "stack-after"`, now the default. Other aside bodies render
once, after the article in narrow DOM order. TOC-only asides retain their wide
column and disappear below the breakpoint. `collapse-before` and `hidden`
retain their whole-aside behavior and produce no compact bar. Empty heading
sets render neither a bar nor a TOC-only column.

Custom compositions opt into `compactToc` on both layout and view. With a
custom `aside` slot, keep this opt-in off or pass `customAside` to `SiteLayout`;
the view detects its named slot and preserves the custom owner's content.
Lower-level `Placement` accepts `tocContentId` and `tocScrollRootId` explicitly;
it does not invent a content scope for a host that does not use ContentFrame.
`Layout` exposes `header-toc` and initializes/disposes the shared Core instances
through its native page lifecycle. The native App header is outside the
scrolling main, so header and compact TOC remain visible without new CSS.

The DropdownMenu adapter has additive `element` (`div` or `nav`), `menuClass`,
`itemClass` and `after-trigger` slot support. Navigation has additive `heading`
and `rootClass`. Omitted options preserve their original anatomy.
