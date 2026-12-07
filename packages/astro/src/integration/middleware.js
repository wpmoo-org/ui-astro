import { defineMiddleware } from "astro:middleware";
import { validateSiteContent } from "../context/index.js";
import { runDevContentGate } from "../content/integrity.js";

// A request that waited for the content store renders through a rewrite to
// its own URL, so Astro routes it again with the current entries.
export const onRequest = defineMiddleware((context, next) =>
  runDevContentGate(validateSiteContent, next, {
    rerender: () => next(`${context.url.pathname}${context.url.search}`),
  }),
);
