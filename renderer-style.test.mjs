import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('./renderer.css', import.meta.url), 'utf8');

test('放大版字号联动: 通讯站会话卡片、工作区条与定制浮层全部使用统一字号变量', () => {
  // 这些区块曾遗漏迁移，硬编码 px 导致点「放大」后标题/实证/按钮字号不变。
  const selectors = [
    '.sb-ws-tool', '.sb-ws-pill', '.sb-ws-cnt', '.hub-q-btn',
    '.st-ws-tag', '.st-title', '.st-state', '.st-clear-btn', '.st-dismiss',
    '.onboard-hd', '.onboard-close', '.onboard-txt',
    '.st-sum', '.st-evidence', '.st-meta', '.st-btn', '.ws-chip',
    '.cust-title', '.cust-intro', '.cust-dim-t', '.cust-dim-h', '.cust-copy-btn',
  ];
  for (const selector of selectors) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
    assert.ok(match, `缺少样式块：${selector}`);
    assert.match(
      match[1],
      /font-size:\s*(?:calc\()?var\(--fs-(?:kpi|title|body|sub|tag)\)/,
      `${selector} 的字号应跟随 --fs-* 变量，放大版才会同步放大`,
    );
  }
  assert.match(css, /\.stage\.size-large\s*\{[^}]*--fs-title:\s*15\.5px/);
  assert.match(css, /\.stage\.size-large\s*\{[^}]*--fs-sub:\s*13px/);
});
