# 小鲸鱼桌面端（whale-desktop）

面向 **人 + 多 Agent 协作** 的 Windows 透明桌面悬浮工作台（基于 Electron）——让普通人也能轻松上手 Super Agent 协作：看得见团队分工与进度、卡点/超时会主动冒泡提醒、点一下就能把推进或催办口令发给你的 AI 助手。

---

## 核心能力

- **常驻透明悬浮 + 强力置顶**：趴在屏幕边角、透明区鼠标穿透，使用系统最高级置顶层级并带失焦自动回顶，不易被 Antigravity、浏览器或全屏窗口压到后面。
- **通讯站 + 电话卡 / 接力卡 / 独立审查卡（跨工具串联小会话）**：
  - 不依赖任何厂商专用 CLI，点一下 **「☎ 发一张电话卡」** 粘给任意本地 AI 小会话，它只在开工 / 卡住 / 收工三个节点报平安，自动汇入桌面总台；点 **「复制接力卡」** 可把 A 会话结论无缝交棒给 B 会话。
  - 已完工会话可点 **「独立审查」**：只打包目标、产出指针和“先挑错、不许讨好”的红队指令，剥离执行过程自述，适合粘给独立新会话或另一个模型。
  - 完工回执支持 `evidence` **实证字段**（实测结果 / 截图位置 / 关键改动 / 来源依据）；卡片上绿色「完工 · 有实证」与橙色「口头完工」一眼可辨，接力卡也会带上实证线索。
- **极简接入卡 + 开工闸门 + 客观检查脚本**：
  - 「+ 接入会话」已瘦身为 5 条硬规则，并设 1120 字硬预算（工具目录过长自动截断）；复杂任务 / 需求不清 / 成本高时必须先问 3~5 个关键问题、复述目标与边界及验收标准，等人确认再动手。
  - 仓库自带零依赖只读检查器 `scripts/check-collab.mjs`，把回执必填项、完工实证、任务卡必填/格式/占位和本地死链交给脚本检查；详见 [使用方法](#协作卫生检查脚本离线包同款)。
- **多工作区总览 & 主控桌宠贴图可切换**：
  - 可同时挂载多个项目工作区（顶部一键筛选，冒泡自动带项目标签），且不往项目里强塞重规则；
  - 支持按你常用的主控模型（小鲸鱼 / Gemini / GPT / Claude 或自定义角色）切换桌宠主形象贴图（`mascot`），并内置 **「5 维度用 AI 彻底定制」** 引导页。
- **双预设开箱即用，支持自由扩展**：
  - **鲸鲸 · 通用策划（默认）**：适合产品策划、需求拆解、用户反馈快响、方案评审与工作流自动化。
  - **星星 · 研发协作**：适合多工位并行开发、测试站验收与发版单核对。
  - 右键小鲸鱼或右下角系统托盘 → **「角色预设」** 一键切换，立即生效；也可以在 `presets/` 下新增自己的预设目录。
- **零成本本地风控与进度盯盘**：
  - 静默巡检工作区任务卡，待回复快超时、截止临近或高优任务搁置过久时，桌面主动弹提醒气泡并写明影响，点一下即可复制催办/安抚口令。
  - 悬停右上角打开四页工作台：**小助手 / 待办与风控 / 发版评审单 / 战报与历史档案**。
- **按“人读得懂”的方式呈现 AI 回执**：
  - 气泡与工作台围绕“人怎么快速看懂进展并做决定”设计——强调结论、卡点、影响和下一步动作，而不是堆叠原始技术日志。

---

## 快速开始（Windows）

1. 双击 `start.bat` 安装依赖并首次启动；之后双击 `start-hidden.vbs` 无黑框运行。
2. **绑定自己的工作区（可选）**：
   - 复制 `whale-config.example.json` 为 `whale-config.json`（已被 `.gitignore` 忽略，绝不会误提交），填入你的 `worktreeRoot` / `projectDir` / `preset`。
   - 也支持环境变量：`WHALE_WORKTREE_ROOT`、`WHALE_PROJECT_DIR`、`WHALE_PRESET`、`WHALE_PERSONAS_PATH`、`WHALE_WT_STATE`。
   - 未配置时默认读取上级目录 `../workspace`，纯本地协作模式零外网依赖；若本机存在 `~/.local/share/opencode/auth.json`，会自动显示额度与今日账单。

---

## 配套文档与技能分发

- **AI 实战协作技巧沉淀手册**：见 [docs/ai-tips-handbook.md](docs/ai-tips-handbook.md)（按开工→推进→验收→沉淀→成本→安全全流程提炼的一线高频实操共识）。
- **多会话高效协作与避坑守则**：见 [docs/multi-agent-playbook.md](docs/multi-agent-playbook.md)（轻量按需装配、大活先验前提、接力带已排除死路、并行边界锁定与工具目录复用）。
- **更新记录**：见 [CHANGELOG.md](CHANGELOG.md)。
- **自由定制指南**：见 [docs/customization-guide.md](docs/customization-guide.md)（右键即可一键打开本机配置与预设目录，支持自定义助理人数、风控阈值与快捷口令模板）。
- **面向人的 AI 回执规范**：见 [docs/human-receipt-protocol.md](docs/human-receipt-protocol.md)（可直接复制给任意 Agent，让汇报按“结论先行 + 影响 + 30 秒决策包”输出）。
- **高质量 Q 版工作动图技能**：随仓内置 [skills/chibi-working-gif/SKILL.md](skills/chibi-working-gif/SKILL.md)（含提示词模板与透明去白边合成脚本）。

### 协作卫生检查脚本（离线包同款）

```powershell
# 在项目根目录执行；默认读取 %USERPROFILE%\.whale-desktop\station
node scripts\check-collab.mjs --project . --station "$env:USERPROFILE\.whale-desktop\station"

# 可选：--json 输出机器可读结果；--no-links 跳过本地 Markdown 死链扫描
```

检查回执 JSON 必填/枚举/64KB 上限、`state=done` 是否带有效 `evidence`，以及 `docs/任务卡/*.md` 的 frontmatter 必填项、模板占位、ID/日期/枚举格式和 `docs/` 本地死链。只读不改文件；发现错误退出码为 1，可直接接入提交前门禁。离线包部署后脚本位于项目的 `tools/check-collab.mjs`。

---

## 开源与署名

- 代码采用 **MIT License**（见 [LICENSE](LICENSE)）。
- 基础视觉形象与部分音效源自开源项目 **dsh-whale-widget**（MIT License），在此基础上进行了独立桌面化与多 Agent 协作扩展。
