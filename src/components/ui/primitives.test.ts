import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Badge } from "./badge";
import { buttonClasses } from "./button";

// Colour roles on the shared primitives (visual-identity ADR-0003; warm-sand ADR-0005): the main
// button is an ink pill with linen text, a softer ink only for hover; outlines in the outline role
// (≥ 3:1, tested in brand-tokens.test.ts); the Direct handoff on the sand highlight surface.

const classes = (s: string) => s.split(/\s+/);

describe("Button", () => {
  it("default is an ink pill with linen text and a softer ink on hover", () => {
    expect(classes(buttonClasses("default"))).toEqual(
      expect.arrayContaining(["rounded-full", "bg-primary", "text-primary-foreground", "hover:bg-primary-hover"]),
    );
    expect(buttonClasses("default")).not.toMatch(/\/\d+/);
  });

  it("outline draws its border in the outline role and takes the surface it sits on", () => {
    expect(classes(buttonClasses("outline"))).toEqual(
      expect.arrayContaining(["rounded-full", "border", "border-border", "bg-transparent", "text-foreground"]),
    );
  });
});

describe("Badge", () => {
  const render = (variant: "default" | "secondary" | "muted") =>
    renderToStaticMarkup(createElement(Badge, { variant }, "x"));

  it("sits on role tokens only", () => {
    expect(render("default")).toMatch(/bg-primary text-primary-foreground/);
    // Its own white plate, so the outline label stays legible on a photo (2026-12-10).
    expect(render("secondary")).toMatch(/border border-border bg-surface text-accent/);
    expect(render("muted")).toMatch(/bg-highlight text-muted-foreground/);
  });
});

describe("Direct handoff and product page", () => {
  const read = (p: string) => fs.readFileSync(path.resolve(__dirname, "../../features/catalog", p), "utf8");

  it("puts the Direct handoff on the sand highlight surface", () => {
    expect(read("components/direct-handoff.tsx")).toMatch(
      /data-testid="direct-handoff"[\s\S]*?className="[^"]*\bbg-highlight\b/,
    );
  });

  it("sets the title and the price in the oxblood serif and frames the main photo (4:5 on phones, capped from md)", () => {
    const page = read("product-page.tsx");
    expect(page).toMatch(/<h1 className="[^"]*\bfont-serif\b[^"]*\btext-accent\b[^"]*\bbreak-words\b/);
    expect(page).toMatch(/data-testid="price" className="[^"]*\bfont-serif\b[^"]*\btext-accent\b/);
    expect(page).toMatch(/className="[^"]*\baspect-4\/5\b[^"]*\bobject-cover\b[^"]*\bmd:max-h-\d+\b/);
  });
});
