export type Point = { x: number; y: number };
type Size = { width: number; height: number };
type Rect = { left: number; top: number; right: number; bottom: number };
type Layout = { size: Size; content: Rect };

export const circleDiameter = 32;
export const labelSize = { width: 32, height: 16 };
const gap = 16;
const horizontalGap = 32;
const radius = circleDiameter / 2;
const inset = radius + gap;
const horizontalInset = radius + horizontalGap;
const labelGap = 4;
const labelOffsets: Point[] = [
  { x: radius + labelGap + labelSize.width / 2, y: 0 },
  { x: -radius - labelGap - labelSize.width / 2, y: 0 },
  { x: 0, y: -radius - labelGap - labelSize.height / 2 },
  { x: 0, y: radius + labelGap + labelSize.height / 2 },
];

export type CirclePlacement = { point: Point; label: Point };

function distanceToRect({ x, y }: Point, content: Rect) {
  const dx = Math.max(content.left - x, 0, x - content.right);
  const dy = Math.max(content.top - y, 0, y - content.bottom);
  return Math.hypot(dx, dy);
}

function isCirclePositionValid({ x, y }: Point, { size: { width, height }, content }: Layout) {
  return (
    x >= horizontalInset &&
    x <= width - horizontalInset &&
    y >= inset &&
    y <= height - inset &&
    distanceToRect({ x, y }, content) >= inset
  );
}

function labelRect({ x, y }: Point): Rect {
  return {
    left: x - labelSize.width / 2,
    top: y - labelSize.height / 2,
    right: x + labelSize.width / 2,
    bottom: y + labelSize.height / 2,
  };
}

function overlap(a: Rect, b: Rect, clearance: number) {
  return (
    a.left < b.right + clearance &&
    a.right > b.left - clearance &&
    a.top < b.bottom + clearance &&
    a.bottom > b.top - clearance
  );
}

function isLabelPositionValid(
  { point, label }: CirclePlacement,
  { size, content }: Layout,
  occupied: CirclePlacement[],
) {
  const bounds = labelRect(label);
  return (
    bounds.left >= horizontalGap &&
    bounds.right <= size.width - horizontalGap &&
    bounds.top >= gap &&
    bounds.bottom <= size.height - gap &&
    !overlap(bounds, content, gap) &&
    occupied.every((other) => {
      const otherBounds = labelRect(other.label);
      return (
        distanceToRect(other.point, bounds) >= radius + labelGap &&
        distanceToRect(point, otherBounds) >= radius + labelGap &&
        !overlap(bounds, otherBounds, labelGap)
      );
    })
  );
}

export function isCirclePlacementValid(placement: CirclePlacement, layout: Layout) {
  return (
    isCirclePositionValid(placement.point, layout) && isLabelPositionValid(placement, layout, [])
  );
}

export function findCirclePlacement(
  layout: Layout,
  occupied: CirclePlacement[],
  previous?: Point,
): CirclePlacement | undefined {
  for (const point of candidatePositions(layout)) {
    if (
      !isCirclePositionValid(point, layout) ||
      (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < gap) ||
      occupied.some(
        (other) =>
          Math.hypot(other.point.x - point.x, other.point.y - point.y) < circleDiameter + gap,
      )
    )
      continue;

    for (const offset of labelOffsets) {
      const placement = { point, label: { x: point.x + offset.x, y: point.y + offset.y } };
      if (isLabelPositionValid(placement, layout, occupied)) return placement;
    }
  }
}

function* candidatePositions(layout: Layout): Generator<Point> {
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

  for (let attempt = 0; attempt < 32; attempt++) {
    const start = Math.floor(Math.random() * regions.length);
    for (let index = 0; index < regions.length; index++) {
      const region = regions[(start + index) % regions.length]!;
      yield {
        x: region.left + Math.random() * (region.right - region.left),
        y: region.top + Math.random() * (region.bottom - region.top),
      };
    }

    // Include the area around the content's corners, not covered by the four bands.
    yield {
      x: left + Math.random() * (right - left),
      y: top + Math.random() * (bottom - top),
    };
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
        yield { x: Math.min(from + column, to), y };
      }
    }
  }
}
