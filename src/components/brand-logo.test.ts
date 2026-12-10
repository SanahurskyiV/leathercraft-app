import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BrandLogo, BrandLogoView } from "./brand-logo";

// BrandLogo (spec AC-04, ADR-0002): a fixed-size logo area holding the inline wordmark SVG, or
// the brand name as text when the build has no wordmark. The box is identical in both states.

const NAME = "Pundyk Leathercraft";
const BOX = /^<span data-brand-logo="" class="([^"]*)"/;

function boxClasses(html: string): string[] {
  const m = BOX.exec(html);
  expect(m, html).not.toBeNull();
  return m![1].split(" ");
}

const wordmark = createElement("path", { d: "M0 0h10v10H0z" });

describe("BrandLogo", () => {
  it("without a wordmark shows the brand name as text in a fixed-size box", () => {
    const html = renderToStaticMarkup(createElement(BrandLogoView, { name: NAME }));
    const classes = boxClasses(html);
    expect(classes).toEqual(expect.arrayContaining(["h-10", "w-36", "sm:w-44", "overflow-hidden"]));
    expect(html).toContain(`>${NAME}</span>`);
    expect(html).toContain("font-serif");
    expect(html).not.toContain("<svg");
  });

  it("with a wordmark renders an accessible currentColor svg in the same box", () => {
    const fallback = boxClasses(renderToStaticMarkup(createElement(BrandLogoView, { name: NAME })));
    const html = renderToStaticMarkup(createElement(BrandLogoView, { name: NAME, wordmark }));
    expect(boxClasses(html)).toEqual(fallback);
    const svg = /<svg[^>]*>/.exec(html)?.[0] ?? "";
    expect(svg).toContain('data-wordmark=""');
    expect(svg).toContain('role="img"');
    expect(svg).toContain(`aria-label="${NAME}"`);
    expect(svg).toContain('fill="currentColor"');
    expect(html).toContain('<path d="M0 0h10v10H0z"></path>');
    // the screen reader reads the brand name once: no visible duplicate next to the svg
    expect(html.split(NAME)).toHaveLength(2);
  });

  it("is a server component that renders the built-in slot (text fallback until T12)", () => {
    const html = renderToStaticMarkup(createElement(BrandLogo, { name: NAME }));
    expect(boxClasses(html)).toEqual(boxClasses(renderToStaticMarkup(createElement(BrandLogoView, { name: NAME }))));
    expect(html).toContain(NAME);
  });
});
