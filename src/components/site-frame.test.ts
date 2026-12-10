import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

// The shared site frame (spec AC-03, AC-07; ADR-0004): presentational server components that
// take every string, the home link and the Instagram handle as props.

const HANDLE = "test.handle_1";
const PROFILE = `https://www.instagram.com/${HANDLE}/`;
const links = (html: string) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1]);

describe("SiteHeader", () => {
  const html = renderToStaticMarkup(
    createElement(SiteHeader, {
      brandName: "Pundyk Leathercraft",
      homeHref: "/ua/",
      catalogHref: "/ua/catalog/",
      catalogLabel: "Каталог",
      instagramHandle: HANDLE,
      instagramLabel: "Instagram",
      profileLabel: "Наш профіль в Instagram:",
    }),
  );

  it("is a light bar of fixed height with a hairline below that stays on one line", () => {
    const header = /<header[^>]*class="([^"]*)"/.exec(html)?.[1].split(" ") ?? [];
    expect(header).toEqual(
      expect.arrayContaining(["bg-background/95", "text-foreground", "border-b", "border-divider"]),
    );
    expect(html).toMatch(/class="[^"]*\bh-16\b[^"]*\bflex-nowrap\b/);
  });

  it("links the logo to the home page, then the catalog and the brand's single Instagram profile, nothing else", () => {
    expect(links(html)).toEqual(["/ua/", "/ua/catalog/", PROFILE]);
    expect(html).toMatch(/<a\b[^>]*href="\/ua\/catalog\/"[^>]*>Каталог<\/a>/);
    expect(html).toMatch(/<a\b[^>]*href="\/ua\/"[^>]*>\s*<span data-brand-logo/);
    expect(html).toContain("Pundyk Leathercraft");
  });

  it("names the profile link for screen readers and shows the Instagram glyph instead of the word below 640 px", () => {
    expect(html).toMatch(
      /<a\b[^>]*aria-label="Наш профіль в Instagram: @test\.handle_1"[^>]*>\s*<span class="hidden sm:inline">Instagram<\/span>/,
    );
    expect(html).toMatch(/<svg data-instagram-glyph=""[^>]*aria-hidden="true"[^>]*class="size-5 sm:hidden"/);
  });

  it("gives every link a touch target of at least 44 px", () => {
    for (const [a] of html.matchAll(/<a\b[^>]*>/g)) expect(a).toMatch(/\bmin-h-11\b/);
  });

  it("uses a custom link component for the home link when one is passed", () => {
    const Home = ({ href, children }: { href: string; children?: ReactNode }) =>
      createElement("a", { href: `/locale-aware${href}`, "data-home": "" }, children);
    const custom = renderToStaticMarkup(
      createElement(SiteHeader, {
        brandName: "B",
        homeHref: "/",
        catalogHref: "/catalog/",
        catalogLabel: "Catalog",
        instagramHandle: HANDLE,
        instagramLabel: "Instagram",
        profileLabel: "Profile:",
        HomeLink: Home,
      }),
    );
    expect(links(custom)).toEqual(["/locale-aware/", "/locale-aware/catalog/", PROFILE]);
  });
});

describe("SiteFooter", () => {
  const blocks = [
    { lang: "uk", delivery: "Доставка лише по Україні.", home: { href: "/ua/", label: "На головну" } },
    {
      lang: "en",
      delivery: "We deliver within Ukraine only; no international shipping.",
      home: { href: "/en/", label: "Back to home" },
    },
  ];

  it("shows the brand name, the same single profile and one delivery note per language block", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        brandName: "Pundyk Leathercraft",
        instagramHandle: HANDLE,
        profileLabel: "Profile:",
        blocks,
      }),
    );
    expect(/<footer[^>]*class="([^"]*)"/.exec(html)?.[1]).toMatch(/\bbg-primary\b.*\btext-primary-foreground\b/);
    expect(html).toContain("Pundyk Leathercraft");
    expect(html).toContain(`@${HANDLE}`);
    expect(links(html)).toEqual([PROFILE, "/ua/", "/en/"]);
    expect(html).toMatch(/<p lang="uk"[^>]*>Доставка лише по Україні\.<\/p>/);
    expect(html).toMatch(/<p lang="en"[^>]*>We deliver within Ukraine only; no international shipping\.<\/p>/);
  });

  it("shows every social profile as a named icon link, Instagram first", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        brandName: "Pundyk Leathercraft",
        instagramHandle: HANDLE,
        profileLabel: "Profile:",
        blocks: [{ lang: "uk", delivery: "Доставка лише по Україні." }],
        socials: [
          { network: "instagram", name: "Instagram", handle: HANDLE, href: PROFILE },
          { network: "threads", name: "Threads", handle: "t", href: "https://www.threads.com/@t" },
          { network: "tiktok", name: "TikTok", handle: "k.k", href: "https://www.tiktok.com/@k.k" },
        ],
        socialLabel: "Ми в соцмережах",
        socialProfileLabel: "Наш профіль у {network}",
      }),
    );
    expect(links(html)).toEqual([PROFILE, "https://www.threads.com/@t", "https://www.tiktok.com/@k.k", PROFILE]);
    expect(html).toContain('aria-label="Ми в соцмережах"');
    expect(html).toContain('aria-label="Наш профіль у Threads: @t"');
    expect(html).toContain('aria-label="Наш профіль у TikTok: @k.k"');
    expect(html.match(/data-social-glyph="(\w+)"/g)).toHaveLength(3);
    for (const [a] of html.matchAll(/<a [^>]*aria-label="Наш профіль[^>]*>/g)) expect(a).toMatch(/\bsize-11\b/);
  });

  it("links only to the profile when the blocks carry no home link", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        brandName: "Pundyk Leathercraft",
        instagramHandle: HANDLE,
        profileLabel: "Profile:",
        blocks: [{ lang: "uk", delivery: "Доставка лише по Україні." }],
      }),
    );
    expect(links(html)).toEqual([PROFILE]);
    expect(html.match(/Доставка/g)).toHaveLength(1);
  });
});
