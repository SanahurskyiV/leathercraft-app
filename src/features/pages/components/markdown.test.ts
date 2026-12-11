import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown, parseInline, parseMarkdown } from "./markdown";

// The text pages' Markdown (content/pages/*.json body), as the owner writes it in /admin.

describe("parseInline", () => {
  it("reads bold, italic and links, and leaves the rest as text", () => {
    expect(parseInline("**Служба:** «Нова пошта», *курсив* і [сайт](https://example.com).")).toEqual([
      { bold: ["Служба:"] },
      " «Нова пошта», ",
      { italic: ["курсив"] },
      " і ",
      { link: "https://example.com", text: ["сайт"] },
      ".",
    ]);
    expect(parseInline("50% — передплата, 1–2 дні")).toEqual(["50% — передплата, 1–2 дні"]);
  });
});

describe("parseMarkdown", () => {
  it("reads headings, paragraphs joined across lines, and lists nested by indent", () => {
    const blocks = parseMarkdown(
      "## Оплата\r\n\r\n- **Формат:** 100%.\n- Під замовлення:\n  - 50% передплата.\n  - 50% доплата.\n- З наявності.\n\nПерший рядок\nдругий рядок.\n\n1. Один\n2. Два\n",
    );
    expect(blocks).toEqual([
      { heading: 2, text: ["Оплата"] },
      {
        list: {
          ordered: false,
          items: [
            { text: [{ bold: ["Формат:"] }, " 100%."] },
            {
              text: ["Під замовлення:"],
              children: { ordered: false, items: [{ text: ["50% передплата."] }, { text: ["50% доплата."] }] },
            },
            { text: ["З наявності."] },
          ],
        },
      },
      { paragraph: ["Перший рядок другий рядок."] },
      { list: { ordered: true, items: [{ text: ["Один"] }, { text: ["Два"] }] } },
    ]);
  });

  it("maps # and ## to h2 and deeper headings to h3, under the page's h1", () => {
    expect(parseMarkdown("# A\n### B").map((b) => ("heading" in b ? b.heading : 0))).toEqual([2, 3]);
  });
});

describe("Markdown", () => {
  it("renders elements, never raw HTML from the text", () => {
    const html = renderToStaticMarkup(createElement(Markdown, { source: "## Доставка\n\n- **Служба:** <b>пошта</b>" }));
    expect(html).toMatch(/<h2 [^>]*>Доставка<\/h2>/);
    expect(html).toMatch(/<ul [^>]*><li [^>]*><strong [^>]*>Служба:<\/strong> &lt;b&gt;пошта&lt;\/b&gt;<\/li><\/ul>/);
  });
});
