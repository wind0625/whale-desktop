import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const hitTest = require('./hit-test.cjs');

const WHALE_RIGHT = { kind: 'rect', x: 398, y: 604, w: 156, h: 156 };
const WHALE_LEFT = { kind: 'rect', x: 6, y: 604, w: 156, h: 156 };

/* ------------------------------------------------------------------ */
/* defaultWhaleRegion                                                 */
/* ------------------------------------------------------------------ */

test('defaultWhaleRegion: 右侧贴边默认矩形', () => {
  assert.deepEqual(hitTest.defaultWhaleRegion('right'), [
    { kind: 'rect', x: 398, y: 604, w: 156, h: 156 },
  ]);
});

test('defaultWhaleRegion: 左侧贴边默认矩形', () => {
  assert.deepEqual(hitTest.defaultWhaleRegion('left'), [
    { kind: 'rect', x: 6, y: 604, w: 156, h: 156 },
  ]);
});

test('defaultWhaleRegion: 支持自定义窗口尺寸', () => {
  assert.deepEqual(hitTest.defaultWhaleRegion('left', 500, 600), [
    { kind: 'rect', x: 6, y: 444, w: 156, h: 156 },
  ]);
  assert.deepEqual(hitTest.defaultWhaleRegion('right', 500, 600), [
    { kind: 'rect', x: 338, y: 444, w: 156, h: 156 },
  ]);
});

/* ------------------------------------------------------------------ */
/* sanitizeHitRegions                                                 */
/* ------------------------------------------------------------------ */

test('sanitizeHitRegions: 非数组输入返回空数组', () => {
  assert.deepEqual(hitTest.sanitizeHitRegions(null), []);
  assert.deepEqual(hitTest.sanitizeHitRegions(undefined), []);
  assert.deepEqual(hitTest.sanitizeHitRegions({}), []);
  assert.deepEqual(hitTest.sanitizeHitRegions('rect'), []);
});

test('sanitizeHitRegions: 过滤非法项并规范化为纯数字对象', () => {
  const input = [
    { kind: 'rect', x: 1, y: 2, w: 3, h: 4, extra: 'drop-me' },
    { kind: 'ellipse', cx: 10, cy: 20, rx: 5, ry: 6, label: 'drop-me' },
    { kind: 'rect', x: 0, y: 0, w: 0, h: 5 },
    { kind: 'rect', x: 0, y: 0, w: 5, h: -1 },
    { kind: 'rect', x: NaN, y: 0, w: 5, h: 5 },
    { kind: 'rect', x: 0, y: 0, w: Infinity, h: 5 },
    { kind: 'rect', x: '1', y: 2, w: 3, h: 4 },
    { kind: 'ellipse', cx: 0, cy: 0, rx: -2, ry: 3 },
    { kind: 'ellipse', cx: 0, cy: 0, rx: 3, ry: 0 },
    { kind: 'ellipse', cx: 0, cy: Infinity, rx: 3, ry: 3 },
    { kind: 'ellipse', cx: '0', cy: 0, rx: 3, ry: 3 },
    { kind: 'circle', cx: 0, cy: 0, r: 3 },
    { kind: 'rect', x: 0, y: 0, w: 5 },
    null,
    42,
    'rect',
    { kind: 'rect', x: -101.5, y: 20.25, w: 10, h: 12.75 },
    { kind: 'ellipse', cx: 0.5, cy: -0.5, rx: 0.25, ry: 0.75 },
  ];

  const out = hitTest.sanitizeHitRegions(input);
  assert.deepEqual(out, [
    { kind: 'rect', x: 1, y: 2, w: 3, h: 4 },
    { kind: 'ellipse', cx: 10, cy: 20, rx: 5, ry: 6 },
    { kind: 'rect', x: -101.5, y: 20.25, w: 10, h: 12.75 },
    { kind: 'ellipse', cx: 0.5, cy: -0.5, rx: 0.25, ry: 0.75 },
  ]);
  for (const item of out) {
    assert.ok(Object.values(item).every((v) => typeof v === 'number' || v === 'rect' || v === 'ellipse'));
  }
});

/* ------------------------------------------------------------------ */
/* isPointInRegion                                                    */
/* ------------------------------------------------------------------ */

test('isPointInRegion: 矩形内部、边界与外部', () => {
  const rect = { kind: 'rect', x: 10, y: 20, w: 100, h: 50 };
  assert.equal(hitTest.isPointInRegion(50, 40, rect), true);
  assert.equal(hitTest.isPointInRegion(10, 20, rect), true);
  assert.equal(hitTest.isPointInRegion(110, 70, rect), true);
  assert.equal(hitTest.isPointInRegion(10, 70, rect), true);
  assert.equal(hitTest.isPointInRegion(110, 20, rect), true);
  assert.equal(hitTest.isPointInRegion(9.99, 40, rect), false);
  assert.equal(hitTest.isPointInRegion(110.01, 40, rect), false);
  assert.equal(hitTest.isPointInRegion(50, 19.99, rect), false);
  assert.equal(hitTest.isPointInRegion(50, 70.01, rect), false);
});

test('isPointInRegion: 椭圆内部、边界与外部', () => {
  const ellipse = { kind: 'ellipse', cx: 100, cy: 100, rx: 50, ry: 30 };
  assert.equal(hitTest.isPointInRegion(100, 100, ellipse), true);
  assert.equal(hitTest.isPointInRegion(150, 100, ellipse), true);
  assert.equal(hitTest.isPointInRegion(50, 100, ellipse), true);
  assert.equal(hitTest.isPointInRegion(100, 130, ellipse), true);
  assert.equal(hitTest.isPointInRegion(100, 70, ellipse), true);
  // 外接矩形四角在椭圆外
  assert.equal(hitTest.isPointInRegion(150, 130, ellipse), false);
  assert.equal(hitTest.isPointInRegion(50, 70, ellipse), false);
  assert.equal(hitTest.isPointInRegion(151, 100, ellipse), false);
  assert.equal(hitTest.isPointInRegion(100, 131, ellipse), false);
});

test('isPointInRegion: 未知类型或非法区域返回 false', () => {
  assert.equal(hitTest.isPointInRegion(0, 0, { kind: 'polygon', x: 0, y: 0 }), false);
  assert.equal(hitTest.isPointInRegion(0, 0, null), false);
  assert.equal(hitTest.isPointInRegion(0, 0, undefined), false);
});

/* ------------------------------------------------------------------ */
/* isCursorOverInteractive                                            */
/* ------------------------------------------------------------------ */

test('isCursorOverInteractive: 光标或窗口边界非法/在窗口外返回 false', () => {
  const bounds = { x: 0, y: 0, width: 560, height: 760 };
  const regions = [WHALE_RIGHT];

  assert.equal(hitTest.isCursorOverInteractive(null, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: 650 }, null, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: NaN, y: 650 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: Infinity }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: 650 }, { x: NaN, y: 0, width: 560, height: 760 }, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: 650 }, { x: 0, y: 0, width: 0, height: 760 }, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: 650 }, { x: 0, y: 0, width: 560, height: -1 }, regions, 'right'), false);

  // 窗口外
  assert.equal(hitTest.isCursorOverInteractive({ x: -1, y: 650 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 561, y: 650 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: -1 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: 761 }, bounds, regions, 'right'), false);

  // 窗口内非交互透明区
  assert.equal(hitTest.isCursorOverInteractive({ x: 50, y: 50 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 397, y: 650 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: 603 }, bounds, regions, 'right'), false);
});

test('isCursorOverInteractive: 命中小鲸鱼矩形（含边界）返回 true', () => {
  const bounds = { x: 0, y: 0, width: 560, height: 760 };
  const regions = [WHALE_RIGHT];
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: 650 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 398, y: 604 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 554, y: 760 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 554, y: 760 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 555, y: 760 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 554, y: 761 }, bounds, regions, 'right'), false);
});

test('isCursorOverInteractive: 命中工作台 .sign-board 矩形返回 true', () => {
  const bounds = { x: 0, y: 0, width: 560, height: 760 };
  const regions = [
    WHALE_RIGHT,
    { kind: 'rect', x: 148, y: 156, w: 404, h: 448 },
  ];
  assert.equal(hitTest.isCursorOverInteractive({ x: 200, y: 200 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 148, y: 156 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 552, y: 604 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 100, y: 200 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 200, y: 605 }, bounds, regions, 'right'), false);
});

test('isCursorOverInteractive: 命中气泡 .bubble-hit 椭圆返回 true，椭圆外角返回 false', () => {
  const bounds = { x: 0, y: 0, width: 560, height: 760 };
  const regions = [
    WHALE_RIGHT,
    { kind: 'ellipse', cx: 400, cy: 500, rx: 150, ry: 100 },
  ];
  assert.equal(hitTest.isCursorOverInteractive({ x: 400, y: 500 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 300, y: 560 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 250, y: 500 }, bounds, regions, 'right'), true);
  // 椭圆外接矩形的四角（在外接矩形内但不在椭圆内）
  assert.equal(hitTest.isCursorOverInteractive({ x: 250, y: 400 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 550, y: 600 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 551, y: 500 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 400, y: 601 }, bounds, regions, 'right'), false);
});

test('isCursorOverInteractive: 空 regions 时回退默认小鲸鱼区域（右贴边）', () => {
  const bounds = { x: 0, y: 0, width: 560, height: 760 };
  assert.equal(hitTest.isCursorOverInteractive({ x: 476, y: 682 }, bounds, [], 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 398, y: 604 }, bounds, [], 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 100, y: 682 }, bounds, [], 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 476, y: 682 }, bounds, null, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 476, y: 100 }, bounds, undefined, 'right'), false);
});

test('isCursorOverInteractive: 空 regions 时回退默认小鲸鱼区域（左贴边）', () => {
  const bounds = { x: 0, y: 0, width: 560, height: 760 };
  assert.equal(hitTest.isCursorOverInteractive({ x: 84, y: 682 }, bounds, [], 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 6, y: 604 }, bounds, [], 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 162, y: 760 }, bounds, [], 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 163, y: 682 }, bounds, [], 'left'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 476, y: 682 }, bounds, [], 'left'), false);
});

test('isCursorOverInteractive: 窗口偏移坐标（多屏/非零 bounds.x/y）正确换算', () => {
  // 负坐标副屏 + 显式 regions
  const bounds = { x: 1920, y: -300, width: 560, height: 760 };
  const regions = [
    WHALE_RIGHT,
    { kind: 'ellipse', cx: 300, cy: 200, rx: 100, ry: 60 },
  ];
  assert.equal(hitTest.isCursorOverInteractive({ x: 1920 + 450, y: -300 + 650 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 1920 + 300, y: -300 + 200 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 1920 + 50, y: -300 + 50 }, bounds, regions, 'right'), false);
  // 同一组全局坐标但窗口不在此处
  assert.equal(hitTest.isCursorOverInteractive({ x: 450, y: 650 }, bounds, regions, 'right'), false);
  // 偏移左屏 + 空 regions 回退默认左贴边
  const leftBounds = { x: -1920, y: 100, width: 560, height: 760 };
  assert.equal(hitTest.isCursorOverInteractive({ x: -1920 + 84, y: 100 + 682 }, leftBounds, [], 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: -1920 + 476, y: 100 + 682 }, leftBounds, [], 'left'), false);
  // 窗口边界的后缘（闭区间）与窗口外一像素
  const edgeRegion = [{ kind: 'rect', x: 400, y: 600, w: 160, h: 160 }];
  assert.equal(hitTest.isCursorOverInteractive({ x: -1920 + 560, y: 100 + 760 }, leftBounds, edgeRegion, 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: -1920 + 561, y: 100 + 760 }, leftBounds, edgeRegion, 'left'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: -1920 + 560, y: 100 + 761 }, leftBounds, edgeRegion, 'left'), false);
});

/* ------------------------------------------------------------------ */
/* computeBottomRightBounds                                           */
/* ------------------------------------------------------------------ */

test('computeBottomRightBounds: 计算主屏可视区域右下角坐标（含非零 workArea.x/y）', () => {
  assert.deepEqual(
    hitTest.computeBottomRightBounds({ x: 100, y: 50, width: 1920, height: 1040 }),
    { x: 1454, y: 324, width: 560, height: 760 },
  );
  assert.deepEqual(
    hitTest.computeBottomRightBounds({ x: -1920, y: 0, width: 1920, height: 1040 }, 560, 760, 6),
    { x: -566, y: 274, width: 560, height: 760 },
  );
  assert.deepEqual(
    hitTest.computeBottomRightBounds({ x: 0, y: 0, width: 1280, height: 720 }, 400, 500, 10),
    { x: 870, y: 210, width: 400, height: 500 },
  );
});

/* ------------------------------------------------------------------ */
/* computeWhaleCenter                                                 */
/* ------------------------------------------------------------------ */

test('computeWhaleCenter: left / right 下返回正确小鲸鱼屏幕中心坐标', () => {
  const bounds = { x: 100, y: 200, width: 560, height: 760 };
  assert.deepEqual(hitTest.computeWhaleCenter(bounds, 'right'), { x: 576, y: 882 });
  assert.deepEqual(hitTest.computeWhaleCenter(bounds, 'left'), { x: 184, y: 882 });
  assert.deepEqual(
    hitTest.computeWhaleCenter({ x: -300, y: -500, width: 560, height: 760 }, 'right', 560, 760, 6),
    { x: 176, y: 182 },
  );
  assert.deepEqual(
    hitTest.computeWhaleCenter(bounds, 'left', 400, 500, 10),
    { x: 188, y: 622 },
  );
});

/* ------------------------------------------------------------------ */
/* computeFreeDropBounds                                              */
/* ------------------------------------------------------------------ */

test('computeFreeDropBounds: 允许上半屏负 y 与完全拖出屏外坐标，不夹回', () => {
  const wa = { x: 0, y: 0, width: 1920, height: 1040 };
  // 上半屏负 y
  assert.deepEqual(
    hitTest.computeFreeDropBounds({ x: 1000, y: -580, width: 560, height: 760 }, 'right', wa),
    { x: 1000, y: -580, width: 560, height: 760, side: 'right', sideChanged: false },
  );
  // 完全拖出右下方屏外
  assert.deepEqual(
    hitTest.computeFreeDropBounds({ x: 5000, y: 2000, width: 560, height: 760 }, 'right', wa),
    { x: 5000, y: 2000, width: 560, height: 760, side: 'right', sideChanged: false },
  );
  // 完全拖出左上方屏外（左侧保持 side 不变）
  assert.deepEqual(
    hitTest.computeFreeDropBounds({ x: -2000, y: -900, width: 560, height: 760 }, 'left', wa),
    { x: -2000, y: -900, width: 560, height: 760, side: 'left', sideChanged: false },
  );
});

test('computeFreeDropBounds: 右半屏拖过中线到左半屏，side 切 left，x 补偿 +392 且小鲸鱼中心不变', () => {
  const wa = { x: 0, y: 0, width: 1920, height: 1040 };
  const bounds = { x: 400, y: 220, width: 560, height: 760 };
  const before = hitTest.computeWhaleCenter(bounds, 'right');
  assert.ok(before.x < wa.x + wa.width / 2);
  const drop = hitTest.computeFreeDropBounds(bounds, 'right', wa);
  assert.deepEqual(drop, { x: 792, y: 220, width: 560, height: 760, side: 'left', sideChanged: true });
  assert.equal(drop.x, bounds.x + 392);
  const after = hitTest.computeWhaleCenter(drop, 'left');
  assert.equal(after.x, before.x);
  assert.equal(after.y, before.y);
});

test('computeFreeDropBounds: 左半屏拖过中线到右半屏，side 切 right，x 补偿 -392 且小鲸鱼中心不变', () => {
  const wa = { x: 0, y: 0, width: 1920, height: 1040 };
  const bounds = { x: 900, y: 120, width: 560, height: 760 };
  const before = hitTest.computeWhaleCenter(bounds, 'left');
  assert.ok(before.x >= wa.x + wa.width / 2);
  const drop = hitTest.computeFreeDropBounds(bounds, 'left', wa);
  assert.deepEqual(drop, { x: 508, y: 120, width: 560, height: 760, side: 'right', sideChanged: true });
  assert.equal(drop.x, bounds.x - 392);
  const after = hitTest.computeWhaleCenter(drop, 'right');
  assert.equal(after.x, before.x);
  assert.equal(after.y, before.y);
});

test('computeFreeDropBounds: 同侧拖动不改变 x，sideChanged 为 false', () => {
  const wa = { x: 100, y: 0, width: 1920, height: 1040 };
  const rightBounds = { x: 1300, y: 300, width: 560, height: 760 };
  assert.deepEqual(
    hitTest.computeFreeDropBounds(rightBounds, 'right', wa),
    { x: 1300, y: 300, width: 560, height: 760, side: 'right', sideChanged: false },
  );
  const leftBounds = { x: 200, y: 50, width: 560, height: 760 };
  assert.deepEqual(
    hitTest.computeFreeDropBounds(leftBounds, 'left', wa),
    { x: 200, y: 50, width: 560, height: 760, side: 'left', sideChanged: false },
  );
  // 浮点坐标四舍五入，y 保留
  assert.deepEqual(
    hitTest.computeFreeDropBounds({ x: 1300.6, y: 300.4, width: 560, height: 760 }, 'right', wa),
    { x: 1301, y: 300, width: 560, height: 760, side: 'right', sideChanged: false },
  );
});

test('computeFreeDropBounds: allowSideFlip 为 false 时跨中线也不切 side、不偏移 x/y', () => {
  const wa = { x: 0, y: 0, width: 1920, height: 1040 };
  // 右半屏拖过中线到左半屏：保持 right，不 +392
  assert.deepEqual(
    hitTest.computeFreeDropBounds({ x: 400, y: 220, width: 560, height: 760 }, 'right', wa, 560, 760, 6, { allowSideFlip: false }),
    { x: 400, y: 220, width: 560, height: 760, side: 'right', sideChanged: false },
  );
  // 左半屏拖过中线到右半屏：保持 left，不 -392
  assert.deepEqual(
    hitTest.computeFreeDropBounds({ x: 900, y: 120, width: 560, height: 760 }, 'left', wa, 560, 760, 6, { allowSideFlip: false }),
    { x: 900, y: 120, width: 560, height: 760, side: 'left', sideChanged: false },
  );
  // 显式 allowSideFlip: true 仍按原逻辑切换
  assert.deepEqual(
    hitTest.computeFreeDropBounds({ x: 400, y: 220, width: 560, height: 760 }, 'right', wa, 560, 760, 6, { allowSideFlip: true }),
    { x: 792, y: 220, width: 560, height: 760, side: 'left', sideChanged: true },
  );
});

/* ------------------------------------------------------------------ */
/* isCursorOverInteractive：负 bounds.y / 半出屏                       */
/* ------------------------------------------------------------------ */

test('isCursorOverInteractive: 窗口 bounds.y 为负（小鲸鱼位于屏幕上沿）精准命中', () => {
  // 窗口上沿在屏幕外，小鲸鱼位于屏幕顶部 y: 24..180
  const bounds = { x: 500, y: -580, width: 560, height: 760 };
  const regions = [WHALE_RIGHT];
  // 小鲸鱼全局矩形：x 898..1054，y 24..180
  assert.equal(hitTest.isCursorOverInteractive({ x: 950, y: 100 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 898, y: 24 }, bounds, regions, 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 1054, y: 180 }, bounds, regions, 'right'), true);
  // 窗口内但位于小鲸鱼上方的透明区域
  assert.equal(hitTest.isCursorOverInteractive({ x: 950, y: 23 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 950, y: 10 }, bounds, regions, 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 897, y: 100 }, bounds, regions, 'right'), false);
  // 小鲸鱼恰好在中线附近，窗口底边以下不再命中
  assert.equal(hitTest.isCursorOverInteractive({ x: 950, y: 181 }, bounds, regions, 'right'), false);

  // 空 regions 回退默认左贴边，同样支持负 y
  const leftBounds = { x: 500, y: -700, width: 560, height: 760 };
  // 默认左贴边全局矩形：x 506..662，y -96..60
  assert.equal(hitTest.isCursorOverInteractive({ x: 580, y: 0 }, leftBounds, [], 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 580, y: 60 }, leftBounds, [], 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 580, y: 61 }, leftBounds, [], 'left'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 580, y: -97 }, leftBounds, [], 'left'), false);
});

test('isCursorOverInteractive: 窗口半出屏（左侧超出屏幕）时命中判定仍然精准', () => {
  // 窗口左边 -94px 在屏幕外，小鲸鱼左贴边全局 x: -94..62，y: 1304..1460
  const bounds = { x: -100, y: 700, width: 560, height: 760 };
  const regions = [WHALE_LEFT];
  assert.equal(hitTest.isCursorOverInteractive({ x: 0, y: 1400 }, bounds, regions, 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 62, y: 1304 }, bounds, regions, 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 62, y: 1460 }, bounds, regions, 'left'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 63, y: 1400 }, bounds, regions, 'left'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 0, y: 1303 }, bounds, regions, 'left'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 0, y: 1461 }, bounds, regions, 'left'), false);
  // 窗口内其他透明区不命中
  assert.equal(hitTest.isCursorOverInteractive({ x: 200, y: 1400 }, bounds, regions, 'left'), false);

  // 窗口右侧半出屏：小鲸鱼右贴边全局 x: 1898..2054
  const rightOut = { x: 1500, y: 200, width: 560, height: 760 };
  assert.equal(hitTest.isCursorOverInteractive({ x: 1910, y: 900 }, rightOut, [WHALE_RIGHT], 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 1898, y: 804 }, rightOut, [WHALE_RIGHT], 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 2054, y: 960 }, rightOut, [WHALE_RIGHT], 'right'), true);
  assert.equal(hitTest.isCursorOverInteractive({ x: 2055, y: 900 }, rightOut, [WHALE_RIGHT], 'right'), false);
  assert.equal(hitTest.isCursorOverInteractive({ x: 1897, y: 900 }, rightOut, [WHALE_RIGHT], 'right'), false);
});
