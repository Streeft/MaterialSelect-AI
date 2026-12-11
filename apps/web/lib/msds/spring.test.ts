import { describe, expect, it } from "vitest";
import { SPRING, stepSpring } from "./motion";

/**
 * D-269 (E2E): at 30 fps the single Euler step per frame diverged — the panel's
 * counters showed "−443.838,7%" for a catalog of 8 materials. Whatever the frame
 * length, the spring must stay between its start and target (damping ratio 1
 * never overshoots) and settle on the target.
 */
function run(preset: { stiffness: number; dampingRatio: number }, frame: number, seconds: number) {
  const damping = preset.dampingRatio * 2 * Math.sqrt(preset.stiffness);
  const st = { value: 0, velocity: 0 };
  let min = 0;
  let max = 0;
  for (let t = 0; t < seconds; t += frame) {
    stepSpring(st, 100, preset.stiffness, damping, frame);
    min = Math.min(min, st.value);
    max = Math.max(max, st.value);
  }
  return { ...st, min, max };
}

describe("stepSpring", () => {
  for (const fps of [30, 60, 144]) {
    for (const name of ["effectsFast", "effectsDefault", "effectsSlow"] as const) {
      it(`${name} a ${fps} fps vai de 0 a 100 sem passar do alvo`, () => {
        const r = run(SPRING[name], 1 / fps, 2);
        expect(r.min).toBeGreaterThanOrEqual(0);
        expect(r.max).toBeLessThanOrEqual(100.001);
        expect(r.value).toBeCloseTo(100, 2);
      });
    }
  }

  it("as molas espaciais ultrapassam pouco e assentam, mesmo a 30 fps", () => {
    const r = run(SPRING.spatialFast, 1 / 30, 3);
    expect(r.min).toBeGreaterThanOrEqual(0);
    expect(r.max).toBeLessThan(130);
    expect(r.value).toBeCloseTo(100, 2);
  });
});
