import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

// The shared site frame (spec AC-03, AC-07; ADR-0004): presentational server components that
// take every string, the home link and the social profiles as props.

const HANDLE = "test\.handle_1";
const PROFILE = `https://www.instagram.com/${HANDLE}/`;
const links = (html: string) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1]);

const SOCIALS = [
  { network: "instagram", name: "Instagram", handle: HANDLE, href: PROFILE },
  { network: "threads", name: "Threads", handle: "t", href: "https://www.threads.com/@t" },
  { network: "tiktok", name: "TikTok", handle: "k.k", href: "https://www.tiktok.com/@k.k" },
] as const;
const SOCIAL_LINKS = SOCIALS.map((s) => s.href);

describe("SiteHeader", () => {
  const html = renderToStaticMarkup(
    createElement(SiteHeader, {
      brandName: "Pundyk Leathercraft",
      homeHref: "/ua/",
      catalogHref: "/ua/catalog/",
      catalogLabel: "Каталог",
      socials: [...SOCIALS],
      socialLabel: "Ми в соцмережах",
      socialProfileLabel: "Наш профіль у {network}",
    }),
  );

  it("is a light bar of fixed height with a hairline below that stays on one line", () => {
    const header = /<header[^>]*class="([^"]*)"/.exec(html)?.[1].split(" ") ?? [];
    expect(header).toEqual(
      expect.arrayContaining(["bg-background/95", "text-foreground", "border-b", "border-divider"]),
    );
    expect(html).toMatch(/class="[^"]*\bh-16\b[^"]*\bflex-nowrap\b/);
  });

  it("links the logo to the home page, then the catalog and every social profile, Instagram first, nothing else", () => {
    expect(links(html)).toEqual(["/ua/", "/ua/catalog/", ...SOCIAL_LINKS]);
    expect(html).toMatch(/<a\b[^>]*href="\/ua\/catalog\/"[^>]*>Каталог<\/a>/);
    expect(html).toMatch(/<a\b[^>]*href="\/ua\/"[^>]*>\s*<span data-brand-logo/);
    expect(html).toContain("Pundyk Leathercraft");
  });

  it("hides the profiles on phones, shows glyphs from 640 px and names from 1024 px", () => {
    expect(html).toMatch(/<ul aria-label="Ми в соцмережах" class="hidden [^"]*\bsm:flex\b/);
    for (const [name, handle] of [
      ["Instagram", "test\\.handle_1"],
      ["Threads", "t"],
      ["TikTok", "k\\.k"],
    ]) {
      expect(html).toMatch(
        new RegExp(
          `<a\\b[^>]*aria-label="Наш профіль у ${name}: @${handle}"[^>]*>\\s*<span class="hidden lg:inline">${name}</span>`,
        ),
      );
    }
    const glyphs = [...html.matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]).filter((t) => t.includes("data-social-glyph"));
    expect(glyphs.map((t) => /data-social-glyph="(\w+)"/.exec(t)?.[1])).toEqual(["instagram", "threads", "tiktok"]);
    for (const t of glyphs) {
      expect(t).toContain('aria-hidden="true"');
      expect(t).toContain('class="size-5 lg:hidden"');
    }
  });

  it("gives every link a touch target at least 44 px high", () => {
    for (const [a] of html.matchAll(/<a\b[^>]*>/g)) expect(a).toMatch(/\bmin-h-11\b/);
  });

  it("shows only the profiles it is given", () => {
    const one = renderToStaticMarkup(
      createElement(SiteHeader, {
        brandName: "B",
        homeHref: "/ua/",
        catalogHref: "/ua/catalog/",
        catalogLabel: "Каталог",
        socials: [SOCIALS[0]],
        socialLabel: "S",
        socialProfileLabel: "{network}",
      }),
    );
    expect(links(one)).toEqual(["/ua/", "/ua/catalog/", PROFILE]);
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
        socials: [...SOCIALS],
        socialLabel: "Social",
        socialProfileLabel: "Our {network} profile",
        HomeLink: Home,
      }),
    );
    expect(links(custom)).toEqual(["/locale-aware/", "/locale-aware/catalog/", ...SOCIAL_LINKS]);
  });
});

describe("SiteFooter", () => {
  const blocks = [
    {
      lang: "uk",
      delivery: "Доставка «Новою поштою» по Україні та за кордон.",
      home: { href: "/ua/", label: "На головну" },
    },
    {
      lang: "en",
      delivery: "Delivery by Nova Post across Ukraine and abroad.",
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
    expect(html).toMatch(/<p lang="uk"[^>]*>Доставка «Новою поштою» по Україні та за кордон\.<\/p>/);
    expect(html).toMatch(/<p lang="en"[^>]*>Delivery by Nova Post across Ukraine and abroad\.<\/p>/);
  });

  it("shows every social profile as a named icon link, Instagram first", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        brandName: "Pundyk Leathercraft",
        instagramHandle: HANDLE,
        profileLabel: "Profile:",
        blocks: [{ lang: "uk", delivery: "Доставка «Новою поштою» по Україні та за кордон." }],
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

  it("links to the text pages of each language block in a named list", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        brandName: "Pundyk Leathercraft",
        instagramHandle: HANDLE,
        profileLabel: "Profile:",
        blocks: [
          {
            lang: "uk",
            delivery: "Доставка.",
            pages: {
              label: "Інформація",
              links: [
                { href: "/ua/delivery/", label: "Доставка та оплата" },
                { href: "/ua/about/", label: "Про мене" },
              ],
            },
          },
        ],
      }),
    );
    expect(links(html)).toEqual([PROFILE, "/ua/delivery/", "/ua/about/"]);
    expect(html).toMatch(/<nav lang="uk" aria-label="Інформація">/);
    expect(html).toContain(">Доставка та оплата</a>");
  });

  it("links only to the profile when the blocks carry no home link", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        brandName: "Pundyk Leathercraft",
        instagramHandle: HANDLE,
        profileLabel: "Profile:",
        blocks: [{ lang: "uk", delivery: "Доставка «Новою поштою» по Україні та за кордон." }],
      }),
    );
    expect(links(html)).toEqual([PROFILE]);
    expect(html.match(/Доставка/g)).toHaveLength(1);
  });
});
