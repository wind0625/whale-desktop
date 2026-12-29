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
    fs.mkdirSync(path.join(dir, '.agents', 'skills', 'demo-skill'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'tools'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tools', 'sync-oa.ps1'), '# demo', 'utf8');

    const phone = hub.buildPhoneCardPrompt({ stationDir: dir, sessionId: 'demo-1', projectDir: dir, workspaceName: '演示项目' });
    assert.ok(phone.includes('新会话接入指令'));
    assert.ok(phone.includes('按需动态装配'));
    assert.ok(phone.includes('ruledOut'));
    assert.ok(phone.includes('assumptions'));
    assert.ok(phone.includes('demo-skill'));
    assert.ok(phone.includes('sync-oa.ps1'));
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
      ruledOut: '方案A会阻塞主线程，已放弃',
      assumptions: '假设用户已安装 Node 20+',
      artifactPath: 'D:/demo/out.md',
      nextAction: '请补齐视觉走查',
    });
    assert.ok(relay.includes('接力卡'));
    assert.ok(relay.includes('已排除的死路'));
    assert.ok(relay.includes('方案A会阻塞主线程'));
    assert.ok(relay.includes('尚未核验的前提假设'));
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

test('多工作区聚合: 工位状态、最新事件与交付统计跨工作区全量汇总', () => {
  const dir = makeTmpDir();
  try {
    const wsA = path.join(dir, 'wsA');
    const wsB = path.join(dir, 'wsB');
    fs.mkdirSync(path.join(wsA, 'lead'), { recursive: true });
    fs.mkdirSync(path.join(wsB, 'lead'), { recursive: true });

    fs.writeFileSync(path.join(wsA, '_wt-state.json'), JSON.stringify({
      slotCount: 6,
      slots: { 'slot-1': { state: 'claimed', task: 'A项目需求拆解' } },
    }));
    fs.writeFileSync(path.join(wsB, '_wt-state.json'), JSON.stringify({
      slotCount: 6,
      slots: { 'slot-2': { state: 'claimed', task: 'B项目反馈快响' } },
    }));
    fs.writeFileSync(path.join(wsA, '_whale-events.json'), JSON.stringify([
      { id: 'e1', slot: 'slot-1', type: 'done', title: 'A完成', at: 1000 },
    ]));
    fs.writeFileSync(path.join(wsB, '_whale-events.json'), JSON.stringify([
      { id: 'e2', slot: 'slot-2', type: 'start', title: 'B开工', at: 2000 },
    ]));
    fs.writeFileSync(path.join(wsA, '_worker-stats.json'), JSON.stringify({
      lead: { name: '鲸鲸', done: 1, items: [{ day: '2026-12-29', text: 'A交付' }] },
      workers: { 'slot-1': { done: 2, items: [{ day: '2026-12-29', text: 'A1' }] } },
    }));
    fs.writeFileSync(path.join(wsB, '_worker-stats.json'), JSON.stringify({
      lead: { name: '鲸鲸', done: 2, items: [{ day: '2026-12-29', text: 'B交付' }] },
      workers: { 'slot-1': { done: 3, items: [{ day: '2026-12-29', text: 'B1' }] } },
    }));

    const localConfig = {
      workspaces: [
        { id: 'a', name: 'A项目', worktreeRoot: wsA, projectDir: path.join(wsA, 'lead') },
        { id: 'b', name: 'B项目', worktreeRoot: wsB, projectDir: path.join(wsB, 'lead') },
      ],
    };

    const st = hub.readMultiWorkstationState({ localConfig });
    assert.equal(st.activeCount, 2);
    assert.equal(st.occupied[0].workspaceName, 'A项目');
    assert.equal(st.occupied[1].workspaceName, 'B项目');

    const evt = hub.readMultiLatestEvent({ localConfig });
    assert.equal(evt.title, 'B开工');
    assert.equal(evt.workspaceName, 'B项目');

    const stats = hub.readMultiWorkerStatsFull({ localConfig });
    assert.equal(stats.lead.done, 3);
    assert.equal(stats.workers['slot-1'].done, 5);

    const statsOnlyA = hub.readMultiWorkerStatsFull({ localConfig, workspaceId: 'a' });
    assert.equal(statsOnlyA.lead.done, 1);
    assert.equal(statsOnlyA.workers['slot-1'].done, 2);

    const stOnlyB = hub.readMultiWorkstationState({ localConfig, workspaceId: 'b' });
    assert.equal(stOnlyB.activeCount, 1);
    assert.equal(stOnlyB.occupied[0].workspaceName, 'B项目');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('会话生命周期与安全护栏: 超时转 stale、超大文件跳过、单条与批量清理、工作区安全移除', () => {
  const dir = makeTmpDir();
  try {
    const inbox = path.join(dir, 'inbox');
    fs.mkdirSync(inbox, { recursive: true });
    const nowMs = Date.now();

    // running 超过 45 分钟自动识别为 stale
    fs.writeFileSync(path.join(inbox, 's-stale.json'), JSON.stringify({
      sessionId: 's-stale', workspace: 'A', title: '久未心跳', state: 'running',
      updatedAt: new Date(nowMs - 50 * 60 * 1000).toISOString(),
    }));
    fs.writeFileSync(path.join(inbox, 's-done.json'), JSON.stringify({
      sessionId: 's-done', workspace: 'A', title: '已完成', state: 'done',
      updatedAt: new Date(nowMs - 2000).toISOString(),
    }));
    fs.writeFileSync(path.join(inbox, 's-active.json'), JSON.stringify({
      sessionId: 's-active', workspace: 'A', title: '正在跑', state: 'running',
      updatedAt: new Date(nowMs - 1000).toISOString(),
    }));
    // >64KB 超大文件应被安全忽略
    fs.writeFileSync(path.join(inbox, 's-huge.json'), JSON.stringify({
      sessionId: 's-huge', summary: 'x'.repeat(70000),
    }));

    const list1 = hub.readStationSessions({ stationDir: dir, nowMs });
    assert.equal(list1.length, 3);
    assert.equal(list1.find((s) => s.id === 's-stale').state, 'stale');

    // 批量清理已完工与久未更新会话，仅保留正在跑的会话
    const cleared = hub.dismissStationSessions({ mode: 'done_or_stale' }, { stationDir: dir, nowMs });
    assert.equal(cleared.ok, true);
    assert.equal(cleared.removed, 2);

    const list2 = hub.readStationSessions({ stationDir: dir, nowMs });
    assert.equal(list2.length, 1);
    assert.equal(list2[0].id, 's-active');

    // 单条移除
    const single = hub.dismissStationSessions({ id: 's-active' }, { stationDir: dir });
    assert.equal(single.removed, 1);
    assert.equal(hub.readStationSessions({ stationDir: dir, nowMs }).length, 0);

    // 工作区安全移除（至少保留 1 个）
    const cfgPath = path.join(dir, 'whale-config.json');
    hub.addWorkspaceToConfig(dir, { configPath: cfgPath });
    const subB = path.join(dir, 'subB');
    fs.mkdirSync(subB, { recursive: true });
    const addedB = hub.addWorkspaceToConfig(subB, { configPath: cfgPath });
    assert.equal(addedB.ok, true);

    const afterAdd = hub.listWorkspaces({ configPath: cfgPath });
    assert.equal(afterAdd.length, 2);

    const rmRes = hub.removeWorkspaceFromConfig(addedB.workspace.id, { configPath: cfgPath });
    assert.equal(rmRes.ok, true);
    assert.equal(rmRes.workspaces.length, 1);

    // 仅剩 1 个工作区时拒绝移除
    const rmLast = hub.removeWorkspaceFromConfig(rmRes.workspaces[0].id, { configPath: cfgPath });
    assert.equal(rmLast.ok, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
