import assert from "node:assert/strict";
import test from "node:test";

test("расстановка декоративных кругов выполняется для типичной секции", async () => {
  const { findCirclePlacement, planCircleDrifts } = await import("../src/lib/hero-circles.ts");
  const layout = {
    size: { width: 1200, height: 360 },
    content: { left: 350, top: 80, right: 850, bottom: 270 },
    diameter: 64,
  };
  const drift = { x: 14, y: 10 };

  assert.doesNotThrow(() => {
    const placement = findCirclePlacement(layout, [], { drift });
    planCircleDrifts(layout, placement ? [placement] : [], drift);
  });
});
