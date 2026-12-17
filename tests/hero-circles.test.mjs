import assert from "node:assert/strict";
import test from "node:test";

test("расстановка декоративных кругов выполняется для типичной секции", async () => {
  const { findCirclePosition } = await import("../src/lib/hero-circles.ts");

  assert.doesNotThrow(() =>
    findCirclePosition(
      {
        size: { width: 1200, height: 360 },
        content: { left: 350, top: 80, right: 850, bottom: 270 },
      },
      [],
    ),
  );
});
