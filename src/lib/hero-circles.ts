export type Point = { x: number; y: number };
type Size = { width: number; height: number };
type Rect = { left: number; top: number; right: number; bottom: number };
type Layout = { size: Size; content: Rect };

export const labelSize = { width: 32, height: 16 };
const gap = 16;
const horizontalGap = 32;
const labelGap = 4;
const randomAttempts = 32;
const stationary: Point = { x: 0, y: 0 };

export type CirclePlacement = { point: Point; label: Point; diameter: number };
type MovingPlacement = { placement: CirclePlacement; drift: Point };

function distanceToRect({ x, y }: Point, bounds: Rect, drift = stationary) {
  const dx = Math.max(bounds.left - x - drift.x, 0, x - bounds.right - drift.x);
  const dy = Math.max(bounds.top - y - drift.y, 0, y - bounds.bottom - drift.y);
  return Math.hypot(dx, dy);
}

function isCirclePositionValid(
  { x, y }: Point,
  { size: { width, height }, content }: Layout,
  diameter: number,
  drift = stationary,
) {
  const inset = diameter / 2 + gap;
  const horizontalInset = diameter / 2 + horizontalGap;
  return (
    x >= horizontalInset + drift.x &&
    x <= width - horizontalInset - drift.x &&
    y >= inset + drift.y &&
    y <= height - inset - drift.y &&
    distanceToRect({ x, y }, content, drift) >= inset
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

function overlap(a: Rect, b: Rect, clearance: number, drift = stationary) {
  return (
    a.left < b.right + clearance + drift.x &&
    a.right > b.left - clearance - drift.x &&
    a.top < b.bottom + clearance + drift.y &&
    a.bottom > b.top - clearance - drift.y
  );
}

function isLabelPositionValid(
  { point, label, diameter }: CirclePlacement,
  { size, content }: Layout,
  drift = stationary,
) {
  const bounds = labelRect(label);
  return (
    bounds.left >= horizontalGap + drift.x &&
    bounds.right <= size.width - horizontalGap - drift.x &&
    bounds.top >= gap + drift.y &&
    bounds.bottom <= size.height - gap - drift.y &&
    distanceToRect(point, bounds) + 1e-6 >= diameter / 2 + labelGap &&
    !overlap(bounds, content, gap, drift)
  );
}

function stayApart(a: MovingPlacement, b: MovingPlacement) {
  const drift = { x: a.drift.x + b.drift.x, y: a.drift.y + b.drift.y };
  const { point, label, diameter } = a.placement;
  const { point: otherPoint, label: otherLabel, diameter: otherDiameter } = b.placement;
  const radius = diameter / 2;
  const otherRadius = otherDiameter / 2;
  const bounds = labelRect(label);
  const otherBounds = labelRect(otherLabel);
  const dx = Math.max(0, Math.abs(point.x - otherPoint.x) - drift.x);
  const dy = Math.max(0, Math.abs(point.y - otherPoint.y) - drift.y);
  return (
    Math.hypot(dx, dy) >= radius + otherRadius + gap &&
    distanceToRect(otherPoint, bounds, drift) >= otherRadius + labelGap &&
    distanceToRect(point, otherBounds, drift) >= radius + labelGap &&
    !overlap(bounds, otherBounds, labelGap, drift)
  );
}

function fitsInMotion(candidate: MovingPlacement, layout: Layout, occupied: MovingPlacement[]) {
  const { placement, drift } = candidate;
  return (
    isCirclePositionValid(placement.point, layout, placement.diameter, drift) &&
    isLabelPositionValid(placement, layout, drift) &&
    occupied.every((other) => stayApart(candidate, other))
  );
}

export function isCirclePlacementValid(
  placement: CirclePlacement,
  layout: Layout,
  occupied: CirclePlacement[] = [],
) {
  return fitsInMotion(
    { placement, drift: stationary },
    layout,
    occupied.map((other) => ({ placement: other, drift: stationary })),
  );
}

export function findCirclePlacement(
  layout: Layout,
  occupied: CirclePlacement[],
  { diameter, previous, drift = stationary }: { diameter: number; previous?: Point; drift?: Point },
): CirclePlacement | undefined {
  const radius = diameter / 2;
  const horizontal = radius + labelGap + labelSize.width / 2;
  const vertical = radius + labelGap + labelSize.height / 2;
  const labelOffsets = [
    { x: horizontal, y: 0 },
    { x: -horizontal, y: 0 },
    { x: 0, y: -vertical },
    { x: 0, y: vertical },
  ];
  const stationaryNeighbors = occupied.map((placement) => ({ placement, drift: stationary }));
  const movingNeighbors = occupied.map((placement) => ({ placement, drift }));
  let fallback: CirclePlacement | undefined;
  let candidates = 0;
  for (const point of candidatePositions(layout, diameter)) {
    if (++candidates > randomAttempts * 5 && fallback) return fallback;
    if (!isCirclePositionValid(point, layout, diameter)) continue;
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < gap) continue;

    for (const offset of labelOffsets) {
      const placement = {
        point,
        label: { x: point.x + offset.x, y: point.y + offset.y },
        diameter,
      };
      if (fitsInMotion({ placement, drift }, layout, movingNeighbors)) return placement;
      if (
        !fallback &&
        fitsInMotion({ placement, drift: stationary }, layout, stationaryNeighbors)
      ) {
        fallback = placement;
      }
    }
  }
  return fallback;
}

export function planCircleDrifts(layout: Layout, placements: CirclePlacement[], limit: Point) {
  const tracks = placements.map((placement) => ({ placement, drift: stationary }));

  // Reserve each avatar and label's entire path, not just its position this frame.
  for (const track of tracks) {
    const others = tracks.filter((other) => other !== track);
    const fits = (drift: Point) =>
      fitsInMotion({ placement: track.placement, drift }, layout, others);
    const balanced = largestFit(1, (amount) => fits({ x: limit.x * amount, y: limit.y * amount }));
    const y = limit.y * balanced;
    const x = largestFit(limit.x, (amount) => fits({ x: amount, y }));
    track.drift = { x, y: largestFit(limit.y, (amount) => fits({ x, y: amount })) };
  }

  return tracks.map(({ drift }) => drift);
}

function largestFit(limit: number, fits: (value: number) => boolean) {
  if (fits(limit)) return limit;
  let min = 0;
  let max = limit;
  for (let attempt = 0; attempt < 6; attempt++) {
    const middle = (min + max) / 2;
    if (fits(middle)) min = middle;
    else max = middle;
  }
  return min;
}

function* candidatePositions(layout: Layout, diameter: number): Generator<Point> {
  const {
    size: { width, height },
    content,
  } = layout;
  const inset = diameter / 2 + gap;
  const horizontalInset = diameter / 2 + horizontalGap;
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

  for (let attempt = 0; attempt < randomAttempts; attempt++) {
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
