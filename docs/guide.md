# Moo UI Astro guide

Installation, composition and development details for Moo UI Astro.
For a short overview, see the [README](../README.md).

## Contents

- [Installation and Layout](#install-and-compose-a-page)
- [Default site and minimal starter](#default-site-and-minimal-starter)
- [Native 404](#native-404)
- [Public components and runtime](#public-files-and-behavior)
- [Ready blocks](#ready-blocks)
- [Content placements, drawer and aside](#content-placements-drawer-and-aside)
- [Theme preferences](#theme-preferences)
- [MDX and native Astro sections](#explicit-mdx-and-native-astro-sections)
- [Post content and routes](#post-content-and-routes)
- [Host routes and custom content types](#theme-routes-and-external-content-types)
- [Shared taxonomies](#optional-shared-taxonomies)
- [Native JSON and integrity](#native-json-storage-and-integrity)
- [CMS adapter boundaries](#cms-free-authoring-and-future-editor-adapters)
- [SEO](#seo-from-ordinary-content)
- [Languages](#theme-language-and-visible-copy)
- [Development and verification](#develop-and-verify)
- [Direct Moo Astro Starter](#direct-moo-astro-starter)
- [Theme and plugin upgrades](#upgrade-a-theme-or-plugin)

`@wpmoo/astro` composes Astro pages from the published `@wpmoo/ui@2.5.0` CSS, state script, and ESM components. Its package has 49 public component wrappers, a primitive Layout and a complete SiteLayout, four shared includes, three generic views, pure configuration and plugin-descriptor entrypoints, Page/Post descriptors, schemas, native queries and specialized views, and four CSS/runtime entrypoints (styles, Bootstrap, Moo UI and consent). The demonstration routes stay in this repository and are not packed.

`@wpmoo/astro` is licensed under the [MIT license](../packages/astro/LICENSE). It is the reusable foundation for independently licensed themes and extensions. The release workflow publishes the SDK from `packages/astro`. Third-party dependencies, including `@wpmoo/ui`, retain their own licenses.

## Default site and minimal starter

The SDK renders ordinary Page, Post, taxonomy, archive and 404 routes. The
independent `astro-moo-starter` owns configuration, content and assets;
it requires no copied layouts, views or locale route trees. Omit `host`
route ownership to use the native integration’s built-in entrypoints.

`src/config.js` holds the active locales and main language. Pass the same
values to Astro i18n and `site.defaults.lang`. Content stays in every
language’s own directory. A plugin declared once is projected over every
active locale, retaining its template entrypoint. Localized descriptor
namespaces and authored slugs remain independent: German `/beitraege`
is still configurable, including when German is the main language.

Configure optional shared presentation with `defineSite`:

```js
const site = defineSite({
  brand: "My studio",
  defaults: { lang: mainLanguage, sidebar: {} },
  presentation: {
    brandDescription: "Built with Moo UI",
    navigation: "grouped",
    assignedTaxonomies: true,
    themeToggle: true,
    languageSwitcher: { labelVisibility: "responsive" },
    locales: { de: { brandDescription: "Mit Moo UI erstellt" } },
  },
  links: { home: "/", nativeAction: "/native-action" },
});
```

Omitted presentation keeps flat navigation, assigned term links enabled and
both header controls disabled. Grouped navigation gives each taxonomy its
own localized submenu and single entries show only assigned terms.
ThemeToggle precedes LanguageSwitcher. Explicit `sidebar: null` still
removes the sidebar for the relevant page. All rendering uses existing Moo
parts and Bootstrap utilities, with no added theme stylesheet.

Site navigation lists every published page by default
(`pageNavigation: "all"`), followed by plugin navigation items.
`pageNavigation: "ordered"` lists only pages with a `navOrder`, so legal or
utility pages can stay out of the menu. A plugin navigation item may set a
nonnegative integer `order`; it is then sorted together with page `navOrder`
values. Items without an order keep their existing sequence after ordered
ones, so sites that set neither option are unchanged.

Common labels are `site`, `pages`, `taxonomies`, `language`,
`selectLanguage`, `lightMode` and `darkMode`. English/German defaults
can be overridden through `presentation.labels` or locale-specific copy.
Other active locales can supply their own text. Localized copy cannot change
structural flags. Existing Header/PageHeader/Loop preferences still own their labels.

Named `site.links` are canonical local paths or complete active-locale path
maps. The SDK applies locale prefix, host base and slash policy once and
passes plain `props.links` into MDX. Use public Button with its data
`label` prop for inline action labels. Named paths are configured links;
actual entry translations still use `translationKey` and their own slugs.

Native pages may import `@wpmoo/astro/layouts/SiteLayout.astro` and supply
`title`, resolved `options`, canonical `href`, optional `locale`,
SEO `metadata` and prepared `languageLinks`. The default slot is content;
`header-actions` follows enabled controls. Explicit `metadata={null}`
opts out of SEO emission, as the built-in 404 does. Primitive Layout remains
available for deliberate custom themes.

Breadcrumbs belong to the content heading, not the application Header. Single
and Archive use their prepared placement plan's breadcrumbs by default and
accept an explicit `breadcrumbs` array. A host-authored PageHeader accepts the
same array. The order is title, optional description, breadcrumb, metadata and
actions. A home-only trail is omitted. Replacing the `page-header` slot gives
the host ownership of that whole region, including its breadcrumb.

### Central heading alignment

`parts.pageHeader.alignment` controls the whole heading group: title,
description, breadcrumb, metadata and actions. Values are `start`
(the common default), `center` and `end`. Single and Archive
have no separate hardcoded alignment. Reading-column width and prose alignment
remain independent. The built-in 404 explicitly retains its centered recovery
heading through this same preference.

**Current RTL limitation:** the installed Bootstrap text utilities map `start`
to physical left and `end` to physical right. Logical RTL text alignment is
not yet certified: three RTL browser assertions currently fail. The maintainer
declined adding PageHeader-specific logical-alignment CSS for now. Do not hide
that gap by weakening those assertions or adding a JavaScript/inline-style
workaround. The central preference and override precedence work independently
of this pending rendering limitation.

Use the existing preference layers; no separate Page/Post setting is needed:

```js
defineSite({
  defaults: {
    parts: { pageHeader: { alignment: "start" } },
  },
  types: {
    page: {
      parts: { pageHeader: { alignment: "start" } },
    },
    post: {
      views: {
        single: { parts: { pageHeader: { alignment: "center" } } },
        archive: { parts: { pageHeader: { alignment: "start" } } },
      },
    },
  },
});
```

The order remains site defaults → locale → type → view → authored entry.
An individual Markdown/MDX/JSON entry can select another alignment without
affecting other entries or archives:

```yaml
options:
  parts:
    pageHeader:
      alignment: end
```

Host-authored routes pass resolved `parts` into PageHeader/Single/Archive,
as with the other preferences. A custom `page-header` slot owns its own
composition; use PageHeader with those same resolved parts to inherit alignment.

**Unpublished heading migration:** pass breadcrumbs to Single, Archive or
PageHeader rather than Header/SiteLayout. Move `parts.header.breadcrumbLabel`
and `parts.header.breadcrumbUtilities` to `parts.pageHeader`. Header now composes
only its trigger, optional host content and actions; its default main row does
not wrap. The compact table-of-contents row remains independent. The default
404 keeps its accepted centered recovery content without an extra breadcrumb.

## Ready blocks

`components` provides generic primitives; `blocks` provides ready compositions.
Each block keeps its component and helper in a named source directory, such as
`src/blocks/language-switcher/` or `src/blocks/theme-toggle/`.
Import only the block you use. Locale and translation URL logic remains in
`@wpmoo/astro/i18n`; blocks do not automatically appear in primitive Layout. The default site
opts into them through `site.presentation`.

```astro
---
import LanguageSwitcher from "@wpmoo/astro/blocks/LanguageSwitcher.astro";
---

<LanguageSwitcher
  links={languageLinks}
  currentLocale={routeLocale}
  label="Language"
  menuLabel="Select language"
  languageNames={{ en: "English", de: "Deutsch" }}
/>
```

Pass canonical links from `getLanguageLinks()` for published content or your
archive/taxonomy alternate projection. The supplied hrefs are preserved, so
translated slugs, a configured main language, base paths and slash policy stay
owned by the existing route producers. No missing translation is invented.
Empty and single-language lists render no selector; invalid data still fails
validation. Language labels use their native names unless overridden.

The default trigger combines the Languages icon and the translated `label`.
Below Bootstrap's 768px `md` breakpoint only the icon is visible, while the
accessible name remains. Set `labelVisibility="visible"` to keep text or
`"hidden"` for an icon at every width. The default Button variant is `outline`,
size `sm` and menu alignment `end`; these props and utility `class` are
customizable. The optional `menuLabel` adds a heading and divider.

This server-rendered block uses the normal Moo Layout/Bootstrap runtime with
no new hydration or CSS. Bootstrap handles click, Arrow keys and Escape.
Language choices are links with `lang`, `hreflang` and current-state semantics;
the URL determines the selected language. The repository-only
`/preview/blocks/language-switcher` example shows all three label modes.

### Theme toggle

```astro
---
import ThemeToggle from "@wpmoo/astro/blocks/ThemeToggle.astro";
---

<ThemeToggle
  theme="light"
  lightLabel="Switch to light mode"
  darkLabel="Switch to dark mode"
/>
```

Use this optional block inside Moo Layout. Its default `ghost`/`icon` Button
and Bootstrap `rounded-circle` utility show the current sun or moon icon.
Pass the Layout's resolved `theme` for the initial server output and translate
both action labels. `variant`, `size` and utility `class` remain customizable.
The block synchronizes with the owner's restored theme when its script loads.

Clicking changes the nearest Moo theme owner and updates its controls. It
preserves the existing `moo:theme` preference for a complete document owner;
embedded owners persist only with an explicit `data-moo-theme-key`.
Denied storage still allows an in-page change. The block adds no stylesheet
and never places theme state on `html` or `body`.

### Video dialog

```astro
---
import VideoDialog from "@wpmoo/astro/blocks/VideoDialog.astro";
import VideoPlay from "@wpmoo/astro/blocks/VideoPlay.astro";
---

<VideoPlay dialogId="film" ariaLabel="Watch the film" class="d-none d-lg-inline-flex" />
<VideoPlay dialogId="film" label="Watch the film" class="d-lg-none" />
<VideoDialog id="film" title="Our film" src="https://www.youtube-nocookie.com/embed/M7lc1UVf-VE" />
```

The Astro side of the Core "Video Dialog" block: Button and Dialog markup with
Bootstrap utilities. `VideoPlay` without `label` is the round button in a
translucent ring; with `label` it is a compact pill for narrow screens.
`iconClass` (default `text-primary`) colours the triangle. The ring uses the
Core `animate-breathe` utility, which runs only for visitors who allow motion.

`VideoDialog` keeps the address in `data-video-src`: the frame loads only when
the dialog is shown and is unloaded when it hides, which also stops playback.
`src` must be an absolute https address; prefer privacy-enhanced hosts such as
`www.youtube-nocookie.com`. Dialog gains `bodyClass`, as Core's
`dialog_body(extra_class)`, so the video can sit edge to edge.

### Carousel

```astro
---
import Carousel from "@wpmoo/astro/blocks/Carousel.astro";
import pupils from "../assets/pupils.jpg";
import garden from "../assets/garden.jpg";
---

<Carousel
  id="campus-hero"
  label="Schulleben"
  slides={[
    { image: pupils, alt: "Kinder lesen gemeinsam", caption: "Gemeinsam lernen." },
    { image: garden, alt: "Schulgarten im Frühling", caption: "Draußen entdecken." },
  ]}
  labels={{ previous: "Vorheriges Bild", next: "Nächstes Bild", slide: "Bild {current} von {total}" }}
/>
```

A slide sequence on Bootstrap's native Carousel, whose styles ship in the
Core stylesheet. `slides` are `{ image, alt, caption?, width?, height? }`:
`image` is an `ImageMetadata`, which `astro:assets` resizes into a `srcset`,
or a string address used as given, which then needs `width` and `height`.
`id` and the translated accessible `label` are required.

- By default it never cycles on its own (`data-bs-ride="false"`,
  `data-bs-interval="false"`). Visitors move with the outline Previous and
  Next Buttons, the Bootstrap indicators on the photo's lower edge, arrow
  keys while a control has focus, or a swipe. The block starts its Carousel
  when the page loads, so keys and swipe work before the first click.
- `autoplay`: milliseconds between slides (at least 1000; `0`, the default,
  is off), for example `autoplay={6000}` beside a fixed hero text. The block
  then shows a Pause Button between Previous and Next, which turns into
  Play. The cycle holds while the pointer is over the carousel, stops when
  the visitor navigates (a Button, a key, a swipe) or keyboard focus enters
  it, until Play is pressed, and does not start for visitors who ask for
  reduced motion. `pauseControl={false}` drops the Pause/Play Button; then
  that navigation is the only way to stop the cycle, which falls short of
  an explicit pause control (WCAG 2.2.2), so use it only where that trade
  is accepted. While it cycles the live region is
  off, so screen readers are not interrupted by each slide.
- The caption is plain text below the photo, not over it, and changes with
  the slide in a polite live region. Without captions the slides themselves
  are the live region. A single slide shows no controls.
- The first photo loads eagerly with `fetchpriority="high"`, so the block can
  be a page hero; the others load lazily, each together with its neighbours
  just before it comes into view.
- `controls`: `below` (default; outline Buttons beside the caption) or
  `inside` (round light Buttons together in the photo's lower end corner,
  the right in a left-to-right page). `indicators`: `false` hides
  Bootstrap's indicator bars; keep them off with `inside` on a narrow photo
  so the two do not meet.
- `controlSize`: `default` (Moo's icon Button) or `lg` (its large icon
  size), a bigger touch target, for example on a phone hero.
- `ratio`: `16x9` (default), `21x9`, `3x2`, `4x3` or `1x1`, or the portrait
  frames `4x5` and `3x4`, which Core has no class for and which use
  Bootstrap's documented `--bs-aspect-ratio` on the `.ratio` frame; photos
  are cropped to fill the frame. `transition`: `fade` (default, the same in both
  directions) or `slide`. `sizes`: the photos' `sizes` when the block is
  narrower than the viewport (default `100vw`). `dir`: pass the Layout's
  `rtl` so the chevrons point the right way. `labels`: `previous`, `next` and
  `slide` (`"Slide {current} of {total}"`, the name of each slide and its
  indicator), `play` and `pause`; English defaults. `class`: utility classes on the carousel.
- Bootstrap's transitions stop for visitors who ask for reduced motion, and
  its keyboard handling follows the document direction. The indicators are
  white over the photo in both colour modes; Core has no indicator colour
  for a page background, so they stay on the photo.

The block adds no stylesheet. The repository-only `/preview/blocks/carousel`
example shows a two-column hero whose `4x5` portrait photo cycles on its
own with Previous, Pause and Next in the photo's corner and no indicators, a wide carousel with captions, a German `21x9` slide sequence and a
single slide.

### Image gallery

```astro
---
import { getEntry } from "astro:content";
import ImageGallery from "@wpmoo/astro/blocks/ImageGallery.astro";

const post = await getEntry("posts", "sports-day");
const { gallery } = post.data; // gallery: { layout, limit, images: [{ src: image(), alt }] }
---

<ImageGallery
  id="sports-day-photos"
  images={gallery.images}
  layout={gallery.layout ?? "justified"}
  limit={gallery.limit ?? 9}
  labels={{
    title: "Fotos",
    strip: "Fotos, seitlich scrollen",
    close: "Schließen",
    previous: "Zurück",
    next: "Weiter",
    play: "Diashow starten",
    pause: "Diashow anhalten",
    progress: "Zeit bis zum nächsten Foto",
    fullscreen: "Vollbild",
    exitFullscreen: "Vollbild beenden",
    counter: "{current} von {total}",
    photo: "Foto {current} von {total}",
    showAll: "Alle {total} Fotos anzeigen",
  }}
/>
```

The Astro side of the Core "Image Gallery" block. `images` are
`{ src, alt, width?, height?, caption?, credit? }`: `src` is an
`ImageMetadata` (an imported file or a content-collection `image()`), which
`astro:assets` resizes into a thumbnail `srcset` for the layout and a large
`srcset` for the lightbox, or a string address used as given, which then
needs `width` and `height`. `caption` titles the photo in the lightbox
(default `alt`) and `credit` adds a muted line under it. A photo with empty
`alt` names its link and lightbox title by its place, through
`labels.photo` ("Photo {current} of {total}", German "Foto {current} von
{total}").

- `layout`: `grid` (default; equal tiles cropped to `ratio` `1x1`, `4x3` or
  `3x2`), `justified` (rows of one height, uncropped, in reading order; the
  last row keeps its natural size), `masonry` (uncropped columns; the
  lightbox still follows the list order) or `featured` (the first photo
  large, the rest as tiles) or `strip` (one row at the photos' own shape and
  one height that scrolls sideways with a gentle snap; the next photo always
  peeks in, the row is one named focusable region, and `limit` does not
  apply). `stripUntil` (`sm` to `xxl`) keeps the strip below that breakpoint
  and justified rows from it up; `stripBleed` runs the strip to the screen
  edges through the content gutter (`--moo-gallery-strip-bleed`).
- `transition`: `fade` (default; a cross-fade through the stage colour) or
  `slide`.
- `sizes`: the thumbnails' `sizes` attribute when the gallery sits in a
  narrower column than the viewport, for example
  `"(min-width: 992px) 22vw, 50vw"`; by default it follows the columns over
  the full viewport.
- `columns`: tiles or masonry columns per breakpoint, 1 to 4, for example
  `{ xs: 2, md: 3 }` (default). `gap`: spacer 0 to 5 (default 2).
- `limit`: thumbnails shown before a "show all" button that opens the
  lightbox (default 9); `"all"` shows every thumbnail.
- `labels`: every visible and accessible text; English defaults.

Every thumbnail links to its large image, so the gallery works without
JavaScript. With JavaScript the lightbox, a Dialog in the page colour mode
that fills the screen below the `lg` breakpoint, opens at the clicked photo
with a counter, ghost full-screen and close buttons, the caption and credit,
Previous, Next, arrow keys and swipe, and a slideshow whose faint Progress
line runs along the stage's bottom edge (`--moo-gallery-progress-height`,
`--moo-gallery-progress-opacity`). Only the current photo and its neighbours load, and none
before the lightbox opens.

The lightbox behaviour is the Core public module
`@wpmoo/ui/image-gallery.js`, imported through a typed re-export because
Core ships no type declarations, and the gallery rules (`.ratio-3x2`,
`.columns-*`, `.gallery-justified`, `.gallery-stage`, `.gallery-strip*`,
`.gallery-progress`) come from the Core stylesheet; the SDK keeps no copy
of either. Core scopes the `.gallery-*` rules to the `.moo-ui` document
owner, which `Layout` and `SiteLayout` provide. Dialog gains `fullscreenDown` and a `content` slot that lays out the
whole dialog, as Core's `dialog()` caller. The Layout moves a dialog that
opens inside the page content, and its backdrop, to the document owner, so
the scroll-fade mask of `main` cannot keep it under the backdrop.

### Term links

```js
moo({
  site,
  plugins,
  termLinks: [
    {
      terms: ["Leibniz-Zentrum Allgemeine Sprachwissenschaft", "ZAS"],
      href: "/partners/leibniz-zas/",
      source: new URL("./src/content/partners/leibniz-zas.md", import.meta.url),
    },
    {
      terms: ["Grundschule"],
      href: "/de/grundschule/",
      include: ["src/content/**/de/**"],
    },
  ],
});
```

`termLinks` turns the first mention of a named thing in Markdown content into
a link to its page, for partners, schools or programmes that many texts
mention. Each entry lists its spellings as whole-word, case-sensitive
`terms`; only the earliest of them is linked, once per document, and a
longer term wins where two start at the same place. Headings, code, images,
raw HTML and existing links are left alone, and the document named by
`source` (a file URL or a path relative to the project root) never links to
itself. A target the document already links by hand anywhere in its Markdown,
as a link, reference definition, bare address or raw HTML `href`, is not
linked again; the comparison ignores the query, fragment and trailing slash,
and reads an address on the configured `site` as its path. `include` limits an
entry to documents whose root-relative path matches one of its globs (`**`
spans folders, `*` and `?` stay within one), for example one language folder;
a document without a path is then left out. `href` must be a site path or an
https address; a term may belong to only one entry. The option joins the configured Markdown processor, as an
mdast plugin for Sätteri (Astro's default) or a remark plugin for
`unified()`, so it applies to content collections and Markdown pages alike;
another processor fails with a clear error, and plain frontmatter fields stay
text.

### Quiz

````md
```quiz title="Bootstrap basics"
## Which class makes a primary button?

- [x] `.btn-primary`
  > Bootstrap's contextual button class.
- [ ] `.button-primary`

Moo UI keeps Bootstrap's own class names.

## Which photo shows sand dunes?

![Landscape photo](/images/quiz/ridge.webp)

- [ ] ![](/images/quiz/lake.webp) Misty lake
- [x] ![](/images/quiz/dunes.webp) Dunes
```
````

`moo({ quiz: true })` turns every `quiz` fence in Markdown and MDX content
into a self-check Quiz block. Each `##` heading is a question and its task
list the choices: one checked item makes a radio question, two or more a
checkbox question. A `>` quote under a choice explains it; paragraphs or lists
after the choices explain the question and appear in the correct or incorrect
message. A choice may start with an image, shown in the Core choice card's
square frame; a paragraph holding only an image under the heading shows a
question photo, whole, in a 16:9 frame. Image paths are site paths
(`/images/…`, served from `public/`; the SDK adds the site's `base`) or
http(s) addresses; an image's alt text
is read with its choice or question, so leave it empty for a decorative photo
and do not let it give the answer away. All questions stay on one page; each
has its own Check answer button, and the score appears once every question is
checked. Nothing is stored, and the correct answers are in the page, so use it
for practice, not for exams.

The fence's `title="…"` sets a heading and `lang="…"` its interface language;
otherwise the page frontmatter's `locale` or `lang`, then the site default,
apply (English and German are built in). The option needs Astro's Sätteri
Markdown processor and the `satteri` package, an optional peer loaded only
when `quiz` is on, and fails with a clear error under `unified()`; a malformed quiz fails the build and names the file. The block's
script loads only on pages that contain a quiz. Pages that compose in Astro
can use `@wpmoo/astro/blocks/Quiz.astro` with `questions` props instead; both
render the same markup.

Choices use the Core choice card's medium title weight. A site that prefers
regular-weight choices sets it in its own stylesheet, for quizzes only:

```css
[data-moo-quiz] .form-check-card-title {
  font-weight: var(--bs-body-font-weight);
}
```

## Content placements, drawer and aside

Declare a reusable block once in the integration, then select where it appears.
The default site renders those positions without copied templates or page routes.
Blocks, navigation and the content aside are independent options.

```js
const site = defineSite({
  brand: "My studio",
  defaults: {
    lang: "en",
    pageWidth: "xl",
    headerWidth: "xl",
    parts: { content: { utilities: ["mx-auto", "py-4", "px-3"] } },
    sidebar: { mode: "drawer", side: "left" },
    aside: { side: "right", columns: 3, breakpoint: "xl", sticky: true },
  },
});

moo({
  site,
  blocks: {
    notice: { collection: "block", translationKey: "site-notice" },
    promotion: {
      component: new URL("./src/components/Promotion.astro", import.meta.url),
    },
  },
  placements: [
    {
      id: "toc",
      block: "toc",
      at: "aside.content",
      include: { views: ["single"] },
    },
    {
      id: "notice",
      block: "notice",
      at: "entry.after-content",
      include: { types: ["post"], locales: ["en", "de"] },
      exclude: { translationKeys: ["announcement"] },
    },
  ],
});
```

The app Sidebar remains the default when `sidebar` has no `mode`.
`mode: "drawer"` uses the public Sidebar with native Offcanvas navigation, opened by the
header toggle. Drawer input accepts only `mode` and physical `side`; app-only
rail, collapsible and default-open settings do not carry across mode changes.
`sidebar: null` removes either navigation presentation. Header controls and
the content aside remain available.

`sidebar: { mode: "header", breakpoint: "xl" }` selects horizontal Header
navigation above the configured Bootstrap breakpoint and the same Sidebar
drawer below it. `breakpoint` accepts `lg`, `xl` (default), or `xxl`; drawer
`side` configures the LTR edge and mirrors in RTL for this mode. Both views use the same prepared navigation groups,
localized labels, canonical links and active-page state. The Header composes
public Navigation and DropdownMenu components without custom CSS; Button is
reserved for actual controls such as opening the mobile drawer.
If the selected Header rail is too narrow for its actual brand/menu/controls,
it keeps the drawer trigger instead of clipping or truncating menu links.
Resizing an open mobile drawer into a fitting desktop Header closes the native
Offcanvas and moves focus to the brand. Existing app Sidebar, always-drawer and
`sidebar: null` choices remain unchanged; content aside/TOC is independent.

Header page items and the brand are native anchors, without `role="button"` or
Button press motion. `Navigation style="navbar"` uses Bootstrap's shipped text
navigation colors: quieter at rest and more prominent on hover/focus. Addressless
submenu groups remain native buttons using DropdownMenu's
`triggerPresentation="nav-link"`, so keyboard opening/closing still works, but
they use the same unboxed text presentation and have no Button press motion.
Other DropdownMenu callers retain the default Button trigger presentation.

### Native reusable content

Add a native collection to the host's `src/content.config.ts`. Import the schema
through the Node-safe subpath, which does not load server-only placements:

```ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { contentBlockSchema } from "@wpmoo/astro/placements/content";

const block = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./src/content/block",
    retainBody: true,
  }),
  schema: contentBlockSchema,
});
export const collections = { block /* plus the site's existing collections */ };
```

For example, `src/content/block/en/site-notice.md` contains:

```md
---
translationKey: site-notice
locale: en
status: publish
---

## A reusable notice

This content appears at the configured position.
```

Native Markdown and optional host MDX rendering own the body and assets.
Block entries have no site routes, metadata or layout options. `status` defaults
to `draft`; only published content in the current locale appears. A missing
published translation is omitted rather than replaced with another language.
Unknown collections, missing translation keys and duplicate key/locale pairs
are configuration errors. Markdown alone needs no MDX integration.

Each rendered occurrence gets an `instanceId`. Native block heading IDs and
their local heading links are namespaced automatically. Custom Astro/MDX
widgets use `props.instanceId` for their own DOM IDs. They also receive readonly
`props.context` and canonical `props.links`; these names cannot be overridden
by placement `props`. Component URLs are imported through Astro/Vite, never
by the Node configuration loader.

### Positions and display rules

| Region        | Positions                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------- |
| Shell         | `header.before`, `header.after`, `content.before`, `content.after`, `footer.before`, `footer.after` |
| Single entry  | `entry.before-content`, `entry.after-content`, `entry.taxonomies`                                   |
| Archive       | `archive.before-list`, `archive.after-list`                                                         |
| Content aside | `aside.content`                                                                                     |

Positions without matching content emit nothing. `order` defaults to `10`;
equal values retain declaration order. `include` and `exclude` support `views`,
`types`, `locales`, native `entries`, stable `translationKeys`, and assigned
`terms: { category: ["guides"] }`. Values within a dimension are alternatives;
different dimensions must all match. Exclusions win. Unknown references fail
validation. Entry conditions inspect assigned terms; taxonomy archive
conditions inspect the current taxonomy/term. Canonical paths come from the
existing native route producers, including translated slugs and base paths.

The built-in `entry-taxonomies` block supplies assigned term links. A custom
placement can use `mode: "replace"` only at `entry.taxonomies`. Replacement
takes effect after content selection: a draft or missing translation retains
the default term links. Two resolved replacements for one page are an error.
`toc` accepts `label` and `depths`; `entry-taxonomies` accepts `label`.

### Content aside and table of contents

`aside` accepts physical `side: "left" | "right"`, `columns: 2..6`,
`breakpoint: "md" | "lg" | "xl" | "xxl"` (default `"xl"`), optional `sticky` or `stickyLast`, `gap: 0..5` (default `5`),
and `mobile`:

- `collapse-before`: one accessible disclosure before content.
- `stack-after` (default): the same aside body follows content below the breakpoint.
- `hidden`: the aside is visible only from the selected breakpoint.

`sticky: true` pins the whole aside. `stickyLast: N` (default `0`) instead pins
only the last `N` rendered children of the aside as one group while the main
column scrolls; the children above it scroll away as usual. The two options
cannot be combined. From the aside breakpoint, on viewports at least `48rem`
tall, the aside stretches to the row height and the group sticks
`var(--moo-content-aside-pin-top, 1.5rem)` below the top of the scroll area;
set that property to clear a pinned header. Below the breakpoint, or on shorter
viewports, nothing is pinned, and the order and the `mobile` mode are
unchanged. Scripts, styles and other box-less children are not counted. If
the rendered aside HTML cannot be split safely (unbalanced tags), it renders
unchanged without pinning. The pinned group is a `div` with the aside's own
`gap`, so wrapping the boxes yourself is not needed.

```js
aside: { side: "right", columns: 4, breakpoint: "lg", stickyLast: 2 },
```

An empty rendered aside reserves no column. `aside: null` disables the frame's
aside for that page. RTL keeps the requested physical desktop side. TOC uses
native headings from the current entry, in authored order; its default depths
are h2/h3. Layout initializes the shared Core tracker; there is no extra heading
scanner. Entries without matching headings emit no TOC.

Single and Archive content columns share the available rail's logical start
edge, including when no aside is rendered (left in LTR, right in RTL). The
responsive reading width is unchanged; a missing TOC does not silently center
the Single column or reserve an empty aside. The application navigation drawer,
content aside and heading-text alignment are independent preferences. The
intentional centered404 recovery view remains separate.

Each default aside placement is rendered in its own `section.aside-section`.
An inner Bootstrap flex column spaces these sections with `gap-5`; set
`defaults.aside.gap: 2` for `gap-2`, or override `aside.gap` for a content type,
view or entry. Empty blocks emit no section. The desktop TOC's entire section
is hidden on narrow screens, so it leaves no gap before the remaining blocks.
An explicit custom `aside` slot retains ownership of its section markup.

With the default `stack-after` policy, the compact TOC is a Header-owned reading
bar below the aside breakpoint, following Core1.4.0's catalog recipe. It starts
hidden and inert, fades in after the reader scrolls into the content, and hides
again near the top. It stays in the Header's normal layout flow, below the main
controls: Header height includes the bar and main begins beneath it. The main
scroll-fade remains visible at its own top edge rather than being covered by an
overlay. Above the selected breakpoint the normal aside
list remains authoritative. Compact triggers use the public ghost button and
Bootstrap background utilities; no theme-specific CSS is required. Section
navigation uses the actual main scroll boundary, with Core's activation offset
remaining zero because there is no overlay. It preserves
native fragments, keyboard selection and responsive changes. The Header still
contains no content breadcrumb.

The default main scroll container includes Core's `scroll-smooth` utility.
TOC clicks keep native fragments and browser history, with immediate scrolling
when the visitor prefers reduced motion. To disable animation for a project,
set `parts.content.scrollUtilities` to `['scroll-fade-y']`.

For a custom theme, `layouts/ContentFrame.astro` supplies this frame around its
default and `aside` slots; pure `blocks/TableOfContents.astro` accepts native
`headings`, optional `depths` and a translated `label`.

The accepted starter foundation has compiled regression checks for matching
`container-xl` regions, separate drawer taxonomy groups, and Header-owned compact
TOC markup. Run against a built, directly consuming starter:

```sh
python3 tests/test_placements_acceptance.py /absolute/starter/dist
node scripts/verify_placements_starter.mjs /absolute/starter/dist
```

These checks preserve semantic markup and public utility contracts. Browser
inspection remains necessary for geometry, focus and interactive state.

### Custom themes and native pages

Built-in routes prepare one explicit plan and pass it through SiteLayout and
the view. A native route can call `preparePlacements({ href, locale, view:
"native", title, headings })` from `@wpmoo/astro/placements` and pass the result
as `plan` to SiteLayout. Low-level Layout remains collection-free; opt into a
position with `placements/Placement.astro` and `{ plan, at }` when composing a
custom shell. The preparation facade is server-only.

Existing explicit view slots retain ownership of their region. `aside`,
`taxonomies`, `before-content`, `after-content`, `before-list` and `after-list`
can replace the corresponding central rendering for that view. The SDK does
not clone the page body or the aside for mobile and desktop.

## Install and compose a page

Use Node.js `22.23.4` or newer and the certified Astro `7.5.1`.

Install the SDK and its supported peer in an Astro application.

```bash
npm install @wpmoo/astro astro@7.5.1
```

To test a specific build before release, install its exact archive.

```bash
npm install /absolute/path/wpmoo-astro-0.3.0.tgz astro@7.5.1
```

Use a separate application and its own committed lockfile. No demo content,
host content config, host pages or CMS is installed with the package.

The package pins `@wpmoo/ui` to `2.5.0` and Bootstrap to `5.3.8`. Chart.js is an optional peer: hosts that render `Chart` install `chart.js` (`>=4.6.1 <5`) themselves, and other hosts never load it. The application supplies the certified `astro@7.5.1` peer; the adapter's development checks use that same version. MDX is an explicit host opt-in and is absent from the MD-only consumer. Layout imports the canonical Moo CSS and places the published state script at the document owner and Sidebar wrapper before their visible branches render. Astro owns routes, page content, and host state.

Core's auto-hiding `OverlayScrollbar` is enabled by default. Set
`defaults: { overlayScrollbar: false }` in `defineSite` to disable that control.
The main-content scroll root then uses its native scrollbar. Locale, type,
Single/Archive and entry options can override
the same boolean; primitive Layout also accepts `overlayScrollbar={false}`.
The adapter selects the actual main/document scroll owner on responsive changes
and disposes the Core instance before Astro page swaps. It adds no custom CSS
and retains Core's keyboard, forced-colors, print and horizontal-overflow fallback.
Default content scroll utilities are `['scroll-fade-y', 'scroll-smooth']`;
an explicitly configured `no-scrollbar` remains an independent opt-in.

Known Core1.4.3 intake limitation, retained in1.5.0: the published state script independently
hides the document-native scrollbar. When a narrow `contained` layout scrolls
the document rather than main, `overlayScrollbar: false` removes the overlay
control but does not restore the document-native indicator. Scrolling still
works. Restoring the previous native-indicator opt-out requires a shared Core
contract decision; no Astro-only workaround is included in this candidate.

Local checks use the approved exact development pins `@astrojs/check@0.9.10` and `typescript@6.0.3`. Run `npm run check` for the real Astro checker and `npm run build` for compilation. Each independent consumer has its own strict TypeScript configuration and checks its public imports before building. The local `@astrojs/mdx@8.2.0` development pin prepares the separate MDX certification; it is not installed by consumers of this package.

```astro
---
import Layout from "@wpmoo/astro/Layout.astro";
import Sidebar from "@wpmoo/astro/components/Sidebar.astro";
import Button from "@wpmoo/astro/components/Button.astro";

const groups = [
  {
    label: "Workspace",
    items: [{ title: "Overview", href: "/", icon: "panel-left", active: true }],
  },
];
---

<Layout
  title="Dashboard"
  sidebar
  theme="dark"
  sidebarKey="dashboard"
  sidebarId="dashboard-sidebar"
>
  <Sidebar
    slot="sidebar"
    id="dashboard-sidebar"
    brand="Moo UI"
    groups={groups}
  />
  <h1>Dashboard</h1>
  <Button href="/settings">Settings</Button>
</Layout>
```

Omit `sidebar` and the Sidebar slot for a page without a Sidebar. When `sidebar` is present, the slot is required and its `id` must match `sidebarId`. Layout supports the registered `shellMode`, `pageWidth`, `headerWidth`, `footerWidth`, `theme`, and `dir` values. `headerOverlay: true` (document shell mode only, usually as a page option for a home route) renders the header as a transparent dark Moo owner over the first section, so a full-bleed hero starts at the top edge; the theme's first section must leave room for the header. `footerWidth` defaults to `null`, which follows `pageWidth`; a theme may select `'fluid'` or another registered width. `header.before`/`header.after` placements render inside the header container and `footer.before`/`footer.after` placements inside the footer container; an empty location renders no wrapper. `shellMode: 'document'` is for websites: the document scrolls, `main` does not, and the footer follows the content (Core `docs/contracts/DOCUMENT_SHELL.md`). It requires header or drawer navigation, or none; an app Sidebar is rejected. In this mode Layout omits `content.scrollUtilities`, because `main` is not a scroll container. It also centers the content rail by rendering the default `mx-0` content utility as `mx-auto`, and gives the header and footer containers the content rail's horizontal `px-*` utilities so their text aligns with the content. It needs a Core release that includes the mode; until then a theme must carry the same two Core rules. Use its `header` and `footer` slots for page regions. SiteLayout also accepts a `footer` slot: when a theme supplies it, the slot replaces the SDK footer content inside the `<footer>` landmark, without the brand link, footer utilities or container, so a theme can render a full-width footer; `footer.before`/`footer.after` placements still render around it. A `head` slot, also forwarded by SiteLayout, appends theme markup to `<head>` after the SDK metadata, for example Astro's `<Font cssVariable="…" preload />` so self-hosted fonts preload with size-matched fallbacks. `Sidebar` contributes the direct `<aside>` branch, while Layout supplies the app wrapper, Page rail, trigger, and initialization.

Layout also supplies a Moo Button link to `#main-content`, hidden until keyboard focus by Bootstrap's registered `visually-hidden-focusable` helper. Its nonempty `skipText` resolves in this order: the `skipText` prop, then a host `parts.header.skipLabel` (page, type, `site.locales[locale]`, `site.defaults`), then built-in copy chosen by the page `lang` on its primary subtag: `en` "Skip to main content", `de` "Zum Hauptinhalt springen" (so `de-DE` is German); any other language falls back to English. The resolved `parts.header.skipLabel` is absent unless the host set it, so an explicit English host value still stays English on German pages. The link provides direct keyboard access to the main region and preserves Bootstrap's reverse-Tab loop when a mobile Sidebar is open.

RC9 forced the `contained` Sidebar into document flow below 992 px. That rejected long-navigation result remains historical evidence. The RC10 artifact removes the Core override; the adapter consumes its published CSS and Sidebar runtime directly, without a local CSS override or replacement controller. The current mobile behavior is verified separately from desktop containment.

The Page main rail exposes `data-page-container`. Bootstrap rows can opt into Moo's available-width grid with `data-layout="page-grid"`, a base `col-N` on each direct item, and registered `data-page-col-lg`, `data-page-show-from`, or `data-page-hide-from` attributes. The published CSS handles the expanded, collapsed, overlay, and absent Sidebar states. The local `apps/demo/pages/index.astro` demonstrates this composition; it is not part of the package.

The running demo exposes `/preview/single` and `/preview/archive` through its
shared Sidebar. Only explicitly Sidebarless examples opt out. Both routes
compose public includes and generic views; the preview pages are excluded
from the package archive.

## Native 404

Register `moo()` to receive the default native 404, including configured locale
errors. It also works with `moo({ plugins: [] })` without content collections.
Partial `notFound.messages` dictionaries replace individual English/German
defaults; missing fields fall back to the main language, then English.

For a theme override, select `notFound: { routeOwner: "host" }` and provide each
required native `404.astro`. Use `getNotFoundOptions(Astro.currentLocale)` from
`@wpmoo/astro/not-found`, the public `views/NotFound.astro` and Layout with
`metadata={null}`. The view exposes `page-header` and `actions` slots and inherits
shared Page single preferences. A static host must serve the generated error
document with HTTP 404 and configure locale error selection separately.

## Public files and behavior

Each wrapper has a direct public entrypoint such as `@wpmoo/astro/components/Button.astro`. Import only published subpaths from another application.

`Empty.astro` uses Core's dashed empty-state surface, typography and spacing.
Supply a nonblank `title`, `description`, or both. Its optional `icon` and
`action` slots accept host-owned Astro content; `class` accepts extra utilities.
Plain title and description values are escaped.
Decorative SVG icons in the `icon` slot use `data-icon="inline-start"` and
`aria-hidden="true"`, matching the public Core icon sizing contract.

```astro
---
import Empty from "@wpmoo/astro/components/Empty.astro";
import Button from "@wpmoo/astro/components/Button.astro";
---
<Empty title="No items yet" description="Create your first item to get started.">
  <Button slot="action" label="Create item" />
</Empty>
```

`Tabs.astro` defaults to `height="stable"`, reserving space for its tallest
panel. Set `height="content"` to follow the selected panel's height. Switching
keeps the inactive panel's DOM and form values. Other height values are rejected.
`Alert.astro` accepts a title, a description, or both; omitting a title produces
no empty heading. An alert with only blank text is rejected.

`CheckboxGroup.astro` renders a `fieldset.checkbox-group` of native
checkboxes for one question that accepts several answers. With
`variant="cards"` each item is a Core choice card (`.form-check-card`, title
and optional `.form-text` description) whose leading control is a checkbox,
so several cards can be selected. An item `name` replaces the group `name` for
forms that submit one field per option; there is no `required` prop, because
HTML `required` on a checkbox demands that one box.

```astro
---
import CheckboxGroup from "@wpmoo/astro/components/CheckboxGroup.astro";
---
<CheckboxGroup
  name="support"
  legend="How would you like to support us?"
  variant="cards"
  items={[
    { id: "support_a", name: "support_a", value: "1", label: "Mentoring", description: "Coach a team for one season." },
    { id: "support_b", name: "support_b", value: "1", label: "Jury", description: "Review projects at the final." },
  ]}
/>
```

`ImageNote.astro` puts a photo credit or another short note behind a small "i"
in an image's corner. It renders a closed native `<details>`: hovering,
clicking, tapping or Enter opens the slip, and focus alone does not. Escape and
a tap outside close it, and Core's module keeps the slip inside the viewport.
`label` names the control in the page's language. `placement="end"` moves the
sign from the start corner to the end corner, the right one in left-to-right
text. The default slot replaces `text` for a note with markup, such as a
license link. Place the note in a `.position-relative` box around the image,
beside any link and never inside one, and do not clip that box. A `Card` with
an `image` takes the note in its `image-note` slot.

```astro
---
import Card from "@wpmoo/astro/components/Card.astro";
import ImageNote from "@wpmoo/astro/components/ImageNote.astro";
---
<div class="position-relative">
  <img class="img-fluid" src="/hills.jpg" alt="Green hills" />
  <ImageNote label="Image credit" text="Photo: Example Archive" placement="end" />
</div>

<Card title="Hills" image={{ src: "/hills.jpg", alt: "Green hills" }}>
  <ImageNote slot="image-note" label="Image credit" text="Photo: Example Archive" />
  <a class="stretched-link" href="/hills/">Read more</a>
</Card>
```

`DataTable.astro` composes `Empty.astro` for its empty-result surface. DataTable
owns the live region, filtered/zero-row message, visibility and clear-filters
action. Published Core 1.3.0 supports the shared `.empty-state-*` selectors
and the earlier DataTable-specific selectors. An initially empty table hides
its filter description and action container; filtered results offer Clear
filters. The SDK and independent Starter use the exact published archive.
Earlier Core package records retain their original bytes and dated evidence.
Responsive Bootstrap display utilities belong to the outer layout wrapper;
Core's `hidden` state belongs to the inner `.datatable-frame`.

The local demo at `/preview/components/core-1-2` shows Empty in light/dark and
Arabic/Hebrew RTL contexts, filtered and initially empty DataTables, both tab
heights and an alert without a title.

The following entrypoints let a custom theme use the same shared presentation
and behavior outside Layout:

```astro
---
import "@wpmoo/astro/styles.css";
---

<script>
  import "@wpmoo/astro/runtime/bootstrap.js";
  async function initializeCharts() {
    const roots = document.querySelectorAll(".chart");
    if (!roots.length) return;
    const { default: Chart } = await import("@wpmoo/astro/runtime/chart.js");
    roots.forEach((root) => Chart.getOrCreateInstance(root));
  }
  void initializeCharts();
</script>
```

Each Core component module has its own facade: `runtime/chart.js`, `combobox.js`, `context-menu.js`, `datatable.js`, `datepicker.js`, `floating-panel.js`, `image-gallery.js`, `image-note.js`, `overlay-scrollbar.js`, `password-requirements.js`, `sheet.js` (`initSheets`), `sidebar.js`, `slider.js` and `toc.js`. Import the ones a page uses, so it loads only those components. Layout loads only its Sidebar, Table of Contents and Overlay Scrollbar modules. The aggregate `runtime/moo-ui.js` is built from the same component modules, so its constructors find Layout's instances; import it only on pages that need most components.

The Bootstrap facade exposes the installed Bootstrap ESM namespace to the published Moo Sidebar runtime. The Moo facade offers the published Core aggregate's exports, built from Core's component modules; its optional components are initialized on caller-owned roots. Its declaration covers the shared `getInstance`, `getOrCreateInstance`, construction and disposal lifecycle of the 15 aggregate constructors and the asynchronously loaded Chart constructor. RC10 exposes `loadChart()` (also `MooUI.loadChart()`), with no synchronous aggregate `Chart` export. Repeated loads share the dedicated Chart module's constructor; Chart dependencies load only when requested.

RC10 also exposes `initSheets(root)` through this facade. Call it after the Bootstrap facade is loaded to enable the published Sheet autofocus and open-on-load behavior on that Document or Element. It returns a disposer; the host owns when to initialize and dispose it. Layout does not initialize optional Sheets automatically.

`@wpmoo/astro/config` exports `defineSite`, `resolvePageOptions`, `resolveParts`, `formatDate`, `layoutSchema`, `getEntryClasses`, `getPageClasses`, and `normalizeSlug`. It resolves partial site, content-type, view, and page preferences without loading content or registering routes. For example:

```js
import {
  defineSite,
  normalizeSlug,
  resolvePageOptions,
} from "@wpmoo/astro/config";

const site = defineSite({
  types: { post: { sidebar: {}, views: { single: { sidebar: null } } } },
});
const options = resolvePageOptions(site, "post", "single");
const slug = normalizeSlug("Contact Us", { lang: "en" });
```

Here `options.sidebar` is `null` and `slug` is `"contact-us"`. An omitted Sidebar option defaults to `null`; `sidebar: {}` enables Moo's default Sidebar preferences; `sidebar: null` disables an inherited Sidebar for a type, view, or individual page without erasing its field preferences. A later `sidebar: {}` re-enables those preferences. A route passes `sidebar={options.sidebar !== null}` to Layout and supplies the Sidebar slot only when enabled. The config entrypoint does not activate Page/Post plugins or add routes; the root integration selects those features.

### Theme preferences

One `parts` record supplies shared appearance and display choices. Its precedence is package fallback → `site.defaults` → `site.types[type]` → the selected `views.single`/`views.archive` → the entry's `options` or explicit route override. Known nested fields merge; arrays replace, including `[]`. Omitted/undefined fields inherit. Null is invalid for `parts`; Sidebar null still disables the Sidebar. Inputs are validated and copied; resolved records and arrays are readonly.

```js
const siteInput = {
  defaults: {
    parts: {
      content: { utilities: ["py-3", "py-md-5"] },
      header: { utilities: ["bg-body-tertiary", "border-bottom"] },
      loop: { dateStyle: "long" },
    },
  },
  types: {
    post: {
      views: { single: { parts: { content: { utilities: ["py-2"] } } } },
    },
  },
};
const site = defineSite(siteInput);
```

Use the authored object as `moo({ site: siteInput, plugins: [...] })` input. A single Markdown/MDX entry can replace its inherited content spacing without changing another entry or its archive:

```yaml
options:
  parts:
    content:
      utilities: []
```

**Unpublished metadata migration:** MD, MDX and JSON collection entries use `options`. Rename the former authored `layout` field and any `entry.data.layout` access to `options` and `entry.data.options`. Public `Layout`, `layoutSchema` and `resolvePageOptions` retain their names. The selected official MDX compiler treats truthy `layout` as a component import even in collections. Moo schemas reject that former key with migration guidance; legacy object-valued MDX may fail in the official compiler first. No alias or generated-code workaround is provided.

Layout applies `parts.content.utilities` exactly once, on the existing `data-page-container`. Single, Archive and Loop add no outer page padding. Built-in routes pass resolved parts to the Layout, includes and views. A host-authored route or collection-free composition explicitly passes the same `parts={options.parts}` to its Layout and child includes/views; there is no implicit view context. `resolveParts()` provides the same fallback for standalone components.

| Part             | Options and fallback                                                                                                                                                                                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `content`        | `utilities: ['mx-0', 'py-4', 'py-md-5', 'px-3', 'px-md-5']`; `scrollUtilities: ['scroll-fade-y', 'scroll-smooth']` on the existing main owner                                                                                                         |
| `header`         | Region `utilities: ['bg-body-tertiary']`; `contentUtilities: ['d-flex', 'align-items-center', 'gap-2', 'py-2']` |
| `header.trigger` | Published Button `variant: 'ghost'`, `size: 'icon-sm'`, `icon: 'panel-left'`                                                                                                                                                                         |
| `header` copy    | `toggleLabel`, `navigationLabel`: English fallback; `skipLabel`: no resolved default, Layout uses built-in `en`/`de` copy by page `lang` (English for other languages); explicit host translations win |
| `pageHeader`     | `utilities: ['d-flex', 'flex-column', 'gap-3', 'mb-4']`; `titleUtilities: ['mb-0']`; `descriptionUtilities: []`; `descriptionVariant: 'page-description'` or `'muted'`                                                                               |
| `pageHeader` alignment | `alignment: 'start'` (default), `'center'` or `'end'`; inherited through all existing preference layers |
| `pageHeader` cover | `cover: 'after'` (default) or `'before'`: where Single renders an entry's cover image relative to its page header |
| `pageHeader` breadcrumb | `breadcrumbUtilities: ['mb-0', 'small']`; accessible `breadcrumbLabel: 'Breadcrumb'`, with explicit host translations |
| `loop`           | `utilities: ['list-unstyled', 'mb-0']`; `itemUtilities: ['d-flex', 'flex-column', 'gap-2', 'py-4', 'border-bottom']`; `titleUtilities: ['mb-0']`; `descriptionUtilities: ['text-body-secondary', 'mb-0']`; `emptyUtilities: ['text-body-secondary']` |
| `loop` display   | `titleVariant: 'section-title'` or `'subsection-title'`; `dateStyle: 'iso'` (default), `'short'`, `'medium'`, `'long'`, `'full'`; `emptyText`, `pageEmptyText`, `postEmptyText`, `pageTitle`, `postTitle`                                            |
| `footer`         | `utilities: ['border-top', 'py-3', 'small', 'text-body-secondary']` on the existing region; `linkUtilities: ['text-body-secondary', 'text-decoration-none']` on its fallback link                                                                    |

The public `UtilityToken` type enumerates registered spacing (0–5 and responsive breakpoints), display/flex/alignment, text/background/link color, weight, border and rounded helpers. Custom classes, CSS values, HTML and file paths are rejected. PageHeader has narrower typed bounds because published Moo Typography owns some styles: both description variants fix `text-body-secondary`; `page-description` fixes `mb-0`. `page-title` takes the owner `--moo-heading-font-weight` token (Core 8f2f97c), and an explicit `fw-*` title utility still wins. Incompatible description color and nonzero bottom-margin utilities fail with their `parts.pageHeader` field. Responsive `m`/`my` utilities that change that bottom margin also fail. Alignment, title margins and description top margins remain configurable. An explicit `descriptionVariant: 'muted'` permits other description margins; repeat that variant in a layer that supplies them. Switching back to `page-description` also validates inherited utilities. The current Typography contract has no public prop to replace the fixed description color mapping; this Core capability gap is retained instead of accepting an ineffective override.

Public Typography semantic roles remain unchanged. Full content-region replacement uses the existing `page-header`, `metadata`, `actions`, `loop`, `after-list` and `after-content` slots. This setting does not add a stylesheet or replace a Moo controller.

`formatDate(date, { lang, style, formatter? })` returns display text. Named styles use `Intl.DateTimeFormat` with UTC; `iso` returns `YYYY-MM-DD`. Generic Archive/Loop and Post Single accept display `lang` and a trusted caller `dateFormatter` function. Specialized Page/Post Archive and Loop retain `lang` for canonical URL normalization and add `dateLang` for display (default: `lang`). Built-in Post Archive passes the site's canonical default language to link generation and the resolved Archive language to date display. A view/entry display preference does not change generated route identity. The function receives a Date copy and must return text; Astro escapes that text. The original ISO `datetime`, publication instant and status remain unchanged. Functions are caller code, never frontmatter. Explicit legacy `emptyText`, `titleVariant`, ARIA text or date formatter props take precedence over the corresponding part fallback.

The SDK includes `parts` in normalized output. Existing authored fields retain their meaning. The maintainer accepted the configurable spacing foundation on 2026-10-01; positive browser contracts cover inherited Layout spacing, a Contact-only override and independent heading/item gaps. The 2026-10-05 catalog appearance trial adds the responsive insets and quieter header, list and footer defaults above using existing Moo UI and Bootstrap features. Single and Archive use Moo's registered available-width Page grid: full width on narrow rails, nine columns from the `md` content threshold and eight from `xl`. Layout retains all content insets. Single prose uses Bootstrap `lh-lg` and `text-body-secondary`; dates use muted small text; Loop links use the native Bootstrap underline helpers. The header uses the existing `headerWidth: 'fluid'` option. Sidebar and its include expose the published Core brand subtitle anatomy through `brandSubtitle`; `brandIcon` accepts `blocks` (default), `panel-left`, `layout-grid` or `file-text`. The direct starter supplies translated subtitles and selects dark mode for this comparison. The catalog's Geist font and 15px/1.75 prose require a separate CSS exception; neither is included in this candidate. The maintainer accepted the SDK-owned default site on 2026-10-06, including sidebar, responsive content spacing, term links and header controls; its default contracts now reflect that acceptance. Historical spacing acceptance does not certify this new appearance, a finished theme design or release compatibility.

`@wpmoo/astro/plugins` exports `definePlugin`. Its versioned descriptor records a content type, declared local source, Single route ownership, and optional navigation as validated immutable data. Defining a plugin performs no file load, content query, route injection, or UI initialization. The root `moo()` integration activates the supplied descriptors. Omitting `plugins` selects `page()` plus `post()` and requires both native collections. An explicit list replaces the defaults: `[page()]` needs only Page, `[post()]` needs only Post, and `[]` adds no content routes or collection requirements. `page({ routes: { single: "host" } })` makes the host supply its own `src/pages/[...slug].astro` using the public query and view helpers.

| Host choice                              | Required native collections | Route owner            |
| ---------------------------------------- | --------------------------- | ---------------------- |
| `moo()`                                  | `page` and `post`           | Package defaults       |
| `moo({ plugins: [page()] })`             | `page`                      | Page plugin by default |
| `moo({ plugins: [post()] })`             | `post`                      | Post plugin by default |
| `moo({ plugins: [], taxonomies: [] })`   | None                        | Host only              |
| Component/Layout imports without `moo()` | None                        | Host only              |

Select only the features the application uses. Disabling a plugin stops its
activation; its source remains in the one package archive.

The private demo selects host-owned Page, Post and taxonomy routes, which compose one shared demo Layout and navigation. It enables the Sidebar once in `site.defaults`; Contact and the announcement explicitly opt out with entry `options.sidebar: null`. Other examples inherit that Sidebar, including archives, terms and the native Astro page. These host choices and all demo files stay outside the npm package. The package's default Sidebar remains disabled.

`@wpmoo/astro/content` provides `sourceEntryId`, `jsonEntryId`, and the shared strict `entrySchema`. `@wpmoo/astro/plugins/page` provides the pure `page()` descriptor; its `/content` and `/queries` subpaths provide `pageSchema`, `getPublishedPages()`, and `getPagePaths()`. A Page-only host selects that descriptor in `astro.config.mjs`:

```js
import { defineConfig } from "astro/config";
import moo from "@wpmoo/astro";
import { page } from "@wpmoo/astro/plugins/page";

export default defineConfig({
  site: "https://example.test",
  integrations: [moo({ plugins: [page()] })],
});
```

The host declares its native Astro collection with `defineCollection()` and `glob()`:

```ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { sourceEntryId } from "@wpmoo/astro/content";
import { pageSchema } from "@wpmoo/astro/plugins/page/content";

export const collections = {
  page: defineCollection({
    loader: glob({
      base: new URL("./content/page/", import.meta.url),
      pattern: "**/*.md",
      generateId: sourceEntryId,
    }),
    schema: pageSchema,
  }),
};
```

Page frontmatter requires `title` and `status: publish|draft|pending|future`; `slug`, three authored dates, navigation labels/order, and `options` preferences are optional. Source IDs retain their exact relative `.md` or `.mdx` filenames. The slug controls only the URL. Only published Pages appear in the query results and paths; scheduled Pages reserve their canonical URL. The integration validates source identity and data before rendering. The sections below describe optional shared taxonomy, SEO and native static locales.

### Explicit MDX and native Astro sections

Ordinary content uses Markdown. To enable trusted authored MDX, the host adds
the certified optional integration and declares the format on every selected
Markdown source that may contain MDX:

```bash
npm install @astrojs/mdx@8.2.0
```

```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import moo from "@wpmoo/astro";
import { page } from "@wpmoo/astro/plugins/page";

export default defineConfig({
  site: "https://example.test",
  integrations: [mdx(), moo({ plugins: [page({ formats: ["md", "mdx"] })] })],
});
```

In the Page collection recipe above, use
`pattern: "**/*.{md,mdx}"` while retaining `generateId: sourceEntryId` and
`schema: pageSchema`. Post uses the same format declaration and its own
`postSchema`. Omitting MDX activation for declared MDX source fails the source
integrity check; it does not silently publish only the Markdown subset.

For example, `src/content/page/enhanced.mdx` can import a host component:

```mdx
---
title: Enhanced page
status: publish
slug: enhanced
options:
  parts:
    content:
      utilities: [py-3]
---

import Hero from "../../components/Hero.astro";

<Hero
  title="Reusable host section"
  description="Content selected by the host."
/>

Ordinary prose follows the same Page schema and Layout.
```

That relative import follows the file's actual location; moving multilingual
source into another directory also requires updating its relative imports.
The host owns `src/components/Hero.astro`; the package supplies no Hero or
section-discovery convention. A native route can import that exact component
without becoming a collection entry:

```astro
---
import Layout from "@wpmoo/astro/Layout.astro";
import Hero from "../components/Hero.astro";
import { resolveParts } from "@wpmoo/astro/config";

const parts = resolveParts({ content: { utilities: ["py-3"] } });
---

<Layout
  title="Landing"
  parts={parts}
  pageContext={{ view: "native", key: "landing" }}
>
  <h1>Landing</h1>
  <Hero
    title="Reusable host section"
    description="The same component used in MDX."
  />
</Layout>
```

The Hero in this example renders a section heading below the page's `h1`.
Native routes can instead replace the generic view's `page-header` slot and
select the component's page-heading role explicitly. MDX executes trusted
author imports and expressions; a future content-only editor must treat that
code as read-only unless separately certified. It is not equivalent to plain
Markdown editor input.

### Post content and routes

Posts may optionally declare an authored `cover` image:

```yaml
cover:
  src: /images/article.png
  alt: A concise description of the cover image.
  width: 1200
  height: 675
```

`src` is a public-directory path beginning with `/`, or an absolute HTTPS URL
without credentials. Local public paths receive Astro's host base when rendered.
Alternative text must be nonempty; intrinsic dimensions must be positive integers.
The specialized Post Single and Loop forward this optional image to the generic
views. Images keep their authored aspect ratio and use Astro's native Image
component. Remote optimization remains subject to the host's Astro image policy.
An omitted cover renders no placeholder and reserves no image column.

The editorial layout accepted on 2026-10-18 stacks archive media above its summary until the
Moo Page rail reaches `lg`, then uses five image columns and seven text columns.
The date precedes the linked title and summary. Single places the cover between
its header and content. Explicit per-language cover assignments may share an
asset while retaining translated alternative text; a missing cover does not
fall back to another translation. Generic empty archives compose the public
Empty component with the caller's localized message and `emptyUtilities`;
an explicitly blank message suppresses the visible state. Positive browser
contracts in `tests/test_editorial_acceptance.py` cover the accepted geometry
and media behavior without pixel snapshots.

`@wpmoo/astro/plugins/post` exports `post()`. Its `/content` and `/queries` subpaths export `postSchema`, `getPublishedPosts()` and `getPostPaths({ basePath?, lang? })`. The specialized `/views/Single.astro`, `/views/Archive.astro` and `/views/Loop.astro` accept supplied native Post entries and forward the generic named slots; they add no queries or document owner. The default mount is `/posts` with the label `Posts`. A different label leaves type, collection and source identity as `post`; a mount change changes public URLs and creates no automatic redirects.

For example, add Post to a Page site and make its Single Sidebar optional:

```js
import { defineConfig } from "astro/config";
import moo from "@wpmoo/astro";
import { page } from "@wpmoo/astro/plugins/page";
import { post } from "@wpmoo/astro/plugins/post";

export default defineConfig({
  site: "https://example.test",
  integrations: [
    moo({
      plugins: [page(), post({ label: "News", basePath: "/news" })],
      site: {
        types: { post: { sidebar: {}, views: { single: { sidebar: null } } } },
      },
    }),
  ],
});
```

Add a `post` collection beside `page` in the host content config:

```ts
import { postSchema } from "@wpmoo/astro/plugins/post/content";

// Use defineCollection, glob and sourceEntryId from the Page example.
const post = defineCollection({
  loader: glob({
    base: new URL("./content/post/", import.meta.url),
    pattern: "**/*.md",
    generateId: sourceEntryId,
  }),
  schema: postSchema,
});
// Include this collection in the exported collections object.
```

A Post needs a nonempty `title` and explicit `status`. Published Posts and all `future` entries also need a quoted, timezone-qualified `published_at`, such as `"2026-09-20T12:00:00Z"`. `description`, `slug`, `created_at`, `updated_at` and `options` are optional. Invalid dates, ambiguous local timestamps and a future timestamp with `status: publish` fail validation. Draft, pending and future content stays out of public routes and lists; an elapsed future timestamp alone does not change its status. Queries sort published Posts by newest timestamp, then exact source ID; default metadata shows the UTC date.

`options: { sidebar: {} }` on one Post restores its Single Sidebar without changing another Single or the Archive. Native routes resolve these preferences separately. A custom Single or Archive route selects `routes: { single: "host" }` or `routes: { archive: "host" }` and supplies the matching native prerendered route; missing or duplicate ownership fails with a named diagnostic. Query/view callers outside those routes pass the configured mount, language, host base and slash policy explicitly. Standalone UI composition remains valid without the root integration.

The Post examples at `/posts`, `/posts/announcement` and `/posts/layout-options` have layout acceptance. Positive browser contracts preserve their region ownership, independent Sidebar preferences and canonical links. Padding and final theme styling remain open; these are foundation examples, not a finished theme or a release claim.

Labels and namespaces are host values, for example
`post({ label: "Blog", basePath: "/blog" })` or
`post({ label: "Aktuelles", basePath: "/aktuelles" })`. Type and collection
identity remain `post`; changing a namespace requires explicit redirects for
previously published URLs.

String props are escaped by default. `trustedHtml` is only for trusted, caller-owned markup. Do not enable it for user or remote content.

### Theme routes and external content types

Generic Single/Archive/Loop are collection-free and accept supplied props and
slots. Specialized Page/Post views accept native entries or supplied lists;
they do not select collections or own a second document. A host route resolves
its entry's `options`, passes the resulting parts to Layout/includes/views,
and renders the body with Astro's public `render(entry)`.

With `page({ routes: { single: "host" } })`, implement the matching native
prerendered route and return `getPagePaths()` from its `getStaticPaths()`.
If `/about` also has an explicit native route, filter that entry out of the
theme catch-all so that only `/about` produces its URL. Use the entry's stable
source ID for the filter, not its display title. Missing/duplicate host route
declarations fail validation. Every active content build compares advertised
published URLs with emitted routes, including single-language hosts. A
matching catch-all alone does not prove that its `getStaticPaths()` emits those
Pages. This companion-route recipe applies when no root taxonomy shares the
Page producer; a combined root group uses the dispatcher described below.
Choosing host ownership retains
active collection, source, schema, taxonomy, navigation and canonical metadata;
it suppresses only package route injection.

An external CPT uses the pure `definePlugin()` API with `apiVersion: 1`, a
stable plugin/type/collection identity, canonical `basePath`, declared source
and a `singleRoute` naming one of its local route IDs. Sources are Markdown
with explicit formats, a root JSON array or a flat JSON directory. A plugin
owns static prerendered entrypoints through local `URL` values, or declares
`owner: "host"` with no entrypoint. Bound taxonomies are explicit type metadata.
Route IDs such as `single` may repeat across plugins; the final identity is
namespaced by the plugin ID. A separately distributed plugin declares and
tests its compatible `@wpmoo/astro` and Astro peers and commits its own lock.
This foundation supplies no importer, plugin auto-discovery or template lookup.

A plugin may also declare `contentTypes: []`. It then owns only its routes and
navigation, for example a landing page at `/kita` whose menu item takes the
localized `plugin.locales.<locale>.label`, and adds no collection, Single route
or content check. Its routes still need at least one entry.

Define a site's Projects type in its own `definitions.js`, for example:

```js
import { definePlugin } from "@wpmoo/astro/plugins";

export function projects() {
  return definePlugin({
    apiVersion: 1,
    id: "projects",
    label: "Projects",
    basePath: "/project",
    locales: { de: { label: "Projekte", basePath: "/projekt" } },
    contentTypes: [
      {
        id: "project",
        collection: "project",
        singleRoute: "single",
        source: {
          kind: "markdown",
          formats: ["md"],
          base: new URL("./content/project/", import.meta.url),
        },
        taxonomies: ["category", "tag"],
      },
    ],
    routes: [
      { id: "single", pattern: "/[...slug]", prerender: true, owner: "host" },
    ],
  });
}
```

Select `projects()` in `moo({ plugins: [...] })`, select its bound taxonomies,
and declare the native `project` collection using `entrySchema` extended with
the matching references and `glob({ generateId: sourceEntryId, ... })`. For an
English-default host, implement `pages/project/[...slug].astro` and
`pages/de/projekt/[...slug].astro`. A German-default host instead uses
`pages/projekt/[...slug].astro` and `pages/en/project/[...slug].astro`. Derive
each published Single path with `getEntryHref("project", entry)` and select its
route locale with `getRouteLocale(routePattern)`; render with the public generic
Single and one host Layout. The complete compiled recipe is in
`tests/fixtures/project-routes/`.

`slug: test-project` produces `/project/test-project`; its German translation
can use `slug: test-projekt` for `/de/projekt/test-projekt` in the
English-default configuration. Stable source IDs and `translationKey` connect
the translations. Adding several category/tag references leaves both Single
addresses unchanged. The CPT definition owns its prefix; taxonomy archive
prefixes describe separate lists. Changing either prefix requires site-owned
redirects for previously published URLs.

### Optional shared taxonomies

Select taxonomies explicitly in `moo({ plugins, taxonomies })`; the default is
`[]`. `defineTaxonomy` from `@wpmoo/astro/taxonomies` creates a pure, owned
descriptor. A definition has a stable lowercase kebab `id`, plain `label`,
local `source: URL`, optional `sourceKind: "json" | "json-directory"`,
`hierarchical`, and
`archive: false | { include?: "direct" | "descendants", basePath?: string }`.
Archives are disabled by default; descendants requires hierarchy.

```js
import { defineTaxonomy } from "@wpmoo/astro/taxonomies";

export const taxonomies = [
  defineTaxonomy({
    id: "category",
    label: "Categories",
    source: new URL("./data/category.json", import.meta.url),
    hierarchical: true,
    archive: { include: "descendants" },
  }),
];
```

The host declares the same native collection using Astro's `file()` loader
and the public `termSchema` from `@wpmoo/astro/taxonomies/content`. Its source
is a JSON array of `{ id, name, slug, description?, parent? }`. Directory mode
uses native `glob({ base, pattern: "*.json", generateId: jsonEntryId })` and
one record per exact `<id>.json` file. IDs remain stable when names or slugs
change. See `apps/demo/definitions.js` and `apps/demo/content.config.ts` for both recipes.

Bind the definition with `page({ taxonomies: ["category"] })`, `post(...)`,
or a custom plugin's content type. Extend the host's static schema with only
those bound keys, using native references:

```ts
pageSchema.extend({
  taxonomies: z
    .object({
      category: z.array(reference("category")).default([]),
    })
    .strict()
    .optional(),
});
```

Authored Markdown uses `taxonomies: { category: [guides] }`. The integration
validates every selected term and every content status, even with no archive
or query. Missing/duplicate IDs, converted slug collisions, invalid parents,
cycles, wrong/unbound/duplicate references and source/data mismatches fail.
The checks read native public collection data; no replacement loader or private
Astro store is used. During development, active content supplies a default
`vite.server.watch.awaitWriteFinish` of 100ms stability with 20ms polling.
This lets native loaders read the completed save when an editor saves and
formats a file in quick succession. Explicit host `awaitWriteFinish` settings
and `watch: null` remain host-owned. Disabling this stabilization can let the
native watcher's change coalescing miss a final write; integrity validation
then blocks requests until native content is current. Invalid source remains
fatal, and a cold build is the authoritative release check.

Server-only `@wpmoo/astro/taxonomies/queries` exports `getTaxonomyTerms(id)`,
`getTermEntries(id, termId, { include, locale }?)`, and
`getTaxonomyPaths({ taxonomies, routePattern, locale }?)`.
Items contain published Page/Post/custom-type summaries, canonical Single
hrefs, owned direct membership context and optional copied publication dates.
Ordering is type ID then exact entry ID; descendant matches deduplicate each
entry. Source locations and full entries are not exposed.

Without an explicit prefix, enabled archives retain the shared
`/topics/[taxonomy]/[slug]` route and optional root `taxonomyBasePath` setting.
Each taxonomy can instead choose its complete prefix through
`archive.basePath`. The rule is identical for category, tag and a later custom
taxonomy:

| `archive.basePath`  | Term slug `layouts`                     | Native producer             |
| ------------------- | --------------------------------------- | --------------------------- |
| omitted             | `/topics/category/layouts` for category | `/topics/[taxonomy]/[slug]` |
| `"/category"`       | `/category/layouts`                     | `/category/[slug]`          |
| `"/c"`              | `/c/layouts`                            | `/c/[slug]`                 |
| `"/"`               | `/layouts`                              | `/[...slug]`                |
| `"/library/topics"` | `/library/topics/layouts`               | `/library/topics/[slug]`    |

Explicit prefixes are canonical literal paths, without query, fragment or
dynamic segments. One terminal slash is normalized away except for `/`.
They are independent of the host's `base`, native locale prefixes and
trailing-slash policy. A localized
`locales.<locale>.basePath` replaces the whole prefix:

```js
defineTaxonomy({
  id: "category",
  label: "Categories",
  source: new URL("./data/category.json", import.meta.url),
  hierarchical: true,
  archive: { include: "descendants", basePath: "/category" },
  locales: { de: { label: "Kategorien", basePath: "/kategorie" } },
});
```

A stable term ID `guides` can have `slug: guides` and
`locales: { de: { name: "Anleitungen", slug: "anleitungen" } }`. With German
as the main language, this example produces `/kategorie/anleitungen` and
`/en/category/guides`. The same fields support a flat German archive and an
English `/c` archive. Existing `locales.<locale>.slug` remains the segment
under the legacy `taxonomyBasePath`; it cannot be combined with an effective
explicit `basePath`. Missing localized term fields inherit their base fields;
term IDs, parents and content references remain stable.

By default the integration owns one producer per distinct archive pattern.
They compose the existing Layout/includes/Archive/Loop and resolve
`site.types[taxonomyId].views.archive`. There is no taxonomy
index, pagination or automatic navigation. Breadcrumb ancestors link to actual
term routes; the current item includes the taxonomy label because Moo
Breadcrumb has no plain intermediate-item contract. To compose archives in a
theme Layout, select root `taxonomyRoutes: { archive: "host" }` and supply each
matching native prerendered route using
`getTaxonomyPaths({ routePattern, locale: getRouteLocale(routePattern) })`.
The selector names the actual native route, including its locale prefix; the
returned `params.taxonomy` exists only for the legacy shared pattern.
Retain each
taxonomy's enabled `archive` metadata and membership policy. Ownership applies
to the shared pattern and its native locale projections; missing, duplicate,
nonproject or nonprerendered host routes fail validation. Omitting this option
preserves plugin ownership. Term URLs follow the canonical site language,
independent of display-language preferences.

#### Flat archives and the shared Page route

Several taxonomies may use `/` together. Built-in Pages and those flat terms
then share exactly one `/[...slug]` producer per locale. All participants must
select the same ownership: injected by the package, or host-owned. A host
selects both `page({ routes: { single: "host" } })` and
`taxonomyRoutes: { archive: "host" }`, then uses the public context helper:

```astro
---
import type { GetStaticPathsOptions } from "astro";
import { getRootPaths, type RootPath } from "@wpmoo/astro/context";
import { getRouteLocale } from "@wpmoo/astro/i18n";
import Page from "../views/Page.astro";
import Taxonomy from "../views/Taxonomy.astro";

export const prerender = true;
export function getStaticPaths({ routePattern }: GetStaticPathsOptions) {
  return getRootPaths({ locale: getRouteLocale(routePattern) });
}
type Props = RootPath["props"];
const props = Astro.props;
---

{props.kind === "page" ? <Page entry={props.entry} /> : <Taxonomy {...props} />}
```

These `Page` and `Taxonomy` imports are the site's compositions, each using
one Layout and the public Page/Archive views; private package compositions
are not importable. For a locale that has no root group, retain its ordinary
Page route and selected nonroot archive producers. A taxonomy-only root group
also works without enabling Page.

Canonical validation rejects Page/term collisions, collisions between
taxonomies after locale normalization, occupied plugin prefixes, reserved
paths and competing native owners. Root terms reserve their concrete URLs;
nonroot archives reserve their active namespace. The unused `/topics`
namespace is released when every archive chooses an explicit prefix. Builds
check every advertised public output, including host-owned routes in a
single-language site. One missing archive or Page output fails certification.

When adopting root archives, replace the old Page producer with this shared
dispatcher and remove competing native dynamic routes. Before changing
prefixes or the main language, retain old and new canonical URL inventories,
check collisions, and configure redirects in the site's deployment. The
package does not silently rewrite memberships, source IDs or published URLs,
and it creates no automatic redirects.

### Native JSON storage and integrity

A custom content type declares either `{ kind: "json", file: URL }` or
`{ kind: "json-directory", base: URL }`. The host collection must load that
same source with a static schema. For example, two alternative `sample`
collection loaders are:

```ts
import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";
import { entrySchema, jsonEntryId } from "@wpmoo/astro/content";

const sampleSchema = entrySchema.extend({
  id: z.string().min(1),
  body: z.string(),
});

// Select one loader, matching the plugin's declared source.
const arrayCollection = defineCollection({
  loader: file("src/data/sample.json"),
  schema: sampleSchema,
});
const directoryCollection = defineCollection({
  loader: glob({
    base: new URL("./data/sample/", import.meta.url),
    pattern: "*.json",
    generateId: jsonEntryId,
  }),
  schema: sampleSchema,
});
export const collections = { sample: directoryCollection };
```

Array storage keeps all records in one authoritative file and preserves
existing nonempty string IDs such as `cng_1`; the host schema may constrain them.
Directory storage
keeps one object in each exact `<id>.json` file; `jsonEntryId` returns the
authored lowercase kebab ID. Nested directories, hidden JSON candidates,
incorrect filename casing, ID/filename mismatches, missing sources and
malformed JSON fail validation. An existing empty directory is valid. Term
arrays use `termSchema`; term directories use the same `jsonEntryId` loader
with `termSchema` and `sourceKind: "json-directory"` in their descriptor.

Changing storage is an explicit migration. Before writing directory files,
check every ID and filename, duplicate, reference, parent, locale association
and canonical URL against the original array. If an ID cannot satisfy the
directory rule, retain the original array and resolve that migration first;
never silently rename IDs or slugify them. Update the source descriptor and
native loader together, verify unchanged IDs/references/URLs, then remove the
old authority. The package performs no automatic storage conversion.

Validation covers every selected source and status, including content that
has no public query or archive. A private prerendered integrity route validates
the active collections and returns zero paths. It emits no public endpoint or
page in a successful build. Missing/incorrect native entries, malformed current
source, schema failures, invalid references and URL/graph conflicts fail the
build; development middleware also rejects stale invalid source before serving
a request. Valid source recovers once the native collection has synchronized.
No custom content loader, private Astro store or substitute parser is installed.

### CMS-free authoring and future editor adapters

The package runs without an editor, database, authentication or admin route.
Authored Markdown and JSON remain the content authority. MDX and native Astro
files are trusted code and remain read-only to a future content-only editor
unless that editor's code handling is separately certified.

A theme can extend its static schema with an ordered `sections` array. Each
item has a stable instance `id`, a host-declared `type` and validated `props`:

```yaml
sections:
  - id: introduction
    type: text
    props:
      heading: Welcome
      text: Ordinary editable content.
  - id: contact-action
    type: action
    props:
      label: Contact us
      href: /contact
```

The host declares the finite discriminated schema, rejects duplicate instance
IDs and unsafe values, and maps the same type keys to explicitly imported
Astro components. Keep pure labels/field metadata separate from `.astro`
imports so a future editor can consume data without loading server components.
The `content-editing` consumer proves this storage/rendering contract with
ordinary Markdown and JSON. The package supplies no section library or generic
Zod-to-form converter.

No CMS has been selected, installed or certified by this package. An adapter
must use the editor's public extension points for whole-field values and
stable file keys. Examples of candidates are Keystatic's root-public
`BasicFormField`/`SlugFormField` contracts and Decap's typed list plus custom
widget contracts; these are integration candidates, not tested panels.
Selecting another editor requires equivalent evidence.

Before advertising an adapter, retain actual panel round trips proving:

- No-op save preserves authored missing fields, `false`, `null`, stable IDs,
  references and URLs without serializing resolved theme defaults.
- Add, reorder, edit, save and reload preserve section IDs, type keys and props;
  title/slug edits preserve the independent file key.
- Conditional revision writes reject stale edits, deletion and recreation;
  partial write failures recover without replacing the content authority.
- Invalid content can be repaired or restored. The first preview represents a
  saved published snapshot from the exact revision and a fresh successful
  Astro build. Unsaved/draft preview, media and a co-hosted admin runtime need
  their own certification.
- Removing the editor config and dependencies leaves the authored files,
  source IDs, canonical URLs and ordinary Astro build working unchanged.

A direct-file fixture or stock form control does not prove those panel,
concurrency or preview guarantees. There is no automatic WordPress import,
template discovery or CMS-specific permalink behavior.

## SEO from ordinary content

Configure the host's actual production `site` in `astro.config.mjs`. Built-in
Page, Post and taxonomy routes then resolve metadata from their published route
projection and ordinary content fields. Without `site`, the existing bare
Layout/title behavior remains valid; no localhost canonical or organization is
invented. With `site` set, the integration also writes `sitemap.xml` and
`robots.txt` at build (see "Sitemap and robots.txt" below); a build without
`site` fails unless the sitemap is turned off.

```js
// astro.config.mjs (host configuration)
import { defineConfig } from "astro/config";
import moo from "@wpmoo/astro";
import { page } from "@wpmoo/astro/plugins/page";
import { post } from "@wpmoo/astro/plugins/post";

export default defineConfig({
  site: "https://example.com",
  integrations: [
    moo({
      site: {
        brand: "Visible site label",
        organization: {
          name: "Example Foundation",
          names: { de: "German foundation" },
        },
        seo: {
          titleTemplates: {
            home: "{organization.name}",
            default: "{title} | {organization.name}",
            types: { post: { single: "{title} — {organization.name}" } },
            locales: { de: { default: "{title} | {organization.name}" } },
          },
        },
      },
      plugins: [page(), post()],
    }),
  ],
});
```

Only `{title}` and `{organization.name}` placeholders are accepted. An explicit
brand is independent of the publisher; an omitted brand uses the registered
organization name, then the existing Moo UI fallback. Locale type/view templates
precede site type/view, locale default and site default. Home checks locale home,
site home, locale default and site default. Missing templates use the organization
name for Home and `title | organization.name` otherwise; with no organization,
only the ordinary title is used. An organization placeholder without a registered
organization fails with a field-specific error. Content headings remain unchanged.

A host-owned route or external CPT can use the same public resolver and head:

```astro
---
import Layout from "@wpmoo/astro/Layout.astro";
import Single from "@wpmoo/astro/views/Single.astro";
import { getSiteContext } from "@wpmoo/astro/context";
import { resolveSeoMetadata } from "@wpmoo/astro/seo";
const metadata = Astro.site
  ? resolveSeoMetadata(getSiteContext().site, {
      title: "Team",
      status: "publish",
      type: "team",
      view: "native",
      url: new URL(Astro.url.pathname, Astro.site).href,
    })
  : undefined;
---

<Layout title="Team" metadata={metadata}
  ><Single title="Team"><p>Team content.</p></Single></Layout
>
```

The resolver accepts the existing emitted absolute URL; it does not generate
slugs, add a base, infer a translation or change trailing slashes. Canonicals
reject credentials, non-HTTP(S) schemes, query strings and fragments. Only
`publish` returns metadata; draft/pending/future return `null` after input
validation. Scheduling and public route visibility remain the content owner's
responsibility. Passing `null` does not unpublish an independently authored host route.

Layout owns the single title/description/canonical, Open Graph/Twitter tags and
script-safe JSON-LD. Text is escaped once by Astro; JSON-LD is structured data,
never `trustedHtml`. A Post Single uses BlogPosting with its real `published_at`;
Page, archive and external CPT defaults use WebPage. Authored creation/update
dates are optional and never inferred from file/build/deployment times. Missing
description, image, author or registered publisher remains missing. The public
resolver can accept an actual absolute image URL and one Person author record
`{ name, url? }` supplied by a host/content-type schema; it does not resolve author
references or add those fields to every built-in schema. The only SEO front
matter is `seo.noindex`.

A Page or Post opts out of search indexing with `seo: { noindex: true }` in its
front matter; a host route passes `noindex: true` to `resolveSeoMetadata()`. The
value must be a boolean (default `false`). Layout then writes
`<meta name="robots" content="noindex, follow">` and omits JSON-LD; canonical,
alternates and Open Graph/Twitter tags stay. The robots meta does not depend on
`site`: without it, a published noindex Page or Post still writes the robots meta
(and no canonical or JSON-LD); a host route passes `noindex` to Layout or
SiteLayout for the same result. The plugin-owned 404 route always writes the
robots meta and no canonical, alternates, social tags or JSON-LD. Layout (and so
SiteLayout) also writes the one robots meta and drops JSON-LD on every error
page, host-owned (`notFound.routeOwner: "host"`) included: a 404 or 500 response
status, or a path (after `base`) of `404` or `500`, alone or behind one locale
prefix (`/404/`, `/404.html`, `/de/500/` ...), the same rule that keeps error
pages out of the sitemap; no prop makes an error page indexable.

The independent consumer matrix covers the implemented foundation. SEO and native
locale checks additionally exercise their own compiled fixtures; broader
version support and final release acceptance remain separate gates.

### Sitemap and robots.txt

The `@wpmoo/astro` integration writes `sitemap.xml`, `sitemap.xsl`, an HTML
sitemap page per locale and `robots.txt` into the build output at
`astro:build:done`. There is no extra package and no install;
`@astrojs/sitemap` is not used.

- **Source: the built pages.** The integration reads the head of every built
  page. A page is listed when its `<link rel="canonical">` is its own address
  under `site` (with `base` and `trailingSlash`; with `"ignore"` either slash
  form counts) and it has no robots `noindex`. Drafts, `seo.noindex` pages,
  pages that name another canonical, pages without a canonical, and error
  pages (`404` or `500`, plain or behind a locale, the Layout robots rule) stay out. Host routes need nothing: a host page is listed when its own
  head names itself as canonical.
  The build log counts the pages left out by reason (error page, noindex, no
  canonical, canonical is another URL), warns when the home page `/` is not
  listed, and names every left-out path with `astro build --verbose`.
- **Entries.** `<loc>` is the canonical. The page's
  `<link rel="alternate" hreflang>` links become `xhtml:link` alternates (the
  `xhtml` namespace is declared only when a file has alternates). `<lastmod>` is
  the `dateModified`, else `datePublished`, of the page's own JSON-LD object
  (its `url`, or `@id` without the fragment, is the canonical), exactly as
  written. An invalid W3C date is a build warning and writes no `<lastmod>`. A page without a recorded date has no `<lastmod>`; build or
  checkout time is never used. URLs are absolute and XML-escaped, sorted by URL.
- **Large sites.** Above 50,000 URLs, `sitemap.xml` is a sitemap index of
  `sitemap-1.xml`, `sitemap-2.xml`, ... in the same directory. Known limit:
  files are split by URL count only, not at the protocol's 50 MB size limit.
- **robots.txt** is `User-agent: *`, `Allow: /`, any `Disallow:` lines, and
  `Sitemap: <site><base>/sitemap.xml`. Crawlers read `robots.txt` only at the
  host root, so under a `base` the host serves or merges it there itself.
- **Guard.** The build fails when an alternate is not a listed URL (missing,
  redirected, noindex or not self-canonical), when two pages name the same
  canonical, when a page has several different canonicals, or when a listed URL
  is not under `site` and `base`.
- **XML view.** Line 2 of every sitemap file is
  `<?xml-stylesheet type="text/xsl" href="sitemap.xsl"?>`. `sitemap.xsl` is
  Moo UI Core's xsl markup and classes with `noindex, follow`, a link to the
  default locale's `/sitemap/` page, the stylesheet links of that built page
  (with `htmlSitemap: false`: of the built home page, else of the first listed
  page; unstyled when none links a stylesheet) and the same inlined
  `@wpmoo/ui/state.js` text `Layout` inlines. It uses the default locale's copy
  and renders a sitemap index like a urlset (one row per sitemap file).
  Browsers without XSLT show the plain XML.
- **HTML sitemap page.** Each locale gets one page at `/sitemap/` (`/de/sitemap/`
  and so on, by the native i18n prefix rules), in the site's `SiteLayout`, as
  the 404 route is. It lists that locale's pages from the same scan as the XML,
  so the rows equal the XML entries and the page lists itself. The body is the
  page title (h1), an intro with the count and a link to `sitemap.xml` (same
  tab), then one `section-title` heading (h2) and one `Table` per group (Page
  and Updated columns). Each `<section>` and `<table>` is named by its heading with
  `aria-labelledby`, as in Core.
  - Grouping needs no host input: by the first path segment after the locale
    and `base`. A group's label is the title of the segment's own listed index
    page, else the segment text. A segment with fewer than two listed pages
    joins the top-level group ("Pages"). Within a group the index page comes
    first, then the rest by title; the top-level group comes first, then the
    others by label.
  - Title: the JSON-LD `headline` or `name` of the page's own object, else
    `og:title` or `<title>` without a trailing ` | {og:site_name}`. Description:
    the meta description. Date: the date part (`YYYY-MM-DD`) of the XML
    `lastmod` in `<time datetime="{full lastmod}">`, or `—`; the XML keeps the
    full value.
  - The page renders with one template group and row holding sentinel tokens;
    the build clones the rendered markup per row and replaces the tokens with
    escaped text. A host override or changed markup that removes the template
    fails the build. The dev server has no build step, so there the page lists
    published SDK entries and literal host routes, with a note that the build
    lists every built page.
  - Copy comes from built-in English and German and can be overridden per
    locale, like the 404 copy, with `moo({ sitemap: { messages: { de: {...} } } })`.
    Fields: `title`, `intro` (with `{count}` and `{xml}` once each),
    `xmlLabel`, `pageLabel`, `updatedLabel`, `topLabel`, `noDate`, `devNote`,
    and for the xsl `xmlTitle`, `xmlIntro` (`{count}`), `xmlPageLink`
    (`{page}`), `xmlPageLabel`, `urlLabel`,
    `lastModifiedLabel`. Missing fields fall back to the built-in copy of the
    locale, the host and built-in copy of the default locale, then English.
    `sitemap.messages` holds copy; the on/off switches live under
    `site.seo` (`sitemap`, `htmlSitemap`, `robots`).
  - Host-owned page. Sites that render through their own shell (a theme
    layout wrapping `SiteLayout`) should set
    `moo({ sitemap: { routeOwner: "host" } })`, because the default page
    uses SiteLayout's own chrome. The SDK then injects no sitemap route and
    each locale needs exactly one literal, prerendered host page at its path
    (`src/pages/sitemap.astro`, `src/pages/de/sitemap.astro` ...); a missing
    or misplaced page fails the build naming the expected path per locale.
    The page places `SitemapContent` once, inside the site's own shell; the
    build fills it like the SDK page, and a page without it fails the build.
    `getSitemapOptions(Astro.currentLocale)` gives `copy` (`copy.title`),
    `href` (the canonical), `xmlHref`, `options` and `languageLinks`. The shell
    must give the page SEO metadata that names `href` as canonical without
    noindex, so the page lists itself:

    ```astro
    ---
    import ContentFrame from "@wpmoo/astro/layouts/ContentFrame.astro";
    import PageHeader from "@wpmoo/astro/includes/PageHeader.astro";
    import SitemapContent from "@wpmoo/astro/blocks/SitemapContent.astro";
    import { getSitemapOptions } from "@wpmoo/astro/sitemap";
    import Shell from "../layouts/Shell.astro";

    export const prerender = true;
    const data = getSitemapOptions(Astro.currentLocale);
    ---

    <Shell title={data.copy.title} href={data.href} type="page" view="single" pageContext={{ view: "native", key: "sitemap" }}>
      <ContentFrame element="article" dir={data.options.dir}>
        <PageHeader title={data.copy.title} parts={data.options.parts} />
        <SitemapContent />
      </ContentFrame>
    </Shell>
    ```

    `SitemapContent` takes an optional `locale` (default
    `Astro.currentLocale`) and fails on any other path, or while
    `site.seo.htmlSitemap` is off. For hreflang alternates between the
    locale pages, pass `data.languageLinks` to the shell's metadata.
  - Known limits: the XSL transform has no automated test (the guest has no
    XSLT processor; tests check well-formedness, noindex and links). It was
    verified once by hand with `xsltproc --nonet` on the demo `sitemap.xml`
    (exit 0, 24 data rows plus the header, noindex meta, the stylesheet link
    and the sitemap page link present). Browsers without XSLT show the plain
    XML, which stays valid.
- **Collisions.** Nothing is overwritten. The build fails, naming the file and
  the opt-out, when `public/robots.txt`, `public/sitemap.xml` or
  `public/sitemap.xsl` exists, when a public file or host route sits at a
  locale's `/sitemap/` page (opt-out `htmlSitemap: false`; with
  `sitemap.routeOwner: "host"` the host route is required there instead), when a
  host route emits `/sitemap.xml`, `/sitemap-N.xml`, `/sitemap.xsl` or `/robots.txt`, when the
  file is already in the build output, or when another integration with
  `sitemap` (or `robots`) in its name is registered, such as `@astrojs/sitemap`.
  Integrations without such a name and post-build scripts that write these
  files after the SDK cannot be detected.

All outputs are on by default. Turn them off or configure robots.txt in
`site.seo`:

```js
moo({
  site: {
    seo: {
      sitemap: false, // no sitemap.xml, sitemap.xsl or page; no `site` needed
      htmlSitemap: false, // keep sitemap.xml and sitemap.xsl, drop /sitemap/
      robots: { disallow: ["/intern/"] }, // or robots: false
    },
  },
});
```

`disallow` entries are host paths starting with `/`, written as given. With
`sitemap: false`, `robots.txt` has no `Sitemap:` line and there is no HTML
sitemap page, since it is filled from the sitemap scan. Sites link the page
from their own footer. To keep another
sitemap writer, turn the SDK output off with `seo.sitemap: false` (and
`seo.robots: false` if it also writes `robots.txt`).

## Theme language and visible copy

The host theme owns its translations. Resolve the language of a route, then pass translated text through the public component props. This includes empty states, headings, breadcrumbs, button labels, placeholders, and ARIA labels; changing `<html lang>` alone does not translate them. For a one-language site, `site.defaults.lang` is the fallback. When the host configures Astro's native i18n, `Astro.currentLocale` supplies the route language:

```astro
---
import Layout from "@wpmoo/astro/Layout.astro";
import Loop from "@wpmoo/astro/views/Loop.astro";
import { getSiteContext } from "@wpmoo/astro/context";
import { getMessages } from "../messages.js"; // owned by the theme

const lang = Astro.currentLocale ?? getSiteContext().site.defaults.lang;
const copy = getMessages(lang);
const items = [];
---

<Layout title={copy.title} lang={lang} skipText={copy.skipToContent}>
  <h1>{copy.title}</h1>
  <Loop items={items} emptyText={copy.emptyItems} />
</Layout>
```

The repository-only `/preview/i18n-empty` route demonstrates this with English defaults, an explicit German translation probe and the generic/Page Loop empty-state props. The existing English defaults are fallbacks for callers that do not supply copy; multilingual themes should always supply it.

### Native static content locales

Astro's `i18n` config owns the enabled locales, default locale and prefix policy.
Do not enable it merely to use a single-language site. The public server helpers
also work in an active single-language content host: `getRouteLocale()` returns
`site.defaults.lang`, `getLocaleHref()` preserves the existing base/slash policy,
and `getLanguageLinks()` returns no translation links for a standalone entry.
The integration loads `astro:i18n` only when native i18n is enabled.

The repository-only `/guide/setup` and `/de/einrichtung` demos share a
translation key and switch between actual authored URLs through the public Moo
DropdownMenu. English is the default; German content, navigation and language
controls demonstrate the translated locale. Demo files stay outside npm.

```js
import { defineConfig } from "astro/config";
import moo from "@wpmoo/astro";
import { page } from "@wpmoo/astro/plugins/page";
import { post } from "@wpmoo/astro/plugins/post";

const i18n = {
  locales: ["de", "en"],
  defaultLocale: "de",
  routing: { prefixDefaultLocale: false },
};

export default defineConfig({
  site: "https://example.test",
  i18n,
  integrations: [
    moo({
      site: {
        defaults: { lang: i18n.defaultLocale },
        locales: { de: { dir: "ltr" } },
      },
      plugins: [
        page(),
        post({ locales: { de: { label: "Articles", basePath: "/articles" } } }),
      ],
    }),
  ],
});
```

Every entry in an active multilingual collection declares its real `locale`.
An optional lowercase kebab `translationKey` groups same-type translations;
it is not a filename, slug or taxonomy ID. Both published and nonpublic entries
must have a unique `(type, translationKey, locale)`. `draft`, `pending` and
`future` entries never become public links. A `future` entry still needs an
explicit publication status transition and a rebuild when its date passes.

For example, `en/contact.md` can declare `slug: contact`, `locale: en`,
`translationKey: contact`; `de/contact.md` can declare `slug: kontakt`,
`locale: de`, `translationKey: contact`. Their URLs are `/en/contact` and
`/kontakt` under the config above. Filename-derived URLs strip a matching
locale directory, while the exact native source IDs remain `en/contact.md`
and `de/contact.md`.
Explicit slugs keep their authored path. JSON source IDs remain unchanged.

Multilingual Markdown and MDX content use the same directory structure for
every language, including the configured main language:

```text
content/
├── page/
│   ├── de/contact.md
│   └── en/contact.md
└── post/
    ├── de/announcement.md
    └── en/announcement.md
```

`i18n.defaultLocale` selects the main language; it is not tied to English.
With `prefixDefaultLocale: false`, only other languages receive URL prefixes.
The locale directory describes the content's actual language and stays in its
native source ID. Changing the main language changes which public URLs have
prefixes; it does not rename or relabel the content. Share that configured
value with `site.defaults.lang` as above. Existing sites must plan redirects
when changing their main language because canonical URLs change.

Astro's `pages/` directory is a route manifest, separate from the content
directories. For host-owned routes, the main language's route files stay at
the root of `pages/`, and other languages use locale subdirectories. Keep
these host route files aligned when changing the configured main language.
Plugin-owned routes apply the selected locale automatically. This follows
[Astro's native i18n routing](https://docs.astro.build/en/guides/internationalization/#prefixdefaultlocale-false).

`site.locales.<locale>` refines the shared site defaults before type/view/entry
options, including `parts`, `dir` and theme preferences. Route language must
agree with the entry locale; a contradictory `options.lang` fails. Display
labels and segments use `plugin.locales.<locale>.{label,basePath}` and
`taxonomy.locales.<locale>.{label,slug,basePath}`. Term records use partial
`locales.<locale>.{name,description,slug}` with base-field fallback; stable term
IDs and content membership do not change.

The public server module `@wpmoo/astro/i18n` exports:

- `getRouteLocale(routePattern)`: resolve the language from Astro's public route pattern.
- `getLocaleHref(path, locale)`: apply the native locale prefix to an already canonical unprefixed local path, retaining the host base/slash policy. It does not discover a translated slug.
- `getLanguageLinks(typeId, entry)`: return immutable `{ locale, href }` links to current published same-type translations, including self. A standalone entry returns `[]`; missing or nonpublic translations create no fallback target.

Use these from server frontmatter, `getStaticPaths()` or a server endpoint,
after registering the content integration. Host-owned translated Single routes
retain explicit route ownership and use the same queries, preferences and
canonical hrefs. The build rejects advertised published content without an
actual emitted route, including omitted host-owned translations. Built-in
Page/Post/term heads use the same URLs for canonical and reciprocal hreflang.

The initial active static profile supports canonical lowercase string locales,
unprefixed or all-prefixed defaults, root/subpath mounts and all three Astro
slash policies. Alias locale objects, manual routing, domains and automatic
fallback pages require further certification and fail explicitly. This is not
a second router or translation database. The existing ten-profile matrix
includes theme and MDX hosts; CMS interoperability, broader host versions and
the final release decision remain separate gates.

Published Moo UI (2.5.0 at the current pin) still writes English labels from its DataTable runtime (for example the live result summary and generated page controls) and DatePicker calendar runtime (navigation ARIA labels and preset names), even when a page language or date locale is supplied. Astro does not replace those scripts. A published Moo label configuration contract is needed before these interactive components can be certified for multilingual themes.

## Develop and verify

The private repository root shares package orchestration, EditorConfig,
TypeScript settings, scripts and tests. `packages/astro` owns the SDK manifest
and source. Its explicit file selection excludes apps and repository tooling.
`apps/demo` imports only public SDK entrypoints. `apps/consumer` retains an
independent template lock and installs a real archive outside the checkout.

```text
ui-astro/
├── packages/
│   └── astro/
│   │   ├── src/          # Public source and required private transitives
│   │   ├── contracts/    # Closed surface and release provenance
│   │   └── package.json  # SDK dependencies, peers, exports and file selection
├── apps/
│   ├── demo/             # Development workspace, authored content and config
│   └── consumer/         # Independent tarball template, outside workspaces
├── scripts/              # Shared nonpacked verification tools
├── tests/                # Nonpacked unit/native tests and other profiles
├── .editorconfig         # Portable shared formatting policy
├── tsconfig.json         # Shared strict module and source checking
└── package-lock.json     # Single development workspace lock
```

Use Node.js `>=22.23.4`. From the Astro repository root:

```bash
npm ci
npm run dev
```

The demo opens on `http://localhost:4322`. Root commands forward additional
arguments to the demo. Shared EditorConfig and TypeScript settings live here.
The root and demo are private npm workspaces. `apps/consumer` remains an
independent proof template with its own lock. The separate
[Moo Astro Starter](https://github.com/wpmoo-org/astro-moo-starter) repository
is a copyable site project, outside SDK workspace membership.

To create a local SDK archive from the same repository root:

```bash
npm run pack:astro
```

The demo's Astro config uses `srcDir: "./"` from `apps/demo`. Existing root
npm/Make commands forward to that host; SDK export targets remain relative to
its own `src/`. Root development tools and the demo's opt-in MDX integration
are outside SDK runtime dependencies. Other sealed profiles keep their locks.

The npm archive contains the public adapter source, its private transitive
helpers and injected routes, declarations, the CSS/runtime facades, the
closed export/file ledger, immutable release provenance, the package README,
`COMPATIBILITY.md` and the package's MIT `LICENSE`. `THIRD_PARTY_NOTICES.md`
stays in the repository; package READMEs link to dependency licenses, and
embedded icon notices remain beside their geometry in the source. Demo pages,
example Markdown, host content
configuration, tests, development scripts, caches and built demo output are
not shipped. Packed private helpers remain inaccessible as package subpaths.

Sidebar menu links keep explicit accessible names when the published icon
collapse hides their visual text. Each name defaults to its item `title`;
an explicit nonempty `ariaLabel` can replace it. The brand link uses `brand`.
The embedded `file-text` and `layout-grid` geometry follows the published icon
registry. That registry is not a public npm export; the adapter does not read
a sibling checkout at runtime or provide the entire Lucide catalog.

Sidebar items can supply a nonempty `children` array of links instead of an
`href`. The parent becomes the published submenu disclosure with a unique
target derived from the Sidebar ID and item position. `open` overrides the
initial state; when omitted, a submenu opens if it contains an active link.
Submenus support one level, preserve link labels and disabled states, and use
Bootstrap Collapse plus Moo's icon-rail flyout. The include accepts the same
item contract and defaults `railAriaLabel` to `parts.header.toggleLabel`.
Neither the adapter nor the demo adds a navigation controller
or custom CSS. The demo groups its examples into these collapsible sections.

Accessible `parts.header` labels and Layout's direct `ariaLabel` require
nonempty plain text. Empty-state copy can still be explicitly empty.

The source integrity gate parses current Markdown frontmatter through the
certified Astro host's public `astro/markdown` export, validates it with the
declared static schema and compares normalized data and retained body with
the native entry. Use the native `glob` default `retainBody: true`. Invalid
warm edits fail every development request even if Astro's watcher retains
the last valid record; valid edits recover after the native collection syncs.
When the watcher misses an edit (for example one made on the host of a
bind-mounted container), the entry still differs from its file after the
settle window. The development gate then sends Vite's watcher the missed
event for that file once (from `astro:server:setup`), so the native loader
and Astro's route data reload as after an ordinary save, before it fails
the request. Builds keep the strict gate unchanged.
This adds no replacement loader, private Astro import or parser dependency.

From the workspace root, `make ui-astro` serves the local demonstration on port 4322. Development asset sync has separate provenance; it does not change the
tracked release pin and never substitutes for the published release pin.

For an Astro-only development asset update, use `make ui-astro-sync MODE=dev UI_PACKAGE_TARBALL=/absolute/path/to/ui.tgz`. The native npm install keeps lockfile resolution enabled and uses `--no-save` so unrelated locked dependencies and tracked release inputs stay unchanged. A local correction candidate may intentionally differ from the pinned release's recorded CSS bytes; the release artifact guard must reject it. Restore the published package with `npm ci` for release checks.

The `moo()` integration separates the default build and sync Vite caches from the development cache, so these commands can run while the existing development server stays open. An explicit host `vite.cacheDir` remains unchanged; a host choosing its own cache must keep concurrent commands isolated. After a runtime upgrade, reload the browser to request the current modules. The live regression `python3 tests/test_dev_runtime_build.py` uses the existing 4322 server and checks that a build preserves public runtime responses and selected Page/Post routes.

From the repository root:

```bash
npm test
npm run check
npm run build
npm pack --workspace @wpmoo/astro --dry-run
node scripts/sync_package_baseline.mjs --check-release
node scripts/verify_astro_boundary.mjs --mode release
python3 tests/test_page_collection.py -v
python3 tests/test_visual_acceptance.py -v
python3 tests/test_shared_parts_acceptance.py -v
```

The visual test needs Python Playwright with Chromium and the existing server on port 4322; `ASTRO_BASE_URL` can point it at the same accepted surface in a packed consumer. Development layout provenance is checked separately with `node scripts/verify_astro_boundary.mjs --mode dev` against the reviewed `projects/ui/html` commit. `packages/astro/contracts/layout-surface.snapshot.json` is an integration snapshot, not a packed release file.

For an independent install, prime an isolated npm cache from the reviewed
consumer lockfiles and the current package archives. Select an existing local
Node image, then run the controller from the repository root:

```bash
node scripts/verify_packed_consumer.mjs \
  --fixture all \
  --cache /absolute/primed-cache \
  --output /absolute/empty-proof \
  --image existing-local-image
```

The controller packs one main archive and a separate external plugin archive.
It prepares authored consumers for the selected profiles, then creates an inspected container with
networking disabled, a read-only image filesystem, no published ports and only
the prepared proof root plus a read-only cache mount. No source checkout,
sibling HTML repository or installed dependency tree is mounted. It never
pulls a runtime image implicitly.

Each consumer runs strict `npm ci --offline --strict-peer-deps`, a real Astro
type check and a build. The matrix covers default, theme, UI-only, Page-only,
Post-only, optional MDX, external plugin, taxonomy, external taxonomy and
CMS-free content editing, built-in 404 and host-owned 404. Consumers check their
public imports and reject recorded private subpaths; only the MDX profile
installs that integration. The main archive includes `COMPATIBILITY.md` and its
closed surface ledger; the external fixture carries its own export map.

Schema-v2 proof retains the actual archives, locks, installed files, authored
sources, logs, loaded source paths, compiled namespaces/content and container
inspection. The independent workspace verifier compares these with its own
reviewed records; a child success flag is insufficient. Focused `--fixture`
runs are local checks, not release certification. Run
`python3 tests/test_packed_matrix.py /absolute/proof -v` for the retained matrix
and `python3 tests/test_packed_runtime.py /absolute/proof/consumer/dist -v` for
the primary built page in Chromium without a server. See
[COMPATIBILITY.md](../packages/astro/COMPATIBILITY.md) for verified runtime scope and remaining
release gates.

The exact public exports and packed files are recorded in `packages/astro/contracts/astro-public-surface.json`. The published Core export targets and hashes are recorded in `packages/astro/contracts/ui-2.5.0-package.json`. The release gate checks the registry lock, installed Core bytes, archive closure, and public export map without reading the sibling HTML checkout or using the network.

## Direct Moo Astro Starter

[astro-moo-starter](https://github.com/wpmoo-org/astro-moo-starter) is an ordinary
Astro project that consumes `@wpmoo/astro` directly. The foundation supplies the
Moo appearance, components, runtime, default site shell and content routes.
The project owns configuration, authored content, taxonomy data and assets.
It needs no copied Layout, views, navigation builder or per-language route tree.

Use `npm install`, `npm run check`, `npm run build` and `npm run dev`
in a Starter that selects a published SDK version. For a pre-release build,
prepare an external copy with the exact SDK archive.

```bash
node scripts/prepare_astro_starter.mjs \
  --starter /absolute/astro-moo-starter \
  --sdk /absolute/wpmoo-astro-0.3.0.tgz \
  --lock /absolute/ui-astro/tests/fixtures/astro-starter/package-lock.json \
  --output /absolute/empty-preview
```

Preparation keeps the portable manifest unchanged and binds the archive only
in `<output>/site`. The copied archive uses the standard name
`wpmoo-astro-0.3.0.tgz`, preserving its bytes even when the selected input path
or basename contains spaces. Its optional external lock seed preserves verified transitive
versions when an offline cache contains tarballs without package metadata.
From the prepared site, install using `npm ci --offline --strict-peer-deps
--ignore-scripts --cache /absolute/primed-cache`, then run its check/build/dev
commands. Edit the Starter source and prepare a fresh copy to refresh an archive preview.
With a registry dependency, edit and run the site directly.

`src/config.js` sets the active languages and main language, which has no URL
prefix. The SDK projects each plugin-owned native route into those languages.
Post and taxonomy descriptors set localized archive paths: `/blog` can become
`/de/beitraege`, and category paths can use a long, short or root namespace.
Changing those values needs no route-directory renaming. Root archives use the
shared root catchall, with collisions rejected by the SDK. Test-only profile
variations stay in external proof copies, outside the delivered starter.

Page/Post adapters prepare translated links and metadata on the server. MDX
receives ready-to-render `props.links`. The supplied MDX examples import the
public Button directly and use prepared named links and data labels. Assigned taxonomy terms appear as links in content;
configured grouped navigation gives each taxonomy its own sidebar submenu.
Canonical entry URLs remain independent of those assignments.

From the SDK repository, certify an independent starter copy with:

```bash
npm run verify:starter -- \
  --starter /absolute/astro-moo-starter \
  --sdk /absolute/wpmoo-astro-0.3.0.tgz \
  --cache /absolute/primed-cache \
  --output /absolute/empty-proof \
  --image "sha256:<existing-image-id>"
```

The sealed proof checks six locale/URL profiles, installed SDK/Core bytes,
compiled links/content and actual non-listening MDX development transforms.
Its independent reader runs with `python3 tests/test_astro_starter.py
/absolute/proof -v`. The controller removes its stopped temporary container
while keeping inspection records and proof files. Browser/static-host acceptance
remains separate from this offline evidence.

When reading a copied proof on a different machine, supply
`--mounted-proof-root /absolute/original/docker-proof-path` to the Python
reader. This explicitly identifies the original inspected mount; without the
option it must match the current proof directory. Archive, installed-file,
authored-source, isolation and rendered-content checks still use the retained
bytes. A copied location alone never substitutes for the original mount identity.

For an unpublished content-breadcrumb SDK trial, the controller additionally
accepts `--lock /absolute/candidate-lock.json` and
`--breadcrumb-profile content-owned`. The external lock must bind the exact
selected SDK archive; the existing integrity and dependency checks remain in
force. The opt-in profile moves the recognized legacy localized breadcrumb
preference into `parts.pageHeader` only in the six generated proof copies.
The original Starter is not edited. `request.json` and `proof.json` record the
selected preparation profile and lock-seed hash. This certifies the declared
adapted trial, not an unchanged portable Starter or permanent SDK adoption.
Without these options, the existing native preparation remains unchanged.

The former reference theme and its update/rollback receipts remain historical.
New sites use the direct starter; updating its SDK dependency preserves copied
site content and settings. Existing sites adopt starter-file changes deliberately.

## Upgrade the SDK or a plugin

Keep the application's tested package, Astro, optional integrations and lockfile
explicit. Read [COMPATIBILITY.md](../packages/astro/COMPATIBILITY.md) before updating them. Check
the application's old content/configuration first, then adopt new options
deliberately and inspect its rendered result. A dependency update does not
activate a new feature, migrate content, rename URLs or deploy the site.

## Definition-owned custom content URLs

The content type definition owns its permalink prefix. Taxonomy memberships
never become part of a Page, Post or custom content permalink. A host factory
can define Projects with translated prefixes using the existing plugin API:

```js
import { definePlugin } from "@wpmoo/astro/plugins";

export function projects() {
  return definePlugin({
    apiVersion: 1,
    id: "projects",
    label: "Projects",
    basePath: "/project",
    locales: { de: { label: "Projekte", basePath: "/projekt" } },
    contentTypes: [
      {
        id: "project",
        collection: "project",
        singleRoute: "single",
        source: {
          kind: "markdown",
          formats: ["md"],
          base: new URL("./content/project/", import.meta.url),
        },
        taxonomies: ["category", "tag"],
      },
    ],
    routes: [
      { id: "single", pattern: "/[...slug]", prerender: true, owner: "host" },
    ],
  });
}
```

The native host routes `src/pages/project/[...slug].astro` and
`src/pages/de/projekt/[...slug].astro` use the actual `routePattern` to select
`getRouteLocale(routePattern)`. They obtain canonical links from
`getEntryHref("project", entry)` and strip the locale-aware prefix produced by
`getLocaleHref()` to obtain the rest parameter. The packed consumer recipe in
`tests/fixtures/project-routes` includes the native loader, schema, shared
single Layout, translated content, SEO alternates and both route files.

An English entry slug `test-project` has `/project/test-project`; its German
translation with the same `translationKey` and slug `test-projekt` has
`/de/projekt/test-projekt`. Source IDs such as `en/test.md` remain unchanged.
A host base and trailing-slash policy apply once to these canonical URLs.
