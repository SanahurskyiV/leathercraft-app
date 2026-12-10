/* eslint-disable react/no-children-prop -- these props types require children, so they go in the props object (as in not-found.test.ts). */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../../../messages/en.json";
import uk from "../../../../messages/uk.json";
import { PhotoViewer, PhotoViewerTrigger } from "./photo-viewer";
import {
  applyKey,
  CENTRE,
  keyAction,
  originAt,
  pan,
  PAN_STEP,
  panKey,
  step,
  swipeStep,
  SWIPE_MIN,
  ZOOM,
} from "./photo-viewer-state";

// The product page's photo zoom: stepping wraps round, keys and swipes map to steps, and the
// server render has labelled photo buttons and an empty dialog (no large photo before a tap).

describe("step", () => {
  it.each([
    [0, 1, 3, 1],
    [2, 1, 3, 0],
    [0, -1, 3, 2],
    [1, -1, 3, 0],
    [0, 1, 1, 0],
    [0, -1, 0, 0],
  ])("from %i by %i of %i is %i", (index, delta, total, expected) => {
    expect(step(index, delta, total)).toBe(expected);
  });
});

describe("keys", () => {
  it("maps the arrows, Home and End, and nothing else", () => {
    expect(keyAction("ArrowLeft")).toBe("previous");
    expect(keyAction("ArrowRight")).toBe("next");
    expect(keyAction("Home")).toBe("first");
    expect(keyAction("End")).toBe("last");
    expect(keyAction("Enter")).toBeUndefined();
    expect(keyAction("Escape")).toBeUndefined();
  });

  it("leads to the right photo", () => {
    expect(applyKey("previous", 0, 4)).toBe(3);
    expect(applyKey("next", 3, 4)).toBe(0);
    expect(applyKey("first", 2, 4)).toBe(0);
    expect(applyKey("last", 0, 4)).toBe(3);
  });
});

describe("swipeStep", () => {
  it("steps on a clear horizontal swipe only", () => {
    expect(swipeStep(-SWIPE_MIN, 0)).toBe(1);
    expect(swipeStep(SWIPE_MIN + 10, 5)).toBe(-1);
    expect(swipeStep(SWIPE_MIN - 1, 0)).toBe(0);
    expect(swipeStep(60, 120)).toBe(0);
  });
});

const photos = [
  { src: "/images/products/a-1.jpg", alt: "Front" },
  { src: "/images/products/a-2.jpg", alt: "Side" },
];

function render(locale: "uk" | "en", messages: typeof uk) {
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale,
      messages,
      children: createElement(PhotoViewer, {
        photos,
        children: photos.map((p, i) =>
          createElement(PhotoViewerTrigger, {
            key: p.src,
            index: i,
            children: createElement("img", { src: p.src, alt: p.alt }),
          }),
        ),
      }),
    }),
  );
}

describe("PhotoViewer server render", () => {
  it.each([
    ["uk", uk, "Збільшити фото 2 з 2"],
    ["en", en, "Enlarge photo 2 of 2"],
  ] as const)("in %s labels every photo button and the closed dialog", (locale, messages, second) => {
    const html = render(locale, messages);
    const buttons = [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]);
    expect(buttons).toHaveLength(2);
    expect(buttons[1]).toContain(`aria-label="${second}"`);
    expect(buttons.every((b) => b.includes('aria-haspopup="dialog"'))).toBe(true);
    expect(html).toMatch(new RegExp(`<dialog[^>]*aria-label="${messages.ProductPage.viewer.dialog}"`));
    expect(html).not.toMatch(/<dialog[^>]*\sopen[\s=>]/);
  });

  it("renders no large photo while closed: only the page's own two images", () => {
    const html = render("uk", uk);
    expect(html.match(/<img\b/g)).toHaveLength(2);
    expect(html).toMatch(/<dialog[^>]*><\/dialog>/);
  });

  it("a trigger outside a viewer renders just the photo", () => {
    const html = renderToStaticMarkup(
      createElement(NextIntlClientProvider, {
        locale: "uk",
        messages: uk,
        children: createElement(PhotoViewerTrigger, { index: 0, children: createElement("img", { alt: "x" }) }),
      }),
    );
    expect(html).toBe('<img alt="x"/>');
  });
});

describe("zoom", () => {
  const box = { left: 100, top: 50, width: 400, height: 500 };

  it("centres on the point under the pointer, inside the photo", () => {
    expect(originAt(300, 300, box)).toEqual({ x: 50, y: 50 });
    expect(originAt(100, 50, box)).toEqual({ x: 0, y: 0 });
    expect(originAt(0, 900, box)).toEqual({ x: 0, y: 100 });
    expect(originAt(10, 10, { left: 0, top: 0, width: 0, height: 0 })).toEqual(CENTRE);
  });

  it("a drag moves the photo with the finger and stops at its edges", () => {
    // at 2.5× a 400 px wide photo can move 600 px: 60 px is a tenth of it
    expect(pan(CENTRE, -60, 0, box, 2.5)).toEqual({ x: 60, y: 50 });
    expect(pan(CENTRE, 0, 75, box, 2.5)).toEqual({ x: 50, y: 40 });
    expect(pan(CENTRE, -5000, 5000, box, 2.5)).toEqual({ x: 100, y: 0 });
    expect(pan(CENTRE, 10, 10, box, 1)).toEqual(CENTRE);
  });

  it("the arrows look round the zoomed photo by PAN_STEP and stop at its edges", () => {
    expect(panKey(CENTRE, "ArrowLeft")).toEqual({ x: 50 - PAN_STEP, y: 50 });
    expect(panKey(CENTRE, "ArrowDown")).toEqual({ x: 50, y: 50 + PAN_STEP });
    expect(panKey({ x: 100, y: 0 }, "ArrowRight")).toEqual({ x: 100, y: 0 });
    expect(panKey({ x: 100, y: 0 }, "ArrowUp")).toEqual({ x: 100, y: 0 });
    expect(panKey(CENTRE, "Home")).toBeUndefined();
    expect(ZOOM).toBeGreaterThan(1);
  });
});
