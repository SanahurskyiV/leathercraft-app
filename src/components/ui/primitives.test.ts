import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Badge } from "./badge";
import { buttonClasses } from "./button";

// Colour roles of spec §1 on the shared primitives (ADR-0003): main buttons terracotta with
// cream text, darker terracotta only for hover, outlines in the outline role (≥ 3:1, tested in
// brand-tokens.test.ts), the Direct handoff on the cream highlight surface.

const classes = (s: string) => s.split(/\s+/);

describe("Button", () => {
  it("default is terracotta with cream text and darker terracotta on hover", () => {
    expect(classes(buttonClasses("default"))).toEqual(
      expect.arrayContaining(["bg-primary", "text-primary-foreground", "hover:bg-primary-hover"]),
    );
    expect(buttonClasses("default")).not.toMatch(/\/\d+/);
  });

  it("outline draws its border in the outline role on a white surface", () => {
    expect(classes(buttonClasses("outline"))).toEqual(
      expect.arrayContaining(["border", "border-border", "bg-background", "text-primary"]),
    );
  });
});

describe("Badge", () => {
  const render = (variant: "default" | "secondary" | "muted") =>
    renderToStaticMarkup(createElement(Badge, { variant }, "x"));

  it("sits on role tokens only", () => {
    expect(render("default")).toMatch(/bg-primary text-primary-foreground/);
    expect(render("secondary")).toMatch(/border border-primary text-primary/);
    expect(render("muted")).toMatch(/border border-border bg-highlight text-muted-foreground/);
  });
});

describe("Direct handoff and product page", () => {
  const read = (p: string) => fs.readFileSync(path.resolve(__dirname, "../../features/catalog", p), "utf8");

  it("puts the Direct handoff on the cream highlight surface", () => {
    expect(read("components/direct-handoff.tsx")).toMatch(
      /data-testid="direct-handoff"[\s\S]*?className="[^"]*\bbg-highlight\b/,
    );
  });

  it("sets the title and price in terracotta serif and caps the main photo on phones and desktops", () => {
    const page = read("product-page.tsx");
    expect(page).toMatch(/<h1 className="[^"]*\bfont-serif\b[^"]*\btext-primary\b[^"]*\bbreak-words\b/);
    expect(page).toMatch(/data-testid="price" className="[^"]*\bfont-serif\b[^"]*\btext-primary\b/);
    expect(page).toMatch(/className="[^"]*\bmax-h-\d+\b[^"]*\bobject-contain\b[^"]*\bmd:max-h-\d+\b/);
  });
});
