# AGENTS.md — AI_TEST（读书会工具）Agent 指南

本文件是给编码 Agent 的项目指南（feedforward guide）。开始任务前先读本文件、`README.md` 与 `docs/HANDOFF.md`；涉及 UI 时再读 `docs/superpowers/specs/2026-12-18-ui-design.md` 对应章节。CodeBuddy 宿主入口 `CODEBUDDY.md` 仅指向本文件，规则统一在本文件维护。

## 项目概述

无锡多巴胺读书会工具，单一仓库包含三部分：

- **后端**：Node.js + TypeScript + Express + Prisma + SQLite
  - 入口 `src/server.ts`、`src/app.ts`；路由 `src/routes/`；业务 `src/services/`
  - 错误响应统一 `{ "error": { "code", "message" } }`；鉴权 `Authorization: Bearer <token>`
- **管理后台**：Vite + React 18 + TypeScript（`admin/`）
  - 入口 `admin/src/main.tsx`、`admin/src/App.tsx`；页面 `admin/src/pages/`（7 个视图）
  - 纯逻辑 `admin/core/`；样式与 tokens `admin/src/styles.css`
- **微信小程序**：原生小程序 + TypeScript，无构建步骤（`miniprogram/`）
  - 逻辑 `miniprogram/core/`；页面 `miniprogram/pages/`（6 个页面）
  - 微信 API 类型声明 `miniprogram/types/wx.d.ts`；二维码库在 `miniprogram/vendor/`
- **测试**：根目录 `tests/*.test.ts`（Jest + ts-jest + Supertest）

## 常用命令

```bash
# 后端
npm install
npx prisma migrate deploy
npm run seed
npm run build                 # tsc -> dist/
npm start                     # http://localhost:3000，GET /health
npm run dev                   # ts-node-dev 热重载

# 测试（首次需要独立测试库）
DATABASE_URL="file:./test.db" npx prisma db push --skip-generate
npx jest --runInBand
npm test

# 类型检查
npm run typecheck:mp                          # 小程序
cd admin && npx tsc --noEmit                  # 管理后台
cd admin && npm run build                     # 管理后台生产构建

# 管理后台开发服务（本机预览常用 5174；Vite 配置默认 5173）
cd admin && npm run dev -- --port 5174

# 微信开发者工具（本机 Windows）
"/d/Program Files (x86)/Tencent/微信web开发者工具/cli.bat" open --project "e:/ai_test/ai_test/miniprogram"
```

- 环境变量从 `.env.example` 复制为 `.env`；本机开发登录开关见 `ALLOW_DEV_WECHAT_LOGIN`。
- 本地示例数据可能随数据库重建变化；不要依赖硬编码活动 ID 做验收。

## 任务理解（开始前）

- 明确目标、影响范围与验收标准；多步任务先列可验证的步骤。
- UI/功能变更以 `docs/superpowers/specs/2026-12-18-ui-design.md` 和 `docs/superpowers/plans/` 为准；计划与规格冲突时，以规格为约束做最小裁定，并在交接/提交说明中记录。
- 规格未覆盖的行为，以「合理用户实际会得到什么结果」为准；不要为了通过测试而恢复明显错误的行为。
- 需求不明确或涉及不可逆/对外副作用（合并、推送、部署、删除数据）时先确认；不要猜测破坏性操作目标。

## 受控执行（改动约定）

### 架构

- 业务规则、数据解析、校验、格式化优先放在 `core/` 纯函数/服务中，页面或 React 组件保持薄胶水层。
- `admin/core/` 与 `miniprogram/core/` 相互独立；相同规则需在两端保持一致并各自有测试（如 `event-status`、`format`、资产 URL 解析）。
- **不要擅自修改 API 契约、字段或错误码**；确需变更时先补测试、同步两端调用，并更新文档。
- 相对路径资源（如 `/uploads/...`）必须经 `resolveAssetUrl`（小程序）或 `resolveAdminAssetUrl`（后台）解析后再展示或请求。
- 小程序保持原生实现与现有 TypeScript 编译，不新增构建步骤。

### UI/UX 约束

- 视觉方向：珊瑚橙主色 + 纸卡质感；tokens 定义在 `miniprogram/app.wxss` 和 `admin/src/styles.css`。
- 不新增 UI 组件库、图标库、二维码生成/解码库；不要引入与现有原生实现冲突的依赖。
- 活动状态固定三态：`即将开始 / 共读中 / 已结束`，由 `getEventStatus` 根据 `normalizeEvent` 后的 `Date` 计算（边界时刻均为共读中）。
- 保持 WCAG AA 对比度、可见焦点和足够触控区；窄屏（390px 等）不得出现页面级横向溢出。
- 图片加载失败显示占位块与「图片加载失败」文案，不显示破图图标。
- 小程序打卡页：
  - 未登录不得发任何受保护请求（不请求动态流）。
  - 已登录未报名本期只请求 `GET /api/me/registrations`，不得请求 `GET /api/events/:id/checkins`。
  - 报名返回后需在 `onShow` 刷新页面数据。
  - 打卡窗口外格子不可选且隐藏表单；选图数不超过 `maxImages - 当前数量`。
- 管理后台验票页：
  - A 区验证报名码不依赖活动 ID；B 区生成现场码在活动 ID 为空时禁用并提示。
  - `BarcodeDetector` / `getUserMedia` 缺失、权限拒绝或非安全上下文要有明确可读降级，手动粘贴路径始终可用。
  - 不向界面展示原始 token；扫码与验票互斥；取消扫码或组件卸载后不得提交已识别的旧结果。
  - 切换活动 ID 或重新生成失败时清除旧现场码；仅展示属于当前活动 ID 的现场码。
  - 现场码过期按 `isSceneExpired` 判断，到期时刻即算过期。
- 回顾页：自动加载期间显示加载态；加载失败时禁用保存，避免空表单覆盖已有回顾。
- 详情弹窗/页面状态需覆盖加载、空数据、错误、重试等状态；错误文案优先映射为中文可读提示（`messageForError` / `adminMessageForError`），不要把未映射的英文错误码直接展示给用户。

### 修改纪律

- 修改前先读相关文件；保持周围代码风格，不做无关重构或格式化。
- 不删除/覆盖与本任务无关的本地改动；保留用户已有变更。
- Git：功能在分支上提交；不 `--amend`、不跳过 hooks、不 `push --force`；只提交本任务相关文件。
- 不提交 `.env`、`uploads/`、`*.db`、`dist/`、`*.log` 等已在 `.gitignore` 中的内容。
- `miniprogram/project.private.config.json` 是微信开发者工具本机生成配置，默认不提交；`project.config.json` 可能被工具自动补全，提交前检查 `git diff` 并只暂存预期内容。

## 变更验证（定义完成）

完成前必须给出真实证据，而不是「应该能工作」：

1. **先写失败测试再修复**：修复 bug 或新增共享行为时，先写可复现问题的测试并看它失败，再实现并看它通过；不删除/弱化测试来通过。
2. **运行相关测试与全量测试**：`npx jest --runInBand` 全部通过。当前基线（2026-12-19）：22 个测试套件 / 114 个测试，正常后续变更不应回退。
3. **类型与构建**：
   - 小程序改动：`npm run typecheck:mp`；
   - 后台改动：`cd admin && npx tsc --noEmit && npm run build`。
4. **UI 变更**：在浏览器或微信开发者工具中验证实际渲染、关键状态与窄屏无横向溢出；不能只凭单测声称视觉完成。涉及小程序页面改动的，用微信开发者工具打开工程确认编译无报错（`PreCompileProject ready done`）。
5. **修复审查发现**：每条 Important/Critical 发现都要有失败测试 → 通过测试的证据，并在修复后重跑全量测试。
6. **报告未验证项**：真机摄像头/扫码、`wx.chooseMedia`、`wx.scanCode`、PPT 下载打开等设备能力若未实测，必须在结果中明确写出，不要声称已验证。

测试补充说明：

- 根目录 `tsconfig.json` 为严格模式且不含 `wx` 全局类型；用 ts-jest 直接 `require` 小程序页面会因隐式 `any` / `wx` 报错。优先把逻辑抽到 `miniprogram/core/` 纯函数测试；页面生命周期可参考 `tests/mp-ui.test.ts` 的 `ts.transpileModule` 轻量桩方式。
- 后台暂无 React 组件测试框架；复杂状态机优先抽到 `admin/core/` 可测纯函数（如 `admin/core/scan.ts`、`admin/core/reviews.ts`）。
- 后端测试使用独立数据库 `file:./test.db`，不要用开发库跑破坏性测试。

## 可靠交付与安全

- 仓库根目录有 `.env` 等本机敏感配置；不读取、打印或提交密钥值，不把完整会话记录直接提交进仓库。
- 遵守沙箱与安全策略；被阻止的命令/程序不要绕过或换壳重试，应报告并选择工作区内替代方案。
- 不执行破坏性命令（递归删除、重置数据库、强制推送等），除任务明确要求且目标已确认。
- 交接时说明：改了什么、验证结果、仍未验证/未解决的项。需要长期保留的决策写入 `docs/HANDOFF.md` 或相关规格/计划，而不是只留在对话里。

## 经验沉淀（学习捕获）

- 任务结束后更新 `docs/HANDOFF.md`（如状态、决策、遗留项发生变化）；新的长期约束写入本文件。
- 重要裁定记录为「决定 + 原因 + 如果判断错误的影响」。
- 重复出现的操作可固化为脚本/技能/测试，但不要仅为一次性任务增加工具或依赖。
- 遗留 Minor/未验证项明确列出，不悄悄升级为已完成。

## 反馈证据与文档索引

- 需求/设计依据：`README.md`、`miniprogram/README.md`、`docs/superpowers/specs/2026-12-18-ui-design.md`
- 实施计划：`docs/superpowers/plans/2026-12-18-ui-miniprogram.md`、`docs/superpowers/plans/2026-12-18-ui-admin.md`
- 当前交接状态：`docs/HANDOFF.md`
- CodeBuddy 宿主入口：`CODEBUDDY.md`（仅指向本文件）
- 自动化反馈：`tests/*.test.ts`、`jest.config.js`、类型检查与构建命令、Git 提交历史
