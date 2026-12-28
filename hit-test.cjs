'use strict';

const WHALE_SIZE = 156;
const EDGE_MARGIN = 6;
const WHALE_SIDE_SHIFT = 392;

function defaultWhaleRegion(side, winW = 560, winH = 760) {
  return [{ kind: 'rect', x: side === 'left' ? EDGE_MARGIN : winW - EDGE_MARGIN - WHALE_SIZE, y: winH - WHALE_SIZE, w: WHALE_SIZE, h: WHALE_SIZE }];
}

function sanitizeHitRegions(regions) {
  if (!Array.isArray(regions)) return [];
  const out = [];
  for (const item of regions) {
    if (!item || typeof item !== 'object') continue;
    if (item.kind === 'rect') {
      const { x, y, w, h } = item;
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        out.push({ kind: 'rect', x, y, w, h });
      }
    } else if (item.kind === 'ellipse') {
      const { cx, cy, rx, ry } = item;
      if (Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(rx) && Number.isFinite(ry) && rx > 0 && ry > 0) {
        out.push({ kind: 'ellipse', cx, cy, rx, ry });
      }
    }
  }
  return out;
}

function isPointInRegion(x, y, region) {
  if (!region || typeof region !== 'object') return false;
  if (region.kind === 'rect') {
    return x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h;
  }
  if (region.kind === 'ellipse') {
    return ((x - region.cx) / region.rx) ** 2 + ((y - region.cy) / region.ry) ** 2 <= 1;
  }
  return false;
}

function isCursorOverInteractive(cursor, bounds, regions, fallbackSide) {
  if (
    !cursor ||
    !bounds ||
    !Number.isFinite(cursor.x) ||
    !Number.isFinite(cursor.y) ||
    !Number.isFinite(bounds.x) ||
    !Number.isFinite(bounds.y) ||
    !Number.isFinite(bounds.width) ||
    !Number.isFinite(bounds.height) ||
    bounds.width <= 0 ||
    bounds.height <= 0
  ) {
    return false;
  }
  if (
    cursor.x < bounds.x ||
    cursor.x > bounds.x + bounds.width ||
    cursor.y < bounds.y ||
    cursor.y > bounds.y + bounds.height
  ) {
    return false;
  }
  const localX = cursor.x - bounds.x;
  const localY = cursor.y - bounds.y;
  const activeRegions = Array.isArray(regions) && regions.length > 0
    ? regions
    : defaultWhaleRegion(fallbackSide, bounds.width, bounds.height);
  return activeRegions.some((r) => isPointInRegion(localX, localY, r));
}

function computeBottomRightBounds(workArea, winW = 560, winH = 760, edgeMargin = 6) {
  return {
    x: Math.round(workArea.x + workArea.width - winW - edgeMargin),
    y: Math.round(workArea.y + workArea.height - winH - edgeMargin),
    width: winW,
    height: winH,
  };
}

function computeWhaleCenter(bounds, side, winW = 560, winH = 760, edgeMargin = 6) {
  const whaleLocalX = side === 'left' ? edgeMargin : winW - edgeMargin - WHALE_SIZE;
  return {
    x: bounds.x + whaleLocalX + WHALE_SIZE / 2,
    y: bounds.y + winH - WHALE_SIZE / 2,
  };
}

function computeFreeDropBounds(bounds, currentSide, workArea, winW = 560, winH = 760, edgeMargin = 6, opts = {}) {
  if (opts && opts.allowSideFlip === false) {
    return {
      x: Math.round(bounds.x),
      y: Math.round(bounds.y),
      width: winW,
      height: winH,
      side: currentSide,
      sideChanged: false,
    };
  }
  const center = computeWhaleCenter(bounds, currentSide, winW, winH, edgeMargin);
  const nextSide = center.x < workArea.x + workArea.width / 2 ? 'left' : 'right';
  const shift = winW - 2 * edgeMargin - WHALE_SIZE;
  const sideChanged = nextSide !== currentSide;
  const nextX = sideChanged ? (nextSide === 'left' ? bounds.x + shift : bounds.x - shift) : bounds.x;
  return {
    x: Math.round(nextX),
    y: Math.round(bounds.y),
    width: winW,
    height: winH,
    side: nextSide,
    sideChanged,
  };
}

module.exports = {
  defaultWhaleRegion,
  sanitizeHitRegions,
  isPointInRegion,
  isCursorOverInteractive,
  computeBottomRightBounds,
  computeWhaleCenter,
  computeFreeDropBounds,
  WHALE_SIZE,
  EDGE_MARGIN,
  WHALE_SIDE_SHIFT,
};
