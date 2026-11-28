import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PART_PHOTOS } from "./photos";

const files = Object.values(PART_PHOTOS).flatMap((p) => [
  p.src,
  ...(p.srcSet ?? "").split(",").map((s) => s.trim().split(" ")[0]).filter(Boolean),
]);

describe("RPK photos", () => {
  it("every photo file exists in public/", () => {
    for (const f of files) expect(existsSync(resolve(process.cwd(), "public" + f)), f).toBe(true);
  });

  it("file names carry no car brand or model", () => {
    for (const f of files) expect(f).not.toMatch(/axia|perodua/i);
  });
});
