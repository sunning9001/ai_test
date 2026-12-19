# 管理后台数据工作台重设计 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将管理后台重排为左侧导航 + 高密度工作区 + 统一组件体系的数据工作台，保持现有 7 个视图的功能、路由、API 与验票状态机不变。

**Architecture:** 只改 `admin/src/App.tsx`、`admin/src/styles.css` 及页面 JSX 的类名/结构；沿用 hash 路由和 `admin/core/` 逻辑。`App.tsx` 为工作台路由渲染 `.app-shell`（侧栏 + `.main-inner`），登录与验票为独立布局；中小屏用 CSS 把同一侧栏折叠为粘性顶部栏。样式全部为现有纯 CSS 变量体系，不新增依赖。

**Tech Stack:** Vite 5、React 18、TypeScript 5、纯 CSS（CSS 变量）。

**Spec:** `docs/superpowers/specs/2026-12-19-admin-workbench-redesign.md`（已批准；执行前先读其 §6–§9、§14）

## Global Constraints

- 不新增页面、路由、业务功能；不改后端 API、字段、错误码、`admin/core/`、`Scan.tsx` 的扫码/验票/现场码状态机与竞态守卫；不改小程序与后端。
- 不引入 UI 组件库、图标库、CSS 框架、外部字体/图片或任何新依赖；不改 `admin/package.json`。
- 颜色沿用规格 §6.1；主按钮 = `--primary` 底 + `--ink` 字；白字仅用于 `--danger`/`--primary-strong` 底；管理后台浅色输入框占位符用 `--ink-2`（不用 `--ink-3`）。
- 布局断点：≥1200px 左侧 216px 侧栏 + 最大 1240px 内容区；768–1199px 粘性顶部栏（第一行品牌+退出，第二行导航横滚）；≤767px 移动排布。
- 可点击高度：主按钮/输入/导航 ≥40px；表格/列表内联文字操作与 `.thumb-remove` 基线 36px、`@media (pointer: coarse)` 下 44px；验票页主按钮 56px。
- 保留全部现有中文文案、`aria-*`、`role`/`aria-live`、`label for`/id、禁用逻辑与 `messageForError`/`adminMessageForError` 调用；只改类名/布局/样式。
- 每个任务结束必须通过 `cd admin && npx tsc --noEmit && npm run build`；最终必须通过 `npx jest --runInBand`（基线 22 suites / 114 tests）与浏览器验证。
- 浏览器验证宽度：1440、1200、1024、768、390px；所有页面 `document.documentElement.scrollWidth <= window.innerWidth`（`.table-wrap`、顶部导航容器内部横滚除外）。
- 只暂存/提交本任务文件；不提交 `.env`、`uploads/`、`*.db`、`dist/`、`*.log`；不执行破坏性 git 操作。

## Verification Environment

- 后台开发服务：`cd admin && npm run dev -- --port 5174` → `http://localhost:5174`；后端：`npm start` → `http://localhost:3000`（`GET /health` 应返回 `{"status":"ok"}`）。若服务已在运行则复用。
- 若后端未启动，用仓库现有本地 `.env`/数据库启动；管理员登录凭据从本地环境获取，不写入文档、截图或提交。
- 仓库没有 React DOM 测试框架（`tests/admin-ui.test.ts` 只测 `admin/core/` 纯函数）。UI 任务用「浏览器现状断言（失败）→ 实现 → 构建 + 浏览器断言（通过）」验证；不新增测试框架/依赖。用 CodeBuddy 内置浏览器或 CDP 设置视口并执行 `Runtime.evaluate` 断言。

## Review Focus

1. **跳过链接与 hash 路由冲突**：在非活动页按 Tab 聚焦「跳到主要内容」并回车后，`location.hash` 不得变成 `#main-content`、页面不得跳回活动列表，焦点应在 `<main id="main-content">`。（由 Task 1 的断言覆盖）
2. **390px 页面级横向溢出**：工具栏、打卡卡片网格、验票页与表格容器在 390px 不得撑破页面（`scrollWidth <= innerWidth`）；仅 `.table-wrap` 与移动端 `.sidebar-nav` 内部允许横滚。（Task 2–5 的 390px 断言覆盖）
3. **粘性顶部栏遮挡焦点**：1024px 下顶部栏高约 100px，`scroll-padding-top` 应为 108px，Tab 聚焦页面内控件时焦点不被完全遮挡。（Task 1 样式 + Task 5 键盘断言覆盖）
4. **验票页降级与状态保持**：无 `BarcodeDetector` 时手动粘贴验票仍可用；空活动 ID 时 B 区「生成现场码」禁用并显示提示、A 区仍可验票；结果卡不被视频区遮挡。（Task 4 断言 + 现有 `admin-ui.test.ts` 覆盖）
5. **浅色占位符与状态文字对比度**：输入框 `::placeholder` 计算颜色必须为 `--ink-2`（`rgb(111, 98, 88)`），不得为 `--ink-3`；状态/错误文字保持既有 AA 色对。（Task 3 断言 + Task 5 复核）

---

### Task 1: 工作台壳层（侧栏 / 顶部栏 / 跳过链接）与登录页

**Files:**
- Modify: `admin/src/App.tsx`
- Modify: `admin/src/styles.css`（`:root` tokens、基础层、登录页、壳层/侧栏/顶部栏/主区，删除旧 `.nav*` 样式）

**Interfaces:**
- Consumes: 现有 `tokenStore`、`navItems`、`routes`、`logout` 行为与 hash 路由解析。
- Produces: DOM 结构 `.skip-link`、`.app-shell > aside.sidebar > (.sidebar-brand, nav.sidebar-nav, .sidebar-foot > button.btn.btn-ghost.sidebar-logout)`、`.app-shell > main#main-content.main[tabindex="-1"] > .main-inner`；验票路由返回 `<main id="main-content" className="scan-main"><Scan /></main>`（无壳层）。导航链接保留 `className="active"` 与 `aria-current="page"`。CSS 变量 `--sidebar-w:216px`、`--content-max:1240px`、`--radius-card:12px`、`--radius-control:10px`、`--shadow-card`。

- [ ] **Step 1: 记录失败基线（确认新壳层不存在）**

在当前 `http://localhost:5174/#/events`（1440px 视口、已登录）执行：

```js
({ sidebar: !!document.querySelector('.sidebar'), skip: !!document.querySelector('.skip-link') })
```

Expected: `{ sidebar: false, skip: false }`（记录结果后开始修改）。

- [ ] **Step 2: 改造 `App.tsx` 为工作台壳层**

在现有登录校验与 `page === 'login' || page === ''` 返回之后、渲染前，按以下结构改写（保持 `routes`/`navItems`/`activeKey`/`logout` 逻辑不变，新增 `focusMain`）：

```tsx
const focusMain = (e: React.MouseEvent<HTMLAnchorElement>) => {
  e.preventDefault();
  document.getElementById('main-content')?.focus();
};
if (isScan) {
  return (
    <main id="main-content" className="scan-main">
      <Scan id={params.get('id') || undefined} />
    </main>
  );
}
return (
  <>
    <a className="skip-link" href="#main-content" onClick={focusMain}>跳到主要内容</a>
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark" aria-hidden="true" />
          读书会管理
        </div>
        <nav className="sidebar-nav" aria-label="主导航">
          {navItems.map((item) => (
            <a
              key={item.key}
              href={item.href}
              className={activeKey === item.key ? 'active' : undefined}
              aria-current={activeKey === item.key ? 'page' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button type="button" className="btn btn-ghost sidebar-logout" onClick={logout}>
            退出
          </button>
        </div>
      </aside>
      <main id="main-content" className="main" tabIndex={-1}>
        <div className="main-inner">
          <Component id={params.get('id') || undefined} />
        </div>
      </main>
    </div>
  </>
);
```

- [ ] **Step 3: 写入壳层与登录页样式，移除旧导航样式**

在 `admin/src/styles.css` 按规格 §6–§7、§9.1 修改，具体落点：

1. `:root`：新增 `--sidebar-w: 216px; --content-max: 1240px; --radius-card: 12px; --radius-control: 10px; --shadow-card: 0 1px 2px rgba(36, 31, 28, 0.05), 0 10px 24px -18px rgba(36, 31, 28, 0.22); --shadow-pop: 0 6px 16px rgba(36, 31, 28, 0.10);`，并将 `--card-shadow` 临时定义为 `var(--shadow-card)`（供尚未重写的旧规则过渡，Task 5 清理）。
2. 全局：保留现有色板；`.brand-mark` 改为 `16px × 16px`、圆角 4px；焦点规则保持 `outline: 2px solid var(--primary-strong); outline-offset: 2px;`。
3. 删除旧顶部导航规则块：`.nav`、`.nav-inner`、`.nav-brand`、`.nav-links`、`.nav-logout`、`.app`、`.app--scan` 及媒体查询里对它们的引用（含 `.app--scan .nav`）；**不要删除 `.scan-mobile-head`/`.scan-mobile-title` 样式**，`Scan.tsx` 在 Task 4 才替换它们；`Scan` 当前最小高度若仍为 `calc(100vh - 60px)`，此处改为 `.scan-root { min-height: 100vh; }`。
4. 新增 `.skip-link`：默认移出视口（`position: fixed; left: 12px; top: 12px; transform: translateY(-200%); z-index: 100;`），`:focus` 回到 `translateY(0)`；白底、`1px solid var(--line-strong)`、圆角 10px、内边距 10px 14px、`--primary-strong` 600 字、`box-shadow: var(--shadow-pop)`。
5. `.app-shell { display: flex; min-height: 100vh; background: var(--bg-admin); }`。桌面 `.sidebar`：`width: var(--sidebar-w); flex: 0 0 var(--sidebar-w); position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; background: var(--surface); border-right: 1px solid var(--line);`。`.sidebar-brand` 高 64px、左右内边距 20px、gap 10px、16px 700；`.sidebar-nav` 纵向 flex、gap 4px、内边距 8px 12px；链接高 40px、圆角 10px、内边距 0 12px、14px 600 `--ink-2`；悬停 `--surface-soft` + `--ink`；`.active` 用 `--primary-soft` 底 + `--primary-strong` 字，`position: relative`，`::before` 在左侧画 3px 珊瑚竖条（top 8px / bottom 8px）。`.sidebar-foot { margin-top: auto; padding: 0 12px 12px; }`，`.sidebar-logout { width: 100%; justify-content: flex-start; min-height: 40px; padding: 0 12px; }`。
6. `.main { flex: 1; min-width: 0; padding: 28px 32px 48px; }`；`.main-inner { width: 100%; max-width: var(--content-max); margin: 0 auto; }`。
7. `@media (max-width: 1199px)`：`html { scroll-padding-top: 108px; }`；`.app-shell { display: block; }`；`.sidebar { width: 100%; flex: none; height: auto; position: sticky; top: 0; z-index: 20; display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "brand logout" "nav nav"; align-items: center; border-right: 0; border-bottom: 1px solid var(--line); padding: 0; }`；`.sidebar-brand { grid-area: brand; height: 52px; padding: 0 16px; }`；`.sidebar-foot { grid-area: logout; margin: 0; padding: 0 12px; justify-content: flex-end; }`；`.sidebar-nav { grid-area: nav; flex-direction: row; align-items: center; min-height: 48px; gap: 4px; overflow-x: auto; padding: 0 12px 4px; scrollbar-width: none; }`、`.sidebar-nav::-webkit-scrollbar { display: none; }`、`.sidebar-nav a { flex: 0 0 auto; min-height: 40px; padding: 0 10px; }`；`.main { padding: 24px 24px 40px; }`。
8. `@media (max-width: 767px)`：`.main { padding: 16px 16px 32px; }`（删除旧 `.nav-*` 覆盖）。
9. 登录页（`.auth-shell`/`.auth-card`/`.auth-brand`/`.auth-card h1`/`.auth-sub`）：保持规格 §9.1；纸卡 `max-width: 400px; padding: 28px; border-radius: var(--radius-card); box-shadow: var(--shadow-card);`，移动端内边距 24px，`.auth-card .btn { min-height: 44px; }`；不改 `Login.tsx`。

- [ ] **Step 4: 运行类型检查与构建**

Run: `cd admin && npx tsc --noEmit && npm run build`
Expected: exit 0，无 TS 错误、构建成功。

- [ ] **Step 5: 浏览器验证壳层与跳过链接**

在 1440×900 打开 `#/events` 执行：

```js
(() => {
  const s = document.querySelector('.sidebar');
  const link = document.querySelector('.skip-link');
  const before = location.hash;
  link.focus();
  link.click();
  return {
    sidebarWidth: s && Math.round(s.getBoundingClientRect().width),
    sidebarPosition: s && getComputedStyle(s).position,
    hasInner: !!document.querySelector('main#main-content .main-inner'),
    focusAfterSkip: document.activeElement && document.activeElement.id,
    hashKept: location.hash === before,
    overflowFree: document.documentElement.scrollWidth <= window.innerWidth,
  };
})()
```

Expected（1440px）：`sidebarWidth: 216`、`sidebarPosition: "sticky"`、`hasInner: true`、`focusAfterSkip: "main-content"`、`hashKept: true`、`overflowFree: true`。
再切到 1024px 与 390px：确认 `.sidebar` 宽等于视口宽、`position: "sticky"`、`.sidebar-nav` 为横向滚动（`overflowX: "auto"`），`overflowFree: true`；`#/login` 不渲染 `.sidebar` 且显示 `.auth-card`。记录各宽度结果。

- [ ] **Step 6: Commit**

```bash
git add admin/src/App.tsx admin/src/styles.css
git commit -m "feat(admin): add workbench sidebar shell and responsive topbar"
```

---

### Task 2: 通用数据组件（按钮 / 页面头 / 工具栏 / 表格 / 标签 / Banner / 空态 / 骨架）

**Files:**
- Modify: `admin/src/pages/Events.tsx`（6 个 `<th>` 加 `scope="col"`）
- Modify: `admin/src/pages/Registrations.tsx`（工具栏类名改为 `toolbar`；4 个 `<th>` 加 `scope="col"`）
- Modify: `admin/src/pages/Checkins.tsx`（工具栏类名改为 `toolbar`）
- Modify: `admin/src/pages/Reviews.tsx`（工具栏类名改为 `toolbar`）
- Modify: `admin/src/styles.css`（按钮、页头、卡片、工具栏、Banner、标签、空态/骨架、表格块）

**Interfaces:**
- Consumes: Task 1 的 `--radius-card`、`--radius-control`、`--shadow-card`、`.main-inner`。
- Produces: `.toolbar`（内含 `.filter-form` 与 `.field`）替代 `.filter-card`；统一 `.btn`/`.text-btn`/`.table-actions a`、`.page-head`、`.card`、`.table-card`/`.table-wrap`/`table`/`th`/`td`、`.tag`、`.banner`、`.empty-state`、`.skeleton*` 样式。供 Task 3/4 复用。

- [ ] **Step 1: 现状断言（应为 false）**

在 `#/events` 执行：

```js
({
  allScope: Array.from(document.querySelectorAll('table th')).every((th) => th.scope === 'col'),
  tableRadius: document.querySelector('.table-card') && getComputedStyle(document.querySelector('.table-card')).borderRadius,
})
```

Expected: `allScope: false`、`tableRadius` 为旧值（如 `16px`）。另在 `#/registrations` 检查 `.toolbar` 不存在（当前为 `.filter-card`）。

- [ ] **Step 2: 更新页面类名与表头语义**

1. `Events.tsx`：为表格 6 个 `<th>` 添加 `scope="col"`，不改其他结构。
2. `Registrations.tsx`、`Checkins.tsx`、`Reviews.tsx`：将各自唯一的 `<div className="card filter-card">` 改为 `<div className="toolbar">`（内部 `.filter-form`、`.field`、`label`、id 与按钮逻辑不变）。
3. `Registrations.tsx`：为 4 个 `<th>` 添加 `scope="col"`。

- [ ] **Step 3: 按规格 §8.1–§8.5、§8.7–§8.8 重写通用组件样式**

在 `admin/src/styles.css` 修改以下块（删除被替代的 `.filter-card` 规则；`filter-form` 规则移到 `.toolbar` 下）：

1. `.page-head`：`gap: 16px; flex-wrap: wrap; margin-bottom: 20px;`；`.page-sub` 13px、`margin-top: 6px`。
2. `.card`：`border-radius: var(--radius-card); padding: 20px; margin-bottom: 16px; box-shadow: var(--shadow-card);`；移动端内边距 16px。新增 `.toolbar`：白底、`1px solid var(--line)`、圆角 `var(--radius-card)`、内边距 `14px 16px`、`margin-bottom: 16px`、`box-shadow: var(--shadow-card)`；`.toolbar .filter-form { display:flex; align-items:flex-end; gap:12px; flex-wrap:wrap; }`；`.toolbar .field { flex:1; min-width:min(240px,100%); margin-bottom:0; }`。
3. `.btn`：高度 40px、圆角 `var(--radius-control)`、内边距 `0 16px`、14px 600；保留 `.btn-primary`/`.btn-secondary`/`.btn-ghost`/`.btn-danger` 现有配色与禁用/按下/过渡行为。`.text-btn` 与 `.table-actions a`：`display:inline-flex; align-items:center; min-height:36px; padding:0 8px; border-radius:8px; color:var(--primary-strong); font-size:13px; font-weight:600;`，悬停 `--primary-soft`；`.text-btn.text-danger` 保留危险色与 `--danger-soft` 悬停；`@media (pointer: coarse) { .text-btn, .table-actions a { min-height: 44px; } }`。
4. `.banner`：内边距 `10px 14px`、圆角 10px、`border-left-width: 3px`、`margin-bottom: 16px`、字号 14px；保留错误/成功/信息三组色值。
5. `.tag`：`min-height: 22px; padding: 0 8px; font-size: 12px; border-radius: 999px;`；四种色调取值保持不变。
6. `.empty-state`：内边距 `32px 20px`、圆角 12px、`margin-bottom: 16px`；`.empty-badge` 44×44px（line-height 44px、font-size 20px）；`.empty-title` 15px 600；`.empty-desc` 13px。
7. `.skeleton`：圆角 8px、背景 `var(--surface-soft)`；`.skeleton-row` 内边距 `10px 14px`，其余尺寸类保留。
8. `.table-card`：`border-radius: var(--radius-card); margin-bottom: 16px; box-shadow: var(--shadow-card); overflow: hidden;`；`.table-wrap { overflow-x: auto; }`；`table { width:100%; min-width:760px; border-collapse:collapse; }`；`th { padding:10px 14px; background:var(--surface-soft); color:var(--ink-2); font-size:12px; font-weight:600; text-align:left; white-space:nowrap; }`；`td { padding:10px 14px; border-top:1px solid var(--line); color:var(--ink); font-size:14px; vertical-align:middle; font-variant-numeric:tabular-nums; }`；`tbody tr:hover { background:#FFFCF8; }`；`.title-link` 保留两行截断、600 字重、悬停 `--primary-strong`；`.cell-sub` 12px `--ink-2`；`.table-actions { display:flex; align-items:center; gap:4px; white-space:nowrap; }`。
9. `@media (max-width: 767px)`：`.page-head { flex-direction: column; align-items: flex-start; gap: 12px; margin-bottom: 16px; }`；`.toolbar .field { min-width: 100%; }`；`.toolbar .filter-form .btn { width: 100%; }`；`.toolbar { padding: 12px; }`。

- [ ] **Step 4: 运行类型检查与构建**

Run: `cd admin && npx tsc --noEmit && npm run build`
Expected: exit 0。

- [ ] **Step 5: 浏览器验证数据组件与表格**

在 `#/events`（1440px）执行并逐项目视检查（应加载表格或空态/骨架）：

```js
(() => {
  const card = document.querySelector('.table-card');
  const ths = Array.from(document.querySelectorAll('table th'));
  const actions = document.querySelectorAll('.table-actions a');
  return {
    allScope: ths.length > 0 && ths.every((th) => th.scope === 'col'),
    tableRadius: card && getComputedStyle(card).borderRadius,
    tableMinWidth: ths.length > 0 && getComputedStyle(document.querySelector('table')).minWidth,
    actionCount: actions.length,
    actionHeight: actions[0] && Math.round(actions[0].getBoundingClientRect().height),
    tagFont: document.querySelector('.tag') && getComputedStyle(document.querySelector('.tag')).fontSize,
    overflowFree: document.documentElement.scrollWidth <= window.innerWidth,
  };
})()
```

Expected：`allScope: true`、`tableRadius: "12px"`、`tableMinWidth: "760px"`、`actionCount: 5`（有活动数据时）、`actionHeight >= 36`、`tagFont: "12px"`、`overflowFree: true`。再检查 `#/registrations` 未加载时的空态与 `.toolbar` 存在；在 390px 下对 `#/events`、`#/registrations`、`#/checkins`、`#/reviews` 断言 `overflowFree: true`（表格仅 `.table-wrap` 内滚动）。记录结果。

- [ ] **Step 6: Commit**

```bash
git add admin/src/pages/Events.tsx admin/src/pages/Registrations.tsx admin/src/pages/Checkins.tsx admin/src/pages/Reviews.tsx admin/src/styles.css
git commit -m "feat(admin): restyle workbench tables, toolbars and shared states"
```

---

### Task 3: 表单、活动表单区块、打卡卡片、回顾缩略图与 PPT

**Files:**
- Modify: `admin/src/pages/EventForm.tsx`（两栏改为 `.form-section` + 区块标题）
- Modify: `admin/src/styles.css`（表单块、`.section`、`.checkin-list`/`.checkin-card`、`.thumb-grid`/`.thumb-remove`、`.ppt-list`）

**Interfaces:**
- Consumes: Task 2 的 `.card`、`.btn`、`.text-btn`、`.banner`、`.toolbar`。
- Produces: `.form-section`、`.form-section-title`；`.form-grid` 桌面两列/≤1023px 单列；`.checkin-list` 网格 `repeat(auto-fill, minmax(min(300px, 100%), 1fr))`；`.thumb-remove` 36px/44px；其余表单/缩略图/PPT 样式。

- [ ] **Step 1: 现状断言（应为 false / 旧值）**

在 `#/event-form`（1440px）执行：

```js
({
  sections: document.querySelectorAll('.form-section').length,
  placeholderColor: getComputedStyle(document.querySelector('#event-title'), '::placeholder').color,
})
```

Expected: `sections: 0`；`placeholderColor: "rgb(138, 123, 110)"`（`--ink-3`）。

- [ ] **Step 2: 为活动表单添加两栏区块标题**

在 `EventForm.tsx` 的 `<div className="form-grid">` 内：

1. 第一个直接子 `<div>` 改为 `<section className="form-section" aria-labelledby="event-basic-heading">`，开头加 `<h3 id="event-basic-heading" className="form-section-title">基础信息</h3>`；保留标题、地点、描述三个字段、id、顺序与属性不变，结尾 `</div>` 改为 `</section>`。
2. 第二个直接子 `<div>` 改为 `<section className="form-section" aria-labelledby="event-rules-heading">`，开头加 `<h3 id="event-rules-heading" className="form-section-title">共读与打卡规则</h3>`；保留共读开始、共读结束、线下活动日、共读天数、图片上限、文字必填、图片必填及全部现有属性，结尾改为 `</section>`。

- [ ] **Step 3: 按规格 §8.6、§8.9、§9.5、§9.6 更新表单与内容卡片样式**

在 `admin/src/styles.css` 修改：

1. `.form-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:0 24px; align-items:start; }`；新增 `.form-section { min-width:0; }` 与 `.form-section-title { margin:0 0 12px; font-size:16px; line-height:1.4; font-weight:600; color:var(--ink); }`；`@media (max-width:1023px)` `.form-grid { grid-template-columns:1fr; }`，并给 `.form-section + .form-section { margin-top:8px; }`。
2. `.field` gap 6px、下边距 16px；`.field-label` 13px 600 `--ink-2`；`.input, .textarea` 高度/圆角 10px、内边距 `8px 12px`、边框 `--line-strong`、白底；`.textarea { min-height:140px; line-height:1.6; resize:vertical; }`；`.input::placeholder, .textarea::placeholder { color: var(--ink-2); }`（所有浅色表单占位符统一为 `--ink-2`）；保留聚焦、禁用规则。`.file-input` 与 `::file-selector-button` 保留现有配色并改圆角为 8px。
3. 保留 `.field-check` 现有结构样式；`.form-actions` 保持 `display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin-top:8px;`。
4. `.section { padding-top:18px; margin-top:18px; border-top:1px solid var(--line); }`、`.section > h3 { margin-bottom:10px; }`。
5. `.checkin-list { grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 16px; }`；保持 `.checkin-list .checkin-card { margin-bottom:0; }`；`.checkin-card` 使用 Task 2 `.card` 样式，`.checkin-content` 保持 `white-space: pre-wrap; word-break: break-word; margin: 10px 0;`。
6. `.thumb-grid { grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 10px; margin-top: 12px; }`；`.thumb-grid > a, .thumb-item { border-radius: 10px; border: 1px solid var(--line); background: var(--surface-soft); }`；保留 1:1 比例与图片铺满规则。`.thumb-remove { min-height:36px; padding:0 10px; border-radius:8px; background:rgba(36,31,28,0.84); color:#fff; font-size:12px; font-weight:600; }`，悬停 `--danger`；`@media (pointer: coarse) { .thumb-remove { min-height:44px; padding:0 12px; } }`。
7. `.ppt-list { border-radius:10px; }`、`.ppt-list li { padding:10px 12px; }`、`.ppt-list a { font-size:14px; font-weight:600; }`；保留 `.text-btn` 移除行为。不修改 `ImageWithFallback.tsx`、`Reviews.tsx` 逻辑与文案。

- [ ] **Step 4: 运行类型检查与构建**

Run: `cd admin && npx tsc --noEmit && npm run build`
Expected: exit 0。

- [ ] **Step 5: 浏览器验证表单、占位符与内容卡片**

1. 在 1440px 打开 `#/event-form`：`document.querySelectorAll('.form-section').length === 2`，两个标题文本为 `基础信息`、`共读与打卡规则`；`getComputedStyle(document.querySelector('#event-title'), '::placeholder').color === 'rgb(111, 98, 88)'`；`.form-grid` 计算为两列（`gridTemplateColumns` 两个轨道）。切到 768px/390px：`.form-grid` 单列，页面 `scrollWidth <= innerWidth`。
2. 从 `GET /api/events` 取任一活动 id（不要硬编码），打开 `#/event-form?id=<id>` 验证原字段回显、标签与按钮不变、无加载/错误态异常。
3. 打开 `#/checkins?id=<id>` 与 `#/reviews?id=<id>`（若本地数据为空则验证空态与上传控件存在）：`.section` 分隔线、`.file-input`、`.ppt-list`/`.thumb-grid` 存在；有照片时 `.thumb-remove` 高度 ≥36px；390px 下 `overflowFree: true`。记录结果与未覆盖状态。

- [ ] **Step 6: Commit**

```bash
git add admin/src/pages/EventForm.tsx admin/src/styles.css
git commit -m "feat(admin): polish forms, checkin cards and review assets styles"
```

---

### Task 4: 独立深色验票页与自有顶栏

**Files:**
- Modify: `admin/src/pages/Scan.tsx`（`.scan-mobile-head` → 始终显示的 `.scan-topbar`）
- Modify: `admin/src/styles.css`（扫描相关规则重写）

**Interfaces:**
- Consumes: Task 1 已让 `#/scan` 在没有工作台壳层时渲染 `<main className="scan-main"><Scan /></main>`；现有 `logout`、`ticketService` 与所有状态机代码保持不变。
- Produces: `.scan-topbar`、`.scan-topbar-title`、`.scan-topbar-actions`、`.scan-topbar-link`；扫描页样式与响应式规则（不依赖 `.app--scan`/`.scan-mobile-head`）。

- [ ] **Step 1: 现状断言（应为 false / 不存在）**

在 390px 打开 `#/scan` 执行：

```js
({
  topbar: !!document.querySelector('.scan-topbar'),
  sidebar: !!document.querySelector('.sidebar'),
  overflowFree: document.documentElement.scrollWidth <= window.innerWidth,
})
```

Expected: `topbar: false`、`sidebar: false`（Task 1 已移除壳层）、`overflowFree` 记录当前值。

- [ ] **Step 2: 替换 `Scan.tsx` 的移动端头部为持久顶栏**

将 `.scan-wrap` 内现有：

```tsx
<div className="scan-mobile-head">
  <span className="scan-mobile-title">现场验票</span>
  <button type="button" className="scan-exit-btn" onClick={logout}>退出</button>
</div>
```

改为：

```tsx
<div className="scan-topbar">
  <span className="scan-topbar-title">现场验票</span>
  <div className="scan-topbar-actions">
    <a className="scan-topbar-link" href="#/events">返回管理</a>
    <button type="button" className="scan-exit-btn" onClick={logout}>退出</button>
  </div>
</div>
```

不改动其后的 `scan-head`、活动 ID、A/B 区 JSX、状态/结果卡文案、事件处理与 `verifyToken`/`startScan`/`generateScene` 逻辑。

- [ ] **Step 3: 按规格 §8.10、§9.7 重写扫描页样式**

在 `admin/src/styles.css` 修改扫描块（保留 `--scan-*` 色板与全部类名语义）：

1. `.scan-root { min-height: 100vh; padding: 20px 16px 48px; background: var(--scan-bg); color: var(--scan-ink); }`；`.scan-wrap { width:100%; max-width:480px; margin:0 auto; }`。删除 `.scan-mobile-head`/`.scan-mobile-title` 规则。
2. 新增 `.scan-topbar { display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:48px; margin-bottom:20px; }`；`.scan-topbar-title { color:var(--scan-ink); font-size:16px; font-weight:700; }`；`.scan-topbar-actions { display:flex; align-items:center; gap:8px; }`；`.scan-topbar-link, .scan-exit-btn { display:inline-flex; align-items:center; min-height:40px; padding:0 12px; border-radius:10px; font-size:13px; font-weight:600; }`；`.scan-topbar-link { color:var(--scan-ink); text-decoration:none; }`，悬停背景 `rgba(255, 248, 240, 0.08)`；`.scan-exit-btn { border:1px solid rgba(255,248,240,0.35); background:transparent; color:var(--scan-ink); }`。
3. `.scan-head h1 { margin-bottom:8px; font-size:24px; line-height:1.3; }`；`.scan-head p { color:var(--scan-ink-2); font-size:14px; }`。
4. `.scan-card { margin-bottom:16px; padding:18px; border:1px solid rgba(255,248,240,0.14); border-radius:12px; background:var(--scan-surface); color:var(--scan-ink); }`；`.scan-label` 13px 600；`.scan-desc` 13px `--scan-ink-2`；`.scan-input { width:100%; min-height:52px; padding:10px 14px; border-radius:10px; font-size:16px; }`（保留现有深色底/描边/占位符与聚焦规则）；`.scan-btn { min-height:56px; border-radius:10px; padding:0 18px; font-size:16px; font-weight:600; }`（保留主/次配色）；`.pill { min-height:44px; }`（是否已为 44px 复核）；`.scan-qr-card { border-radius:12px; padding:16px; }`；`.result-card { border-radius:10px; padding:12px 14px; font-size:14px; }`。`.scan-video` 保留 `aspect-ratio:1/1; border-radius:10px;`，空闲时隐藏占位规则保留。
5. 深色焦点：在扫描块内设置 `.scan-root :focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }`（覆盖全局深珊瑚焦点，保证深底可见）。
6. `@media (max-width:767px)`：删除 `.app--scan .nav`、`.scan-mobile-head` 规则；保留/调整为 `.scan-root { min-height:100vh; padding:16px 16px 40px; }`、`.scan-card { padding:16px; }`。

- [ ] **Step 4: 运行类型检查与构建**

Run: `cd admin && npx tsc --noEmit && npm run build`
Expected: exit 0。

- [ ] **Step 5: 浏览器验证验票页**

在 1440px 与 390px 打开 `#/scan` 执行：

```js
(() => {
  const top = document.querySelector('.scan-topbar');
  const back = document.querySelector('.scan-topbar-link');
  const sceneButtons = Array.from(document.querySelectorAll('.scan-card button.scan-btn')).filter((b) => b.textContent.includes('生成现场码'));
  const scanBtn = Array.from(document.querySelectorAll('.scan-card button.scan-btn')).find((b) => b.textContent.includes('扫码验票') || b.textContent.includes('停止扫码'));
  return {
    topbar: !!top && getComputedStyle(top).display !== 'none',
    backHref: back && back.getAttribute('href'),
    sceneDisabled: sceneButtons.map((b) => b.disabled),
    scanEnabled: scanBtn ? !scanBtn.disabled : null,
    overflowFree: document.documentElement.scrollWidth <= window.innerWidth,
  };
})()
```

Expected：`topbar: true`、`backHref: "#/events"`、`sceneDisabled: [true]`（活动 ID 为空）、`scanEnabled: true`、`overflowFree: true`。手工在「书友报名码」输入框输入无效字符串并点「验票」，确认出现可读中文错误结果卡且不展示原始 token；点击「返回管理」切到 `#/events`。若 `typeof window.BarcodeDetector === 'undefined'`，点击「扫码验票」确认立即显示降级结果卡「当前浏览器不支持摄像头扫码，请手动粘贴报名码」，随后手动输入并验票仍可走通。若本地浏览器支持 `BarcodeDetector`/摄像头且已获权限，只确认提示/降级路径即可；真实摄像头扫码能力不在本任务验收范围。

- [ ] **Step 6: Commit**

```bash
git add admin/src/pages/Scan.tsx admin/src/styles.css
git commit -m "feat(admin): make scan page standalone with dark topbar styles"
```

---

### Task 5: 清理旧样式、全量响应式/无障碍复核与交接文档

**Files:**
- Modify: `admin/src/styles.css`（清理残留旧选择器、补齐遗漏的响应式/焦点细节）
- Modify: `docs/HANDOFF.md`（新增本次重设计状态、裁定、验证与遗留项）
- Add: `docs/superpowers/specs/2026-12-19-admin-workbench-redesign.md`、`docs/superpowers/plans/2026-12-19-admin-workbench-redesign.md` 纳入版本控制

**Interfaces:**
- Consumes: Task 1–4 的壳层、组件、表单、验收页与 `.scan-*` 样式。
- Produces: 无残留旧导航/旧工具栏选择器的最终 `styles.css`；更新后的项目交接记录。

- [ ] **Step 1: 清理与静态检查**

1. 复核 Task 1–4 后的 `admin/src/styles.css`，删除仍残留的无用选择器与变量：`.nav`/`.nav-inner`/`.nav-brand`/`.nav-links`/`.nav-logout`、`.filter-card`、`.scan-mobile-head`/`.scan-mobile-title`、`.app`/`.app--scan`、`--card-shadow` 别名（确认所有规则已改用 `--shadow-card`）；删除媒体查询里对应死规则。保留 `prefers-reduced-motion` 规则与 `--scan-*` 变量。
2. 用搜索确认 `admin/src/App.tsx`、`admin/src/pages/*.tsx` 中不再出现 `filter-card`、`scan-mobile-head`、`nav-links` 等旧类名；`--ink-3` 不再用于 `::placeholder`。
3. 如浏览器复核发现遗漏（例如某宽度溢出或焦点被遮挡），仅按规格 §11/§14 做最小 CSS 修正。

- [ ] **Step 2: 运行全量检查**

Run:

```bash
npx jest --runInBand
cd admin && npx tsc --noEmit && npm run build
```

Expected: Jest 22 suites / 114 tests 全部通过；`tsc` 无错误；Vite 构建成功。记录实际数字与退出码。

- [ ] **Step 3: 全量浏览器复核（7 视图 × 5 宽度 + 键盘）**

逐项验证并记录结果：

1. 1440/1200/1024/768/390px 下访问 `#/events`、`#/registrations`（含未加载空态、`?id=` 加载）、`#/checkins`（空态/有数据）、`#/reviews`（空态/加载/错误若有）、`#/event-form`（新建与 `?id=` 编辑）、`#/scan`（空 ID 与生成），每页断言 `document.documentElement.scrollWidth <= window.innerWidth`；600px/768px/1199px/1200px 附近断点切换正常（侧栏↔顶部栏）。
2. 1440px 与 1024px：Tab 走完登录页、顶部导航、活动表格操作、活动表单、验票手动路径；焦点可见，且 1024px 下被聚焦控件不被顶部栏完全遮挡（可结合 `scrollIntoView`/实际滚动检查）；在 `#/events` 用 Tab 聚焦 `.skip-link` 并回车，`location.hash` 保持 `#/events`、`document.activeElement.id === 'main-content'`。
3. 验证 7 个视图的关键状态：活动列表三类标签与 5 个操作链接；表单必填/校验错误 Banner；报名名单已签到/未签到标签；图片失败占位（如可用）；回顾保存禁用逻辑不回归；验票页结果卡/错误卡/过期提示按现有逻辑工作；点击「退出」回到 `#/login`（如作为最后一项验证，验证后无需再登录）。
4. 记录未验证项：真实摄像头/扫码/真机设备能力未实测；无 React 组件级自动化测试（仅核心纯函数测试 + 浏览器断言）。

- [ ] **Step 4: 更新 `docs/HANDOFF.md`**

在 `docs/HANDOFF.md` 更新日期与状态，并新增「2026-12-19 管理后台数据工作台重设计」小节，至少包含：

- 规格与计划路径：`docs/superpowers/specs/2026-12-19-admin-workbench-redesign.md`、`docs/superpowers/plans/2026-12-19-admin-workbench-redesign.md`；
- 完成内容：左侧导航壳层 + 响应式顶部栏、统一数据组件与表单/表格/内容卡样式、独立深色验票页顶栏；7 个视图功能与路由不变；
- 关键裁定：方案 A（`data-dense-dashboard` + 珊瑚橙）、1200px 折叠断点、跳过链接 `preventDefault + focus` 不改 hash、占位符用 `--ink-2`、触控高度分层（40/36→44/56）、不新增只读模式与可见 dirty 标记；
- 验证结果：Jest 套件/测试数、`tsc --noEmit`、`npm run build`、各宽度浏览器复核结果；
- 遗留：真机能力未验证、无组件级自动化 DOM 测试，及其他实际发现的残留问题（如有）。

- [ ] **Step 5: Commit**

```bash
git add docs/HANDOFF.md \
  docs/superpowers/specs/2026-12-19-admin-workbench-redesign.md \
  docs/superpowers/plans/2026-12-19-admin-workbench-redesign.md
# 仅当 Step 1 仍改动了样式/页面时，再按实际路径追加，例如 admin/src/styles.css
git commit -m "chore(admin): clean up legacy styles, verify workbench redesign and update handoff"
```

（如 Task 1–4 已分别提交，且 Step 1 无额外代码变更，本提交只包含三份文档；只暂存实际有改动的文件，不要用 `admin/src/pages/` 整目录，不带上无关工作区改动。）
