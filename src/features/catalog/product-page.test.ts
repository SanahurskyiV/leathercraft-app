import { describe, expect, it } from "vitest";
import { mainPhotoSizes } from "./product-page";

// The main photo's `sizes` follow its measured aspect ratio (photo-meta), so the browser fetches
// a file as wide as the photo shows in its frame: 224 px tall on phones; from md it fills the column.

describe("mainPhotoSizes", () => {
  it("on phones asks for a narrow file for a portrait photo and a wider one for a landscape photo; from md, the column", () => {
    expect(mainPhotoSizes({ width: 1350, height: 1800 })).toBe(
      "(min-width: 768px) min(50vw, 512px), min(100vw, 168px)",
    );
    expect(mainPhotoSizes({ width: 1800, height: 1200 })).toBe(
      "(min-width: 768px) min(50vw, 512px), min(100vw, 336px)",
    );
  });

  it("assumes 4:5 for a photo that has not been measured", () => {
    expect(mainPhotoSizes({})).toBe("(min-width: 768px) min(50vw, 512px), min(100vw, 180px)");
  });
});
