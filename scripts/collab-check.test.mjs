import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runChecks, checkMarkdownLinks, main, MAX_INBOX_BYTES } from './check-collab.mjs';

const scriptPath = fileURLToPath(new URL('./check-collab.mjs', import.meta.url));

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'whale-collab-check-'));
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}

function fullTaskCard(overrides = {}) {
  const fields = {
    id: 'T-20261230-01',
    title: '完善独立审查卡',
    type: 'M',
    state: 'review',
    priority: 'P1',
    owner: 'lead',
    executor: 'slot-1',
    worktree: 'slot-1',
    branch: 'feat/review-card',
    spec: 'docs/方案/审查卡.md',
    prototype: 'null',
    acceptance: 'npm test',
    user_checklist: 'docs/验收/用户验收清单-2026-12-30-审查卡.md',
    gate: '[code]',
    approval: '"无"',
    created: '2026-12-30',
    updated: '2026-12-30',
    next_check: '2026-12-31',
    ...overrides,
  };
  return [
    '---',
    ...Object.entries(fields).map(([key, value]) => `${key}: ${value}`),
    '---',
    '# T-20261230-01 · 完善独立审查卡',
    '',
    '## 目标',
    '让独立审查成为一键动作。',
  ].join('\n');
}

test('协作卫生检查: 合规回执、完整任务卡和有效本地链接全部通过', () => {
  const dir = makeTmpDir();
  try {
    const project = path.join(dir, 'project');
    const station = path.join(dir, 'station');
    write(path.join(project, 'docs', '任务卡', 'T-20261230-01.md'), fullTaskCard());
    write(path.join(project, 'docs', '任务卡', 'T-20261230-02.md'), [
      '---',
      'id: T-20261230-02',
      'title: 修正文案错字',
      'type: S',
      'state: ready',
      'priority: P2',
      'owner: lead',
      'executor: 待派',
      'updated: 2026-12-30',
      '---',
      '',
      '## 验收命令',
      '`node --test` 通过。',
    ].join('\n'));
    write(path.join(project, 'docs', '中文 指南.md'), '# 指南\n\n[回首页](../README.md)\n');
    write(path.join(project, 'docs', 'guide.md'), '# Guide\n');
    write(path.join(project, 'README.md'), [
      '# 演示项目',
      '',
      '[中文指南](docs/%E4%B8%AD%E6%96%87%20%E6%8C%87%E5%8D%97.md)',
      '[Guide](docs/guide.md)',
      '[外链](https://example.com/not-a-local-file)',
      '[锚点](#demo)',
      '`[代码里的示例](docs/not-a-real-link.md)`',
      '',
      '```md',
      '[围栏代码块里的示例](docs/not-a-real-link-either.md)',
      '```',
    ].join('\n'));
    const valid = {
      sessionId: 's-valid',
      workspace: '演示项目',
      agent: 'DeepSeek',
      title: '补齐交付说明',
      state: 'done',
      mode: 'light',
      activeRoles: [],
      summary: '交付说明已补齐',
      evidence: 'npm test 48/48 通过；截图 D:/shots/demo.png',
      ruledOut: '',
      assumptions: '',
      nextAction: '等独立审查',
      artifactPath: 'D:/work/demo/out.md',
      updatedAt: new Date().toISOString(),
    };
    write(path.join(station, 'inbox', 's-valid.json'), JSON.stringify(valid));

    const report = runChecks({ projectDir: project, stationDir: station });
    assert.equal(report.ok, true, JSON.stringify(report.issues, null, 2));
    assert.equal(report.errors, 0);
    assert.equal(report.tasks.valid, 2);
    assert.equal(report.tasks.files, 2);
    assert.equal(report.receipts.valid, 1);
    assert.equal(report.receipts.files, 1);
    assert.equal(report.docs.links, 3);
    assert.equal(report.issues.length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('回执检查: 完工必须有实证，口头占位、格式错误、超 64KB 与 team 空装配均报错', () => {
  const dir = makeTmpDir();
  try {
    const project = path.join(dir, 'project');
    const station = path.join(dir, 'station');
    fs.mkdirSync(project, { recursive: true });
    const inbox = path.join(station, 'inbox');
    fs.mkdirSync(inbox, { recursive: true });
    const now = new Date().toISOString();
    const base = {
      sessionId: 's', workspace: '演示', agent: 'AI', title: '任务', state: 'done', mode: 'light',
      activeRoles: [], summary: '做完了', updatedAt: now,
    };
    const put = (name, data) => fs.writeFileSync(path.join(inbox, `${name}.json`), JSON.stringify(data), 'utf8');
    put('s-bare', { ...base, sessionId: 's-bare' });
    put('s-placeholder', { ...base, sessionId: 's-placeholder', evidence: '已完成。' });
    put('s-claim', { ...base, sessionId: 's-claim', evidence: '已完成优化' });
    put('s-na', { ...base, sessionId: 's-na', evidence: 'N/A' });
    put('s-team-empty', { ...base, sessionId: 's-team-empty', state: 'running', mode: 'team', evidence: '复现日志 D:/logs/x.txt' });
    put('s-badfields', {
      ...base, sessionId: 's-badfields', state: 'shipped', mode: 'turbo', activeRoles: 'not-array',
      updatedAt: 'yesterday', evidence: ['not', 'string'], summary: '',
    });
    fs.writeFileSync(path.join(inbox, 's-broken-json.json'), '{not-json', 'utf8');
    fs.writeFileSync(path.join(inbox, 's-huge.json'), JSON.stringify({ ...base, summary: '长'.repeat(MAX_INBOX_BYTES) }), 'utf8');

    const report = runChecks({ projectDir: project, stationDir: station, links: false });
    assert.equal(report.ok, false);
    assert.equal(report.receipts.files, 8);
    const byFile = (name) => report.issues.filter((issue) => issue.file === `inbox/${name}.json`).map((issue) => issue.message);
    assert.ok(byFile('s-bare').some((m) => m.includes('state=done 但缺少有效 evidence')));
    for (const name of ['s-placeholder', 's-claim', 's-na']) {
      assert.ok(byFile(name).some((m) => m.includes('state=done 但缺少有效 evidence')), `${name} 的口头占位不应通过`);
    }
    assert.ok(byFile('s-team-empty').some((m) => m.includes('mode=team 时 activeRoles 必须填')));
    const bad = byFile('s-badfields').join('\n');
    for (const expected of ['state 只能是', 'mode 只能是', 'activeRoles 必须是数组', 'updatedAt 不是可解析', 'summary', 'evidence 必须是字符串']) {
      assert.ok(bad.includes(expected), `应报字段问题：${expected}\n${bad}`);
    }
    assert.ok(byFile('s-broken-json').some((m) => m.includes('JSON 格式错误')));
    assert.ok(byFile('s-huge').some((m) => m.includes('超过小鲸鱼 64KB 上限')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('任务卡检查: 发现缺必填项、模板占位、非法 ID/日期/枚举，S 轻卡可把验收写进正文', () => {
  const dir = makeTmpDir();
  try {
    const project = path.join(dir, 'project');
    const station = path.join(dir, 'station');
    const cards = path.join(project, 'docs', '任务卡');
    write(path.join(cards, 'T-20261230-01.md'), [
      '---',
      'id: T-2026-1',
      'title: <动词开头的短句>',
      'type: XL',
      'state: started',
      'priority: P9',
      'owner: lead',
      'executor: <执行助手>',
      'acceptance: ...',
      'updated: 2026-13-40',
      '---',
      '',
      '# 坏卡',
      '',
      '正文还在，但任务卡字段不合格。',
    ].join('\n'));
    write(path.join(cards, 'T-20261230-02.md'), fullTaskCard({ next_check: '2026-12-99', branch: 'feat/...' }));
    write(path.join(cards, 'README.md'), '说明文件不参与校验');

    const report = runChecks({ projectDir: project, stationDir: station, links: false });
    assert.equal(report.ok, false);
    assert.equal(report.tasks.files, 2);
    assert.equal(report.tasks.valid, 0);
    const messages = report.issues.map((i) => i.message);
    for (const expected of [
      '缺少必填 frontmatter 字段 worktree',
      '字段 title 仍为模板占位值',
      '字段 executor 仍为模板占位值',
      '字段 acceptance 仍为模板占位值',
      'id 格式应为 T-YYYYMMDD-NN',
      'type 只能是 S/M/L/ops/research',
      'state 只能是',
      'priority 只能是 P0/P1/P2/P3',
      'updated 必须是有效日期 YYYY-MM-DD',
      '字段 branch 仍为模板占位值',
      'next_check 必须是有效日期 YYYY-MM-DD',
    ]) {
      assert.ok(messages.some((m) => m.includes(expected)), `应报：${expected}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('死链检查: 只报正文中的本地断链，忽略外链、锚点与代码示例', () => {
  const dir = makeTmpDir();
  try {
    const project = path.join(dir, 'project');
    write(path.join(project, 'docs', '存在.md'), '# 存在\n');
    write(path.join(project, 'README.md'), [
      '# 项目',
      '[有效](docs/%E5%AD%98%E5%9C%A8.md#section)',
      '[死链](docs/不存在.md)',
      '[外链](https://example.com/missing.md)',
      '[锚点](#项目)',
      '`[行内代码](docs/不算.md)`',
      '```md',
      '[围栏](docs/也不算.md)',
      '```',
    ].join('\n'));
    const issues = [];
    const stats = checkMarkdownLinks(project, issues);
    assert.equal(stats.files, 2);
    assert.equal(stats.links, 2);
    assert.equal(issues.length, 1);
    assert.ok(issues[0].file.startsWith('README.md:'));
    assert.ok(issues[0].message.includes('docs/不存在.md'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI: 问题清单可读，--json 可机读，失败时退出码为 1', () => {
  const dir = makeTmpDir();
  try {
    const project = path.join(dir, 'project');
    const station = path.join(dir, 'station');
    fs.mkdirSync(project, { recursive: true });
    write(path.join(station, 'inbox', 's-bare.json'), JSON.stringify({
      sessionId: 's-bare', workspace: '演示', agent: 'AI', title: '任务', state: 'done', mode: 'light',
      activeRoles: [], summary: '口头完成', updatedAt: new Date().toISOString(),
    }));
    const jsonRun = spawnSync(process.execPath, [scriptPath, '--project', project, '--station', station, '--json'], { encoding: 'utf8' });
    assert.equal(jsonRun.status, 1, jsonRun.stderr);
    const report = JSON.parse(jsonRun.stdout);
    assert.equal(report.ok, false);
    assert.equal(report.errors, 1);
    assert.ok(report.issues[0].message.includes('state=done 但缺少有效 evidence'));

    const textRun = spawnSync(process.execPath, [scriptPath, '--project', project, '--station', station], { encoding: 'utf8' });
    assert.equal(textRun.status, 1);
    assert.ok(textRun.stdout.includes('小鲸鱼协作卫生检查：未通过'));
    assert.ok(textRun.stdout.includes('1 个错误'));

    const help = spawnSync(process.execPath, [scriptPath, '--help'], { encoding: 'utf8' });
    assert.equal(help.status, 0);
    assert.ok(help.stdout.includes('--station'));
    const badArg = spawnSync(process.execPath, [scriptPath, '--wat'], { encoding: 'utf8' });
    assert.equal(badArg.status, 2);
    assert.ok(badArg.stderr.includes('未知参数'));
    assert.equal(typeof main, 'function');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
