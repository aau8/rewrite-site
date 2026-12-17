export type Point = { x: number; y: number };
type Size = { width: number; height: number };
type Rect = { left: number; top: number; right: number; bottom: number };
type Layout = { size: Size; content: Rect };

export const circleDiameter = 32;
const gap = 16;
const inset = circleDiameter / 2 + gap;
const horizontalInset = circleDiameter / 2 + 32;

export function isCirclePositionValid(
  { x, y }: Point,
  { size: { width, height }, content }: Layout,
  occupied: Point[],
): boolean {
  const dx = Math.max(content.left - x, 0, x - content.right);
  const dy = Math.max(content.top - y, 0, y - content.bottom);

  return (
    x >= horizontalInset &&
    x <= width - horizontalInset &&
    y >= inset &&
    y <= height - inset &&
    Math.hypot(dx, dy) >= inset &&
    occupied.every((point) => Math.hypot(point.x - x, point.y - y) >= circleDiameter + gap)
  );
}

export function findCirclePosition(
  layout: Layout,
  occupied: Point[],
  previous?: Point,
): Point | undefined {
  const {
    size: { width, height },
    content,
  } = layout;
  const left = horizontalInset;
  const top = inset;
  const right = width - horizontalInset;
  const bottom = height - inset;
  if (right < left || bottom < top) return;

  const middleTop = Math.max(top, content.top - inset);
  const middleBottom = Math.min(bottom, content.bottom + inset);
  const regions = [
    { left, top, right, bottom: Math.min(bottom, middleTop) },
    { left, top: Math.max(top, middleBottom), right, bottom },
    { left, top: middleTop, right: Math.min(right, content.left - inset), bottom: middleBottom },
    { left: Math.max(left, content.right + inset), top: middleTop, right, bottom: middleBottom },
  ].filter((region) => region.right >= region.left && region.bottom >= region.top);

  function isAvailable(point: Point) {
    return (
      (!previous || Math.hypot(point.x - previous.x, point.y - previous.y) >= gap) &&
      isCirclePositionValid(point, layout, occupied)
    );
  }

  for (let attempt = 0; attempt < 32; attempt++) {
    const start = Math.floor(Math.random() * regions.length);
    for (let index = 0; index < regions.length; index++) {
      const region = regions[(start + index) % regions.length]!;
      const point = {
        x: region.left + Math.random() * (region.right - region.left),
        y: region.top + Math.random() * (region.bottom - region.top),
      };
      if (isAvailable(point)) return point;
    }

    // Include the area around the content's corners, not covered by the four bands.
    const point = {
      x: left + Math.random() * (right - left),
      y: top + Math.random() * (bottom - top),
    };
    if (isAvailable(point)) return point;
  }

  // Check narrow gaps that random sampling can miss, including the frame edges.
  for (let row = 0; row <= Math.ceil(bottom - top); row++) {
    const y = Math.min(top + row, bottom);
    const dy = Math.max(content.top - y, 0, y - content.bottom);
    const clearance = Math.sqrt(Math.max(0, inset ** 2 - dy ** 2));
    const ranges: [number, number][] =
      clearance === 0
        ? [[left, right]]
        : [
            [left, Math.min(right, content.left - clearance)],
            [Math.max(left, content.right + clearance), right],
          ];

    for (const [from, to] of ranges) {
      if (from > to) continue;
      for (let column = 0; column <= Math.ceil(to - from); column++) {
        const point = { x: Math.min(from + column, to), y };
        if (isAvailable(point)) return point;
      }
    }
  }
}
