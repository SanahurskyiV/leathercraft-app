import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";

describe("sanity", () => {
  it("routes Ukrainian as the primary locale and English as the second", () => {
    expect(routing.defaultLocale).toBe("uk");
    expect(routing.locales).toEqual(["uk", "en"]);
  });
});
