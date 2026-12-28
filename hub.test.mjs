import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const hub = require('./hub.cjs');

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'whale-hub-test-'));
}

test('listWorkspaces: 支持多工作区清单并自动跳过 disabled 项', () => {
  const list = hub.listWorkspaces({
    localConfig: {
      workspaces: [
        { id: 'proj-a', name: '方案库', projectDir: 'D:/tmp/a' },
        { id: 'proj-b', name: '工具箱', projectDir: 'D:/tmp/b', enabled: false },
        { id: 'proj-c', name: '小鲸鱼', projectDir: 'D:/tmp/c', color: '#db2777' },
      ],
    },
  });
  assert.equal(list.length, 2);
  assert.equal(list[0].id, 'proj-a');
  assert.equal(list[0].name, '方案库');
  assert.equal(list[1].id, 'proj-c');
  assert.equal(list[1].color, '#db2777');
});

test('readStationSessions: 按 blocked > waiting > running > done 排序并过滤损坏文件', () => {
  const dir = makeTmpDir();
  try {
    const inbox = path.join(dir, 'inbox');
    fs.mkdirSync(inbox, { recursive: true });
    const nowMs = Date.now();
    fs.writeFileSync(path.join(inbox, 's-done.json'), JSON.stringify({
      sessionId: 's-done', workspace: 'A项目', title: '整理纪要', state: 'done', summary: '已出稿',
      updatedAt: new Date(nowMs - 1000).toISOString(),
    }));
    fs.writeFileSync(path.join(inbox, 's-block.json'), JSON.stringify({
      sessionId: 's-block', workspace: 'B项目', title: '接口联调', state: 'blocked', summary: '缺测试账号',
      updatedAt: new Date(nowMs - 5000).toISOString(),
    }));
    fs.writeFileSync(path.join(inbox, 's-wait.json'), JSON.stringify({
      sessionId: 's-wait', workspace: 'A项目', title: '方案定稿', state: 'waiting', summary: '等你二选一',
      updatedAt: new Date(nowMs - 2000).toISOString(),
    }));
    fs.writeFileSync(path.join(inbox, 'broken.json'), '{not-valid-json');

    const sessions = hub.readStationSessions({ stationDir: dir, nowMs });
    assert.equal(sessions.length, 3);
    assert.deepEqual(sessions.map((s) => s.state), ['blocked', 'waiting', 'done']);
    assert.equal(sessions[0].workspace, 'B项目');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('接入指令、接力卡与五维定制提示词生成完整', () => {
  const dir = makeTmpDir();
  try {
    const phone = hub.buildPhoneCardPrompt({ stationDir: dir, sessionId: 'demo-1' });
    assert.ok(phone.includes('新会话接入指令'));
    assert.ok(phone.includes('demo-1.json'));
    assert.ok(fs.existsSync(path.join(dir, 'inbox')));

    const cfgPath = path.join(dir, 'whale-config.json');
    const added = hub.addWorkspaceToConfig(dir, { configPath: cfgPath });
    assert.equal(added.ok, true);
    assert.ok(fs.existsSync(cfgPath));

    const relay = hub.buildRelayCardPrompt({
      workspace: '小鲸鱼',
      agent: 'Claude',
      title: '重构菜单',
      summary: '已完成菜单拆分',
      artifactPath: 'D:/demo/out.md',
      nextAction: '请补齐视觉走查',
    });
    assert.ok(relay.includes('接力卡'));
    assert.ok(relay.includes('重构菜单'));
    assert.ok(relay.includes('D:/demo/out.md'));

    assert.equal(hub.CUSTOMIZE_DIMENSIONS.length, 5);
    const cust = hub.buildCustomizePrompt({ appDir: 'D:/demo/whale' });
    assert.ok(cust.includes('mascot'));
    assert.ok(cust.includes('chibi-working-gif'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
