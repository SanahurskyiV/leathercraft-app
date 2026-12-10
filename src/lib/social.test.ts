import { describe, expect, it } from "vitest";
import { socialProfiles, threadsUrl, tiktokUrl } from "./social";

describe("socialProfiles", () => {
  it("builds the Threads and TikTok profile URLs from the handles", () => {
    expect(threadsUrl("pundyk_leathercraft")).toBe("https://www.threads.com/@pundyk_leathercraft");
    expect(tiktokUrl("pundyk.leathercraft")).toBe("https://www.tiktok.com/@pundyk.leathercraft");
  });

  it("lists Instagram first, then only the networks the settings name", () => {
    expect(socialProfiles({ instagramHandle: "a" }).map((s) => s.network)).toEqual(["instagram"]);
    const all = socialProfiles({ instagramHandle: "a", threadsHandle: "b", tiktokHandle: "c.d" });
    expect(all.map((s) => [s.network, s.href])).toEqual([
      ["instagram", "https://www.instagram.com/a/"],
      ["threads", "https://www.threads.com/@b"],
      ["tiktok", "https://www.tiktok.com/@c.d"],
    ]);
  });
});
