# AI_TEST 项目交接（HANDOFF）

更新日期：2026-12-19

## 当前状态

- 当前分支：`2026-12-19-admin-workbench-redesign`（基于 `main` `94d2cff`）；管理后台数据工作台重设计已完成并验证，详见下方同名小节；Task 5 清理与文档提交记录在分支最新提交。
- `main` 已有基线：`94d2cff`（设计稿）及更早的 `b195cbf`（`fix(ui): refresh checkin on show and guard scan, review and error states`）；`ui-implementation` 分支已完成整分支审查、修复、合并并删除。
- 全量验证：22 个 Jest 测试套件 / 114 个测试通过；`npm run typecheck:mp` 通过；后台 `npx tsc --noEmit` 与 `npm run build` 通过。
- 微信开发者工具最终编译当前小程序代码：`PreCompileProject ready done`，无 TS/编译错误。
- 注意：当前工作区有微信开发者工具自动写入的 `miniprogram/project.config.json` 改动和未跟踪的 `miniprogram/project.private.config.json`（本机工具配置），尚未提交；是否保留/提交需按需确认。
- 本地服务：后端 `http://localhost:3000`、管理后台 `http://localhost:5174` 可由下方命令启动；后台运行进程可能随会话结束被清理。

## 2026-12-19 管理后台数据工作台重设计

- 规格：`docs/superpowers/specs/2026-12-19-admin-workbench-redesign.md`；实施计划：`docs/superpowers/plans/2026-12-19-admin-workbench-redesign.md`。
- 分支与提交：`2026-12-19-admin-workbench-redesign`（基于 `main` `94d2cff`）；Task 1–4 提交 `c800bf6`、`e9d6647`、`422eb5e`、`f3796b5`，Task 5 清理与文档随分支最新提交。
- 完成内容：
  - 工作台壳层：≥1200px 左侧 216px 导航 + 最大 1240px 内容区；768–1199px 由 CSS 折叠为粘性两行顶部栏（品牌+退出 / 横向可滚导航）；≤767px 移动排布；登录页与验票页独立于壳层。
  - 统一数据组件：按钮、页面头、`.toolbar`、表格（`scope="col"`、容器内横滚、紧凑单元格）、标签、Banner、空态、骨架；表单两栏/≤1023px 单列、表单区块标题、浅色输入占位符 `--ink-2`、输入框/按钮圆角与触控高度、打卡卡片网格、缩略图与 PPT 列表样式。
  - 现场验票页保留独立深色全屏与原有状态机，新增始终显示的 `.scan-topbar`（现场验票 / 返回管理 / 退出）与深色焦点样式。
  - 未改动后端 API、`admin/core/`、路由/hash 解析、`Scan.tsx` 扫码/验票/现场码状态机与竞态守卫；未新增依赖、未修改 `admin/package.json`。
- 关键裁定：
  - 视觉方向沿用方案 A（`data-dense-dashboard` + 珊瑚橙暖色 token）；
  - 折叠断点 1200px（≥1200 侧栏，<1200 顶部栏）；
  - 跳过链接使用 `preventDefault()` + `focus()` 到 `#main-content`，不修改 `location.hash`（hash 路由）；
  - 浅色输入占位符用 `--ink-2`（`--ink-3` 不承担文字/占位符）；
  - 触控高度分层：主按钮/输入/导航 ≥40px，表格/列表内联文字操作与 `.thumb-remove` 基线 36px、`@media (pointer: coarse)` 下 44px，验票页主操作 56px；
  - 不新增只读模式或可见 dirty 标记（Reviews `dirty` 仅用于覆盖加载确认）；
  - 浅珊瑚底（`--primary-soft`）上的文字统一用既有 `#A93218`（5.67:1，AA）：当前导航项、表格操作/文字操作悬停、ghost 按钮悬停；不在该底色上使用 `--primary-strong`（4.29:1）。
- 验证结果：
  - `npx jest --runInBand`：22 suites / 114 tests 通过（exit 0）；
  - `cd admin && npx tsc --noEmit && npm run build`：通过（Vite build 成功，仅有既有的 Vite CJS Node API deprecation warning）；
  - 浏览器（内置 Chromium CDP，`localhost:5174` + `localhost:3000`）：在 1440/1200/1024/768/390px 对登录、活动列表、新建/编辑活动、报名名单（空/加载）、打卡查看（空/加载）、活动回顾（空/加载）、现场验票（空 ID/带 ID）逐页断言 `document.documentElement.scrollWidth <= window.innerWidth` 全部通过；768/390px 表单单列；390px 表格仅在 `.table-wrap` 内横滚；
  - 断点附近：1200px 侧栏（216px、sticky、主区 `28px 32px 48px`）；1198px 折叠为顶部栏（`scroll-padding-top: 108px`，主区 `24px 24px 40px`）；600px/390px 主区内边距 16px、顶部导航 `overflow-x: auto`；
  - 交互态：表格 `scope="col"`、12px 圆角、760px 最小宽、5 个操作链接、操作高度 36px；表单两区块 ARIA 关联与编辑回显、校验错误 Banner（「共读起止日期与天数不一致,请检查」）；报名/打卡空态与工具栏、回顾加载保存禁用逻辑与照片缩略图/PPT 空态（「还没有资料」）；验票无 `BarcodeDetector` 降级提示、无活动 ID 时生成现场码禁用、带 ID 生成现场码成功显示二维码与有效至时间、手动无效报名码显示「报名码无效」且不暴露 token、返回管理跳转 `#/events`；退出清 token 回 `#/login`；
  - 跳过链接：`preventDefault` 生效、焦点到 `main#main-content`、hash 保持 `#/events`；1024px 下 `scrollIntoView` 将目标置于顶部栏下方（目标 top 108px > 顶部栏 bottom 101px）；各页可聚焦控件 `:focus-visible` 可见（浅色页 `--primary-strong`，验票深色页 `--primary` `rgb(255, 107, 74)`）；
  - 键盘自动化限制：内置浏览器 `BrowserPressKey` 未能向页面投递 Tab 键（`activeElement` 未变化），完整逐键 Tab 走查未自动化；已通过遍历所有可聚焦控件、检查 `:focus-visible`/outline 计算值、跳过链接点击与 `scrollIntoView` 断言覆盖焦点可见性与遮挡检查；
  - 整分支独立审查（fresh context）：0 Critical / 1 Important / 4 Minor；Important（当前导航项与表格操作悬停对比度 4.29:1）已改为 `#A93218` 并在浏览器复核 5.67:1（AA）；4 个 Minor 记录为 deferred（验票顶栏 40px 触摸高度、顶部导航焦点环裁切、两处 CSS 微瑕、规格文字口径漂移）。
- 注意/偏差：
  - 计划 Task 3 断言 `#event-title` 的 `::placeholder` 颜色，但该输入框没有 `placeholder` 属性；改在有占位符的 `#event-description` 验证为 `rgb(111, 98, 88)`（`--ink-2`）；
  - 本地示例数据仅有 1 个活动、无打卡/PPT 数据：活动列表仅观察到「共读中」标签，三态由现有 `admin/core/event-status` 测试覆盖；打卡页验证为空态、回顾页有照片缩略图且无 `.ppt-list`（显示「还没有资料」）；
  - 同路由 query `id` 变化不同步 `eventId` 的基线行为保留（已在本文件「关键决定 / 裁定」记录）。
- 遗留：
  - 真机摄像头权限/扫码识别、`wx.chooseMedia`、`wx.scanCode`、PPT 下载/打开等设备能力未实测；
  - 无 React 组件级自动化 DOM 测试，UI 验证依赖核心纯函数测试 + 构建 + 浏览器断言。

## 项目结构速览

- `src/`：Express + Prisma + SQLite 后端，路由在 `src/routes/`，业务在 `src/services/`。
- `admin/`：Vite + React 18 + TypeScript 管理后台，纯逻辑在 `admin/core/`，页面在 `admin/src/pages/`，样式 tokens 在 `admin/src/styles.css`。
- `miniprogram/`：原生微信小程序（TypeScript），逻辑在 `miniprogram/core/`，页面在 `miniprogram/pages/`，tokens 在 `miniprogram/app.wxss`。
- `tests/`：后端、管理后台、小程序纯函数与生命周期测试。
- 设计文档：`docs/superpowers/specs/2026-12-18-ui-design.md`；实施计划：`docs/superpowers/plans/2026-12-18-ui-miniprogram.md`、`2026-12-18-ui-admin.md`。
- 协作约定：见根目录 `AGENTS.md`（`CODEBUDDY.md` 仅作 CodeBuddy 宿主入口引用）。

## UI 阶段已完成工作

方向：**A 配色 + B 纸卡质感**。流程：需求澄清 → 设计与规格（`63b91cb`）→ 两份实施计划（`fa185b1`）→ TDD 逐任务实现 → 整分支独立审查 → 修复 → 合并 `main`。

### 小程序（5 个功能提交）

- `bccc19d`：`app.wxss` tokens、窗口背景 `#FFF8F0`、`event-status.ts`、`format.ts` 与测试。
- `51df14d`：活动列表、详情页重做（骨架/空态/错误态/状态标签）。
- `bd7e26a`：打卡页 14 天格子、三态（未登录/未报名/已报名）、动态流解析、图片容错、窗口提示；未登录零受保护请求、未报名不请求动态流。
- `43442ac`：报名页登录/表单/二维码/已报名状态与校验。
- `27421c4`：扫码签到结果卡、活动回顾页照片墙/流程/PPT 列表/空态/图片失败占位。

### 管理后台（6 个功能提交）

- `6dda108`：后台活动状态、日期/文件名格式化、打卡图片 JSON 容错、现场码过期判断及测试。
- `38a0acd`：重写 `admin/src/styles.css` tokens/组件样式、导航壳层与登录页。
- `87378f6`：活动列表与表单加载/保存/校验/错误/重试状态。
- `07649bf`：`ImageWithFallback`、报名名单与打卡查看页状态和图片容错。
- `ddeef59`：活动回顾页加载已有回顾、上传/移除、确认与保存反馈。
- `87b6c01`：手机优先深色验票页，摄像头扫码 + 显式降级、A 区独立于活动 ID、B 区现场码/时长/过期提示。

### 审查修复（`b195cbf`）

独立审查发现 6 个 Important（无 Critical），均已按 TDD 修复并补测试：

1. 小程序打卡页改为 `onShow` 刷新，报名成功返回后可加载最新状态。
2. 小程序错误码补齐 `SUBMIT_FAILED` / `REGISTER_FAILED` 中文文案，图片上传失败单独映射 `UPLOAD_ERROR`。
3. 后台验票页取消扫码/卸载后不再提交已识别的旧结果（`admin/core/scan.ts` `isActiveRun`）。
4. 验票提交与扫码互斥，按钮禁用与请求序号防止并发/过期响应覆盖。
5. 验票页切换活动 ID 或生成失败时清除旧现场码，仅展示属于当前活动的现场码（`activeSceneForEvent`）。
6. 回顾页自动加载期间显示加载态，加载失败时禁用保存，防止空表单覆盖已有回顾（`admin/core/reviews.ts` `isReviewSaveDisabled`）。

## 验证记录

- `npx jest --runInBand`：22 suites / 114 tests passed（`main` 合并后复跑）。
- `npm run typecheck:mp`：exit 0。
- `cd admin && npx tsc --noEmit && npm run build`：exit 0。
- 浏览器检查（内置浏览器 CDP）：后台 7 个视图在 1440/1024/768/390/343 宽度无横向溢出；验证活动列表/表单/报名/打卡/回顾加载与状态显示、验票页无效报名码错误卡、无 `BarcodeDetector` 时的降级提示、现场码生成与切换活动 ID 后旧码消失。最终修复后在 390 宽度复核回顾页与验票页。
- 微信开发者工具：项目路径 `e:/ai_test/ai_test/miniprogram`，最终代码编译成功且无报错。
- 未验证：真机摄像头权限/扫码识别、`wx.chooseMedia`、`wx.scanCode`、PPT 下载/打开等设备相关行为；后台无组件级竞态测试框架。

## 本地运行

```bash
# 后端（需已有 .env 与数据库迁移/seed）
npm start                     # http://localhost:3000，GET /health -> {"status":"ok"}

# 管理后台开发服务
cd admin && npm run dev -- --port 5174   # http://localhost:5174

# 小程序
# 微信开发者工具打开 e:/ai_test/ai_test/miniprogram
# 或本机 CLI：
"/d/Program Files (x86)/Tencent/微信web开发者工具/cli.bat" open --project "e:/ai_test/ai_test/miniprogram"
```

本地数据库当前有示例活动 `第1期读书会`（本机开发库 id 为 `cmxse3thj0001109obmyo6nbe`，重建数据库后会变化）。`.env` 不提交，复制 `.env.example` 配置；本地微信登录开关见 `ALLOW_DEV_WECHAT_LOGIN`。

## 关键决定 / 裁定

- 方向确定为珊瑚橙配色 + 纸卡质感；状态文案固定三态「即将开始 / 共读中 / 已结束」。
- 小程序 `ALREADY_CHECKED_IN` 文案采用「这一天已打卡过了」，以匹配连续「已打卡」测试断言。
- 后台 `admin/src/styles.css` 补充 `.file-input` 与 `.scan-manual` 两个遗漏样式类。
- `INVALID_CHECKIN_WINDOW` 既有文案半角逗号未改（非 UI 分支改动范围）。
- 同路由 query `id` 变化时 `eventId` 状态不同步沿用基线写法（仅手动改 hash 等非常规路径可触发）。
- 真机能力未验证，已如实列为待办。

## 遗留 Minor（暂搁置，可按需处理）

- 小程序部分触控目标偏小：打卡页添加图片按钮 72rpx、删除 × 44rpx。
- 小程序打卡页 `wx:key="index"` 对对象数组键不稳定；窗口外格子仍有 `role="button"` 且无 `aria-disabled`。
- 验票页辅助说明/标签字号 13–14px，与规格 §9.13「文字 16px 起」存在差异（计划 Task 2 写的是 13px，需决定以哪边为准）。
- 回顾页批量上传中途失败会丢弃本批已成功上传的 URL（服务端可能留下未引用文件）。
- 组件级竞态测试覆盖有限，目前主要靠纯函数守卫与生命周期测试。

## 后续工作建议

1. 若要继续 UI 效果图或改版：先走 `brainstorming` 确认需求 → 设计规格 → 独立静态效果图（HTML/截图，不改生产代码）→ 确认后再拆计划实施。
2. 修复上述 Minor 前先确认优先级，尤其验票页字号与触控目标。
3. 真机联调时重点检查：扫码/摄像头权限拒绝、打卡选图、PPT 下载打开、后台手机验票在真实微信/浏览器中的表现。
4. 完整对话记录由 CodeBuddy 自动保存在本机用户目录（不随仓库）；对项目有用的结论已沉淀到本文件、`AGENTS.md`、`docs/superpowers/` 与 Git 历史中。敏感对话如需备份，请脱敏后放到仓库外或加入 `.gitignore`。
