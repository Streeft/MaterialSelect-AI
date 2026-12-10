import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_CORNER,
  cornerAfterKey,
  nearestCorner,
  readCorner,
  writeCorner,
} from "./bubblePosition";

beforeEach(() => window.localStorage.clear());

describe("bubblePosition (D-266)", () => {
  it("rests in the corner nearest to where it was dropped", () => {
    expect(nearestCorner(10, 10, 1000, 800)).toBe("top-left");
    expect(nearestCorner(990, 10, 1000, 800)).toBe("top-right");
    expect(nearestCorner(10, 790, 1000, 800)).toBe("bottom-left");
    expect(nearestCorner(990, 790, 1000, 800)).toBe("bottom-right");
    // The middle line counts as the second half.
    expect(nearestCorner(500, 400, 1000, 800)).toBe("bottom-right");
  });

  it("moves between corners with the arrow keys, and ignores the rest", () => {
    expect(cornerAfterKey("bottom-right", "ArrowLeft")).toBe("bottom-left");
    expect(cornerAfterKey("bottom-left", "ArrowUp")).toBe("top-left");
    expect(cornerAfterKey("top-left", "ArrowRight")).toBe("top-right");
    expect(cornerAfterKey("top-right", "ArrowDown")).toBe("bottom-right");
    expect(cornerAfterKey("bottom-right", "ArrowRight")).toBeNull();
    expect(cornerAfterKey("bottom-right", "Enter")).toBeNull();
  });

  it("keeps the corner on the device and refuses a value of another shape", () => {
    expect(readCorner()).toBe(DEFAULT_CORNER);
    writeCorner("top-left");
    expect(readCorner()).toBe("top-left");
    window.localStorage.setItem("msai.agent.corner", "middle");
    expect(readCorner()).toBe(DEFAULT_CORNER);
  });
});
