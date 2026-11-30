import { expect, it } from "vitest";
import { roadSigns } from "./theory";
import { ROAD_SIGN_COUNT } from "./signCount";

it("matches the number of road signs Learn teaches", () => {
  expect(ROAD_SIGN_COUNT).toBe(roadSigns.length);
});
