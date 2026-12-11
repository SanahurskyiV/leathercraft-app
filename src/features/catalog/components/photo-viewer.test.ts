/* eslint-disable react/no-children-prop -- these props types require children, so they go in the props object (as in not-found.test.ts). */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../../../messages/en.json";
import uk from "../../../../messages/uk.json";
import { PhotoViewer, PhotoViewerTrigger } from "./photo-viewer";
import { applyKey, keyAction, step, swipeStep, SWIPE_MIN } from "./photo-viewer-state";

// The product page's photo viewer: stepping wraps round, keys and swipes map to steps, and the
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
