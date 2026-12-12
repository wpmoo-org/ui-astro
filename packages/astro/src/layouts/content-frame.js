const columns = {
  md: {
    2: ["col-md-10", "col-md-2"],
    3: ["col-md-9", "col-md-3"],
    4: ["col-md-8", "col-md-4"],
    5: ["col-md-7", "col-md-5"],
    6: ["col-md-6", "col-md-6"],
  },
  lg: {
    2: ["col-lg-10", "col-lg-2"],
    3: ["col-lg-9", "col-lg-3"],
    4: ["col-lg-8", "col-lg-4"],
    5: ["col-lg-7", "col-lg-5"],
    6: ["col-lg-6", "col-lg-6"],
  },
  xl: {
    2: ["col-xl-10", "col-xl-2"],
    3: ["col-xl-9", "col-xl-3"],
    4: ["col-xl-8", "col-xl-4"],
    5: ["col-xl-7", "col-xl-5"],
    6: ["col-xl-6", "col-xl-6"],
  },
  xxl: {
    2: ["col-xxl-10", "col-xxl-2"],
    3: ["col-xxl-9", "col-xxl-3"],
    4: ["col-xxl-8", "col-xxl-4"],
    5: ["col-xxl-7", "col-xxl-5"],
    6: ["col-xxl-6", "col-xxl-6"],
  },
};
const responsive = {
  md: {
    first: "order-md-1",
    last: "order-md-2",
    trigger: "d-md-none",
    visible: "d-md-block",
    sticky: "sticky-md-top",
  },
  lg: {
    first: "order-lg-1",
    last: "order-lg-2",
    trigger: "d-lg-none",
    visible: "d-lg-block",
    sticky: "sticky-lg-top",
  },
  xl: {
    first: "order-xl-1",
    last: "order-xl-2",
    trigger: "d-xl-none",
    visible: "d-xl-block",
    sticky: "sticky-xl-top",
  },
  xxl: {
    first: "order-xxl-1",
    last: "order-xxl-2",
    trigger: "d-xxl-none",
    visible: "d-xxl-block",
    sticky: "sticky-xxl-top",
  },
};
export function contentFrameClasses(aside, dir = "ltr") {
  const sizes = columns[aside.breakpoint]?.[aside.columns];
  if (!sizes || !["ltr", "rtl"].includes(dir))
    throw new TypeError("Invalid content frame options");
  const rules = responsive[aside.breakpoint];
  const first = (aside.side === "left") === (dir === "ltr");
  const before = aside.mobile === "collapse-before";
  return {
    main: [
      "col-12",
      sizes[0],
      before ? "order-2" : "order-1",
      first ? rules.last : rules.first,
    ],
    aside: [
      "col-12",
      sizes[1],
      before ? "order-1" : "order-2",
      first ? rules.first : rules.last,
      // A pinned group needs the aside to stretch to the row height.
      ...(aside.stickyLast > 0 ? [] : ["align-self-start"]),
      ...(aside.sticky ? [rules.sticky] : []),
      ...(aside.mobile === "hidden" ? ["d-none", rules.visible] : []),
    ],
    trigger: rules.trigger,
    visible: rules.visible,
  };
}

const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const rawTags = new Set(["script", "style", "textarea", "title"]);
// Children that render no box: they never count towards `stickyLast`.
const boxless = new Set(["script", "style", "template", "link", "meta", "noscript"]);
const tagStart = /<(\/?)([A-Za-z][A-Za-z0-9:-]*)/y;

/**
 * Splits rendered aside HTML before its last `count` top-level element
 * children (scripts, styles and similar box-less elements are not counted and
 * stay with the following content). Returns null when there is nothing to pin
 * or the HTML is not balanced enough to split safely; the caller then renders
 * the aside unchanged.
 */
export function splitAsideChildren(html, count) {
  if (!Number.isInteger(count) || count <= 0 || typeof html !== "string") return null;
  const children = [];
  const stack = [];
  let start = 0;
  let index = 0;
  while (index < html.length) {
    if (html.startsWith("<!--", index)) {
      const end = html.indexOf("-->", index + 4);
      if (end < 0) return null;
      index = end + 3;
      continue;
    }
    if (html[index] !== "<") {
      index += 1;
      continue;
    }
    tagStart.lastIndex = index;
    const match = tagStart.exec(html);
    if (!match) {
      index += 1;
      continue;
    }
    let end = index + match[0].length;
    let quote = "";
    for (; end < html.length; end += 1) {
      const char = html[end];
      if (quote) {
        if (char === quote) quote = "";
      } else if (char === '"' || char === "'") quote = char;
      else if (char === ">") break;
    }
    if (end >= html.length) return null;
    const name = match[2].toLowerCase();
    const next = end + 1;
    if (match[1]) {
      if (stack.pop() !== name) return null;
      if (stack.length === 0) children.push({ start, name });
      index = next;
      continue;
    }
    if (stack.length === 0) start = index;
    const selfClosing = html[end - 1] === "/";
    if (voidTags.has(name) || selfClosing) {
      // HTML ignores "/>" on a non-void element and keeps it open; only
      // SVG and MathML content closes that way. Splitting there would move
      // the pinned group into the open element, so render unchanged.
      const foreign =
        name === "svg" || name === "math" || stack.some((open) => open === "svg" || open === "math");
      if (selfClosing && !voidTags.has(name) && !foreign) return null;
      if (stack.length === 0) children.push({ start, name });
      index = next;
      continue;
    }
    stack.push(name);
    index = next;
    if (rawTags.has(name)) {
      const close = html.toLowerCase().indexOf(`</${name}`, index);
      if (close < 0) return null;
      index = close;
    }
  }
  if (stack.length) return null;
  const boxes = children.filter((child) => !boxless.has(child.name));
  if (boxes.length === 0) return null;
  const at = boxes[Math.max(0, boxes.length - count)].start;
  return { before: html.slice(0, at), pinned: html.slice(at) };
}
