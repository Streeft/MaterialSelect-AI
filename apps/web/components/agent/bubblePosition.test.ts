import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PLACE,
  band,
  nearestSide,
  placeAfterDrop,
  placeAfterKey,
  readPlace,
  writePlace,
} from "./bubblePosition";

beforeEach(() => window.localStorage.clear());

describe("bubblePosition (D-266)", () => {
  it("rests on the nearest side, at the height it was dropped", () => {
    expect(nearestSide(10, 1000)).toBe("left");
    expect(nearestSide(990, 1000)).toBe("right");
    // The middle line counts as the second half.
    expect(nearestSide(500, 1000)).toBe("right");
    // Track from 72 to 672 (the bubble's top edge), bubble 56 tall.
    expect(placeAfterDrop(40, 72 + 28, 1000, 72, 672, 56)).toEqual({ side: "left", y: 0 });
    expect(placeAfterDrop(960, 372 + 28, 1000, 72, 672, 56)).toEqual({ side: "right", y: 0.5 });
    expect(placeAfterDrop(960, 520, 1000, 72, 672, 56)).toEqual({ side: "right", y: 0.7 });
    // Past either end it stops at the end.
    expect(placeAfterDrop(40, -200, 1000, 72, 672, 56).y).toBe(0);
    expect(placeAfterDrop(40, 5000, 1000, 72, 672, 56).y).toBe(1);
    // A track that could not be measured keeps it at the bottom.
    expect(placeAfterDrop(40, 300, 1000, Number.NaN, Number.NaN, 56).y).toBe(1);
  });

  it("walks the edge and switches sides with the arrow keys, and ignores the rest", () => {
    expect(placeAfterKey({ side: "right", y: 1 }, "ArrowLeft")).toEqual({ side: "left", y: 1 });
    expect(placeAfterKey({ side: "left", y: 0.5 }, "ArrowUp")).toEqual({ side: "left", y: 0.4 });
    expect(placeAfterKey({ side: "left", y: 0.5 }, "ArrowDown")).toEqual({ side: "left", y: 0.6 });
    expect(placeAfterKey({ side: "right", y: 1 }, "ArrowRight")).toBeNull();
    expect(placeAfterKey({ side: "right", y: 1 }, "ArrowDown")).toBeNull();
    expect(placeAfterKey({ side: "right", y: 0 }, "ArrowUp")).toBeNull();
    expect(placeAfterKey({ side: "right", y: 1 }, "Enter")).toBeNull();
  });

  it("names the third of the edge for the screen reader", () => {
    expect(band(0)).toBe("top");
    expect(band(0.5)).toBe("middle");
    expect(band(1)).toBe("bottom");
  });

  it("keeps the place on the device and refuses a value of another shape", () => {
    expect(readPlace()).toEqual(DEFAULT_PLACE);
    writePlace({ side: "left", y: 0.42 });
    expect(readPlace()).toEqual({ side: "left", y: 0.42 });
    window.localStorage.setItem("msai.agent.place", JSON.stringify({ side: "middle", y: 2 }));
    expect(readPlace()).toEqual(DEFAULT_PLACE);
    window.localStorage.setItem("msai.agent.place", "{not json");
    expect(readPlace()).toEqual(DEFAULT_PLACE);
  });

  it("carries a corner chosen in the four-corner version over", () => {
    window.localStorage.setItem("msai.agent.corner", "top-left");
    expect(readPlace()).toEqual({ side: "left", y: 0 });
    writePlace({ side: "right", y: 0.3 });
    expect(window.localStorage.getItem("msai.agent.corner")).toBeNull();
  });
});
