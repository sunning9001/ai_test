# UI 改造 — 书友端小程序实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按已批准的 UI 设计规格重做小程序 6 个页面的视觉、状态与交互（含 14 天打卡格子、报名三态、回顾空态/图片占位），不改变现有接口契约。

**Architecture:** 视觉全部落在 `app.wxss` 的 tokens/通用类与各页 `index.wxss`；业务与状态判断留在 `miniprogram/core/` 纯函数（可被根 Jest 单测），页面 WXML/TS 只做数据绑定与薄胶水。遵循既有 `apiClient`、`resolveAssetUrl`、`uploadImage`、`qrMatrix` 与 `messageForError`。

**Tech Stack:** 原生微信小程序（TypeScript + WXML + WXSS），无构建依赖；Jest + ts-jest 根目录测试；`tsc -p miniprogram/tsconfig.json` 类型检查。

**Spec:** `docs/superpowers/specs/2026-12-18-ui-design.md`（视觉方向：A 配色 + B 纸卡质感；业务范围见 `docs/superpowers/specs/2026-12-17-reading-club-app-design.md`）。

## Global Constraints

- 不引入 npm UI 库、图标库、自定义字体或需要构建的样式方案；只用原生 WXSS/原生组件。
- 设计 tokens 以规格 §6.1 为准（底色 `#FFF8F0`、墨色 `#241F1C`、主色 `#FF6B4A`、主色深 `#C93D21`、mint `#2EC4B6`、lemon `#FFC53D` 等）；主按钮=珊瑚底 + `--ink` 字；渲染对比度 ≥ 4.5:1。
- 顶部导航背景 `#FFF8F0`、黑色文字；页面标题按规格逐页设置（活动列表保持「多巴胺读书会」）。
- 活动状态文案固定三态：`即将开始`（lemon）/`共读中`（mint）/`已结束`（neutral），不显示「报名中」。
- 不新增或修改后端接口/字段；相对上传路径必须经 `resolveAssetUrl` 解析后才能给 `<image src>`。
- 未登录不发受保护请求；已登录未报名本期不请求 `GET /api/events/:id/checkins`（会 403 `NOT_THIS_EVENT`）。
- 页面新增/修改文案一律简体中文，错误文案复用 `messageForError`（未知 code 时可兜底）。
- 每个任务完成后：`npx jest tests/mp-*.test.ts --runInBand` 与 `npm run typecheck:mp` 必须通过；提交时只 `git add` 本任务文件。

## Review Focus

- **未登录 / 已登录未报名本期打开打卡页**：不能触发任何受保护接口（尤其不能请求动态流），显示「报名后即可参与打卡」+「去报名」与登录引导。
- **活动时间为 ISO 字符串或边界时刻**：状态判断必须基于 `normalizeEvent` 后的 `Date`；`now === checkinStart` / `now === checkinEnd` 均为「共读中」。
- **动态流/回顾图片 JSON 非法或加载失败**：不能白屏或抛出；非法 JSON 返回空图片列表，加载失败显示「图片加载失败」占位块，相对路径解析为后端完整地址。
- **打卡窗口外、已打卡日、图片上限**：窗口外格子不可点且无表单；选中已打卡日只显示只读提示；选图数量不超过 `maxImages - 当前数量`。
- **报名表单与二维码**：手机号选填但填了必须 11 位数字；409 `ALREADY_REGISTERED` 隐藏表单并提示；二维码 canvas 在成功态渲染后绘制，不把 token 写入 storage 或显示原文。

---

### Task 1: 小程序基础样式 tokens + 状态/格式化纯函数

**Files:**
- Create: `miniprogram/core/event-status.ts`
- Create: `miniprogram/core/format.ts`
- Create: `tests/mp-ui.test.ts`
- Modify: `miniprogram/app.wxss`
- Modify: `miniprogram/app.json`

**Interfaces:**
- Produces: `interface EventStatus { key: 'upcoming' | 'ongoing' | 'ended'; label: string; tone: 'lemon' | 'mint' | 'neutral' }`
- Produces: `getEventStatus(event: { checkinStart: Date; checkinEnd: Date }, now?: Date): EventStatus`
- Produces: `formatMonthDay(date: Date): string`、`formatDateTime(date: Date): string`、`formatTimeRange(start: Date, end: Date): string`、`formatDateBlock(date: Date): { top: string; bottom: string; full: string }`、`fileNameFromUrl(url: string): string`

- [ ] **Step 1: Write the failing test** — `tests/mp-ui.test.ts`

```ts
import { getEventStatus } from '../miniprogram/core/event-status';
import {
  formatMonthDay,
  formatDateTime,
  formatTimeRange,
  formatDateBlock,
  fileNameFromUrl,
} from '../miniprogram/core/format';

describe('getEventStatus', () => {
  const base = {
    checkinStart: new Date(2026, 11, 1, 0, 0),
    checkinEnd: new Date(2026, 11, 14, 23, 59),
  };

  it('按时间返回即将开始/共读中/已结束及色系', () => {
    expect(getEventStatus(base, new Date(2026, 10, 30))).toEqual({ key: 'upcoming', label: '即将开始', tone: 'lemon' });
    expect(getEventStatus(base, new Date(2026, 11, 1, 0, 0))).toEqual({ key: 'ongoing', label: '共读中', tone: 'mint' });
    expect(getEventStatus(base, new Date(2026, 11, 14, 23, 59))).toEqual({ key: 'ongoing', label: '共读中', tone: 'mint' });
    expect(getEventStatus(base, new Date(2026, 11, 15, 0, 0))).toEqual({ key: 'ended', label: '已结束', tone: 'neutral' });
  });
});

describe('format helpers', () => {
  it('中文日期、时间、区间与日期块', () => {
    expect(formatMonthDay(new Date(2026, 11, 18))).toBe('12月18日');
    expect(formatDateTime(new Date(2026, 11, 18, 9, 5))).toBe('12月18日 09:05');
    expect(formatTimeRange(new Date(2026, 11, 1), new Date(2026, 11, 14))).toBe('12月1日 – 12月14日');
    expect(formatDateBlock(new Date(2026, 0, 5))).toEqual({ top: '1月', bottom: '05', full: '1月5日' });
  });

  it('fileNameFromUrl 提取文件名并容错', () => {
    expect(fileNameFromUrl('/uploads/ppt/demo.pptx')).toBe('demo.pptx');
    expect(fileNameFromUrl('https://cdn.test/a/b/c.png?x=1')).toBe('c.png');
    expect(fileNameFromUrl('')).toBe('');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/mp-ui.test.ts --runInBand`
Expected: FAIL — Cannot find module `../miniprogram/core/event-status`。

- [ ] **Step 3: Implement**

- `miniprogram/core/event-status.ts`：导出上述 `EventStatus` 与 `getEventStatus(event, now = new Date())`；`now < checkinStart` → `upcoming`，`now <= checkinEnd` → `ongoing`，否则 `ended`；label/tone 按测试与规格固定。
- `miniprogram/core/format.ts`：本地时间格式化；`formatDateTime` 用 24 小时制并补零（`HH:mm`）；`formatTimeRange` 为 `${formatMonthDay(start)} – ${formatMonthDay(end)}`；`formatDateBlock` 的 `bottom` 两位补零；`fileNameFromUrl` 去掉 `?`/`#` 后取最后一段，空串返回 `''`。
- `miniprogram/app.json`：`window.navigationBarBackgroundColor` 改为 `#FFF8F0`，其余保持。
- `miniprogram/app.wxss`：按规格 §6.1–§6.3 在 `page` 选择器定义全部颜色/字体/圆角/阴影变量与 `background: var(--bg); color: var(--ink)`，并写通用类：`.page`（左右 32rpx、底部安全区）、`.eyebrow`、`.page-title`、`.card`（白底/1px `--line`/32rpx 圆角/纸感阴影/36rpx 内边距）、`.card-title`、`.section-title`、`.muted`、`.error-text`、`.btn`（88rpx 高、24rpx 圆角、去掉原生 `::after` 边框、通栏）、`.btn-primary`（`--primary` 底 + `--ink` 字）、`.btn-secondary`、`.btn-ghost`、`button[disabled]` 禁用态、`.tag` + `.tag-lemon/.tag-mint/.tag-neutral`、`.banner` + `.banner-error/.banner-success/.banner-info`、`.empty-state/.empty-badge`、`.skeleton`（静态 `--surface-soft` 块）、`.field/.field-label/.required/.input/.textarea`、`.thumb-grid/.thumb-failed`（图片失败占位）。
- 字体栈按规格 §6.2；rpx 换算按 1px=2rpx。

- [ ] **Step 4: Run tests and typecheck**

Run: `npx jest tests/mp-ui.test.ts --runInBand && npm run typecheck:mp`
Expected: PASS（`tests/mp-ui.test.ts` 全部断言通过），typecheck 无错误。

- [ ] **Step 5: Commit**

```bash
git add miniprogram/core/event-status.ts miniprogram/core/format.ts tests/mp-ui.test.ts miniprogram/app.wxss miniprogram/app.json
git commit -m "feat(miniprogram): add UI tokens, event status and format helpers"
```

---

### Task 2: 活动列表与活动详情页

**Files:**
- Modify: `miniprogram/pages/events/index.ts`、`index.wxml`、`index.wxss`、`index.json`
- Modify: `miniprogram/pages/event-detail/index.ts`、`index.wxml`、`index.wxss`、`index.json`

**Interfaces:**
- Consumes: Task 1 的 `getEventStatus`、`formatDateBlock`、`formatTimeRange`、`formatMonthDay`、`formatDateTime`（路径 `../../core/...`）。
- Page data 约定：列表 `data = { loading: boolean; error: boolean; events: Array<Event & { status: EventStatus; block: ReturnType<typeof formatDateBlock>; rangeText: string }> }`；详情 `data = { loading: boolean; error: boolean; notFound: boolean; event: Event | null; status: EventStatus | null; rangeText: string; eventDateText: string; ruleTags: string[] }`。

- [ ] **Step 1: 活动列表页**

`pages/events/index.json`：`{ "navigationBarTitleText": "多巴胺读书会" }`。`index.ts` 增加 `load()`：置 `loading`、清 `error`，调 `eventsService.listEvents()` 后按 `getEventStatus(e, new Date())`、`formatDateBlock(e.eventDate)`、`formatTimeRange(e.checkinStart, e.checkinEnd)` 映射到 data；失败置 `error: true`（不再只弹 toast）；`onLoad` 调 `load`；`openDetail` 保留 `?id=` 跳转。`index.wxml` 按规格 §9.1 输出：
- 页头 `.eyebrow`「无锡多巴胺读书会」+ `.page-title`「近期活动」。
- 加载中：2 张骨架卡（`.skeleton` 行）。
- 错误态：纸卡内 `error-text`「活动加载失败，请重试」+ 次按钮「重新加载」`bindtap="load"`。
- 空态：`.empty-state`（「读」圆徽标 +「暂无活动，敬请期待」+ 说明）。
- 正常列表：纸卡 `bindtap="openDetail"`，左侧 96rpx 日期块（`block.top` / `block.bottom`），右侧标题（32rpx/600，两行截断）、地点、`共读 {{item.checkinDays}} 天 · {{item.rangeText}}`、状态标签 `class="tag tag-{{item.status.tone}}"` 显示 `item.status.label`。
- `index.wxss` 只写列表/日期块/骨架等页面特有布局；保留 `page` 内边距与安全区。

- [ ] **Step 2: 活动详情页**

`pages/event-detail/index.json`：`{ "navigationBarTitleText": "活动详情" }`。`index.ts` 实现 `load()`：无 `id` 直接 `notFound`；成功时计算上述字段；`ruleTags` 按 `requireText ? '文字必填' : '文字可选'`、`requireImage ? '图片必填' : '图片可选'`、`最多${maxImages}图` 生成；捕获错误时若 `err instanceof ApiError && err.status === 404` → `notFound: true`，否则 `error: true`；提供 `retry` 重新加载、`backToList` 用 `wx.reLaunch({ url: '/pages/events/index' })`。`index.wxml` 按规格 §9.2：
- 加载中骨架主卡 + 安排卡。
- 404/缺 id：空态卡「活动不存在」+ 次按钮「返回活动列表」。
- 错误：错误卡「加载失败，请重试」+ 次按钮「重试」`bindtap="retry"`。
- 正常：主纸卡（状态标签 `tag tag-{{status.tone}}`、标题 44rpx/700、地点、时间 `rangeText`/`eventDateText`、描述 `white-space: pre-wrap`）；共读安排卡（共读时间、共读天数、规则标签循环渲染）；底部操作区：主按钮通栏「报名参加」，两列次按钮「每日打卡」「扫码签到」，通栏次按钮「活动回顾」。跳转保持现有 `?id=` 路由。
- `index.wxss` 写卡片/按钮网格/标签等页面特有样式。

- [ ] **Step 3: Verify**

Run: `npm run typecheck:mp && npx jest tests/mp-ui.test.ts --runInBand`
Expected: PASS。

- [ ] **Step 4: Commit**

```bash
git add miniprogram/pages/events miniprogram/pages/event-detail
git commit -m "feat(miniprogram): restyle events list and detail pages with states"
```

---

### Task 3: 打卡核心逻辑与 14 天打卡页

**Files:**
- Modify: `miniprogram/core/checkin.ts`
- Modify: `miniprogram/core/auth.ts`
- Modify: `miniprogram/pages/checkin/index.ts`、`index.wxml`、`index.wxss`、`index.json`
- Modify: `tests/mp-ui.test.ts`、`tests/mp-auth.test.ts`

**Interfaces:**
- Produces in `core/checkin.ts`:
  - `interface FeedItem { id?: string; day: number; content: string; images: string[] }`
  - `interface CheckinPageData { state: 'logged_out' | 'not_registered' | 'ok'; registrationId?: string; checkedDays: number[]; feed: FeedItem[] }`
  - `loadCheckinPageData(client: ApiClient, eventId: string, loggedIn: boolean): Promise<CheckinPageData>`
  - `parseFeed(raw: unknown, baseUrl?: string): FeedItem[]`
  - `interface DayCell { day: number; checked: boolean; selected: boolean; selectable: boolean }`
  - `buildDayCells(totalDays: number, checkedDays: number[], selectedDay: number, canSubmit: boolean): DayCell[]`
  - `initialDay(totalDays: number, checkedDays: number[]): number`（首个未打卡日；全部已打卡返回 1）
  - `remainingImageSlots(maxImages: number, currentCount: number): number`（不小于 0）
  - 保留既有 `createCheckinService`、`dayFromPickerIndex` 等导出不破坏旧测试。
- `core/auth.ts` 的 `ERROR_MESSAGES` 增补：`ALREADY_CHECKED_IN`→「这一天已经打卡过了」、`WECHAT_LOGIN_FAILED`→「登录失败，请重试」、`CONTENT_REQUIRED`→「请填写读后感文字」、`IMAGE_REQUIRED`→「请上传至少一张图片」、`TOO_MANY_IMAGES`→「图片数量超过上限」、`UPLOAD_ERROR`→「图片上传失败，请重试」、`INVALID_DAY`→「打卡天数无效」。

- [ ] **Step 1: Write failing tests** — 追加到 `tests/mp-ui.test.ts`

```ts
import { createApiClient, Requester } from '../miniprogram/core/api';
import {
  loadCheckinPageData,
  parseFeed,
  buildDayCells,
  initialDay,
  remainingImageSlots,
} from '../miniprogram/core/checkin';

function clientWith(log: string[], routes: Record<string, unknown>) {
  const request: Requester = async (method, url) => {
    const pathname = new URL(url).pathname;
    log.push(`${method} ${pathname}`);
    return { status: 200, data: routes[pathname] ?? [] };
  };
  return createApiClient({ baseUrl: 'http://api', getToken: () => 't', request });
}

describe('checkin page data', () => {
  it('未登录零请求；未报名只请求我的报名且不请求动态流', async () => {
    const log: string[] = [];
    const client = clientWith(log, { '/api/me/registrations': [{ id: 'r-other', eventId: 'e-other' }] });
    await expect(loadCheckinPageData(client, 'e1', false)).resolves.toEqual({
      state: 'logged_out', checkedDays: [], feed: [],
    });
    expect(log).toEqual([]);

    log.length = 0;
    await expect(loadCheckinPageData(client, 'e1', true)).resolves.toEqual({
      state: 'not_registered', checkedDays: [], feed: [],
    });
    expect(log).toEqual(['GET /api/me/registrations']);
  });

  it('已报名时读取本人打卡与动态流并解析图片', async () => {
    const log: string[] = [];
    const client = clientWith(log, {
      '/api/me/registrations': [{ id: 'r1', eventId: 'e1' }],
      '/api/registrations/r1/checkins': [{ id: 'c0', day: 2, content: 'ok', images: '[]' }],
      '/api/events/e1/checkins': [{ id: 'c1', day: 2, content: '读后感', images: '["/uploads/a.png"]' }],
    });
    const data = await loadCheckinPageData(client, 'e1', true);
    expect(data.state).toBe('ok');
    expect(data.registrationId).toBe('r1');
    expect(data.checkedDays).toEqual([2]);
    expect(data.feed).toEqual([
      { id: 'c1', day: 2, content: '读后感', images: [expect.stringContaining('/uploads/a.png')] },
    ]);
    expect(log).toEqual([
      'GET /api/me/registrations',
      'GET /api/registrations/r1/checkins',
      'GET /api/events/e1/checkins',
    ]);
  });

  it('parseFeed 容错非法 JSON/空值并解析相对路径', () => {
    expect(parseFeed(null)).toEqual([]);
    expect(parseFeed([{ id: 'c1', day: 3, content: 'hi', images: 'not-json' }], 'http://api')).toEqual([
      { id: 'c1', day: 3, content: 'hi', images: [] },
    ]);
    expect(
      parseFeed([{ day: 2, content: 'x', images: '["/uploads/a.png","https://cdn.test/b.png"]' }], 'http://api')[0].images,
    ).toEqual(['http://api/uploads/a.png', 'https://cdn.test/b.png']);
  });

  it('14 天格子/初始日/剩余图片槽位', () => {
    expect(buildDayCells(3, [2], 2, true)).toEqual([
      { day: 1, checked: false, selected: false, selectable: true },
      { day: 2, checked: true, selected: true, selectable: true },
      { day: 3, checked: false, selected: false, selectable: true },
    ]);
    expect(buildDayCells(2, [], 1, false).every((c) => !c.selectable)).toBe(true);
    expect(initialDay(3, [1, 3])).toBe(2);
    expect(initialDay(3, [1, 2, 3])).toBe(1);
    expect(remainingImageSlots(3, 1)).toBe(2);
    expect(remainingImageSlots(3, 5)).toBe(0);
  });
});
```

在 `tests/mp-auth.test.ts` 追加：

```ts
it('messageForError 覆盖打卡/上传/登录错误码', () => {
  expect(messageForError('ALREADY_CHECKED_IN')).toMatch(/已打卡/);
  expect(messageForError('WECHAT_LOGIN_FAILED')).toMatch(/登录失败/);
  expect(messageForError('CONTENT_REQUIRED')).toMatch(/读后感/);
  expect(messageForError('UPLOAD_ERROR')).toMatch(/上传/);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest tests/mp-ui.test.ts tests/mp-auth.test.ts --runInBand`
Expected: FAIL — 缺少新导出与错误文案。

- [ ] **Step 3: Implement core**

`loadCheckinPageData`：`loggedIn=false` 直接返回 `logged_out` 不发请求；否则 `GET /api/me/registrations` 找 `eventId` 匹配项，没有则返回 `not_registered`（不得调用后续两个接口）；有则依次 `GET /api/registrations/:id/checkins`（提取 `day`）与 `GET /api/events/:id/checkins`（`parseFeed` 解析），返回 `ok`。`parseFeed` 对非数组/非法图片 JSON/非字符串项容错，图片逐个 `resolveAssetUrl`（默认 `config.baseUrl`，可传 baseUrl）；无题/字段缺失时 `day` 为 `Number(...)||0`、`content` 为字符串。

- [ ] **Step 4: Implement checkin page**

`pages/checkin/index.json`：`{ "navigationBarTitleText": "每日打卡" }`。`index.ts` 数据：`loading, error, event, status, rangeText, state, registrationId, checkedDays, cells, day, content, images, submitting, err, canSubmit, windowHint, feed`；`onLoad` 记录 `eventId` 后 `load()`：先 `events.getEvent`（失败→`error`），再 `loadCheckinPageData(apiClient, id, tokenStore.isLoggedIn())`；`state === 'ok'` 时用 `initialDay` 设 `day`、`buildDayCells` 设格子、`feed` 映射图片为 `{src, failed:false}`；计算 `canSubmit = checkins.canSubmit(event, new Date())`、`windowHint = now < checkinStart ? '打卡窗口未开放，暂时只能查看' : now > checkinEnd ? '打卡窗口已结束，本期打卡仅可查看' : ''`；`state` 非 `ok` 时 `feed: []`。失败置 `error` 并提供 `retry` 重试。图片选择用 `wx.chooseMedia` 的 `count: remainingImageSlots(event.maxImages, images.length)`，为 0 时提示「图片数量已达上限」；`selectDay` 仅当 `cell.selectable` 时设置 `day` 并重建 `cells`；`submit` 用 `checkins.validateCheckin` 校验、`uploadImage` 逐个上传、`checkins.submitCheckin(registrationId, day, content, urls)`；成功清空 `content/images/err`，重新 `loadCheckinPageData(..., true)` 刷新 `checkedDays` 与 `feed`，toast「打卡成功」；失败保留内容并显示 `messageForError(code)`；提交中禁用按钮。`onFeedImageError` 用 dataset 索引把对应 `feed[i].images[j].failed` 置 true。

`index.wxml` 按规格 §9.4：
- 加载骨架 / 错误卡+重试。
- `state === 'logged_out'`：登录引导卡 + 主按钮「去登录」跳 `register?id={{eventId}}`。
- `state === 'not_registered'`：空态卡「报名后即可参与打卡」+ 主按钮「去报名」跳 `register?id={{eventId}}`。
- `state === 'ok'`：顶部活动摘要卡（标题/时间/规则摘要）；进度区「共读进度」+「已打卡 {{checkedDays.length}}/{{event.checkinDays}}」；14 天格子（`.day-grid` 7 列，每格 `role="button"`/`aria-label`，`class` 加 `is-checked`/`is-selected`/`is-disabled`，已打卡显示 ✓）+ 图例；`wx:if="{{canSubmit}}"` 时显示打卡卡：若选中日已打卡 → 只读卡「第 {{day}} 天已打卡」+ 提示，否则表单（textarea 占位「写下今天的读后感」、已选图片缩略图带删除 ×、添加图片按钮、剩余计数、提交按钮禁用态与「提交中…」、错误文案）；`windowHint` 非空时显示 `.banner.banner-info`。
- `feed` 区域标题「本期书友动态」；空态卡「还没有书友打卡，来写第一篇吧」；动态卡显示 `第 {{item.day}} 天` 标签、正文（保留换行）、3 列图片网格，图片失败占位「图片加载失败」。
`index.wxss` 写摘要卡、7 列格子状态、进度、缩略图 ×、动态网格等页面样式。

- [ ] **Step 5: Run tests and typecheck**

Run: `npx jest tests/mp-ui.test.ts tests/mp-auth.test.ts --runInBand && npm run typecheck:mp`
Expected: PASS。

- [ ] **Step 6: Commit**

```bash
git add miniprogram/core/checkin.ts miniprogram/core/auth.ts miniprogram/pages/checkin tests/mp-ui.test.ts tests/mp-auth.test.ts
git commit -m "feat(miniprogram): add 14-day checkin grid and three-state checkin page"
```

---

### Task 4: 报名页三态与报名校验

**Files:**
- Modify: `miniprogram/core/session.ts`
- Modify: `miniprogram/pages/register/index.ts`、`index.wxml`、`index.wxss`、`index.json`
- Modify: `tests/mp-ui.test.ts`

**Interfaces:**
- Produces in `core/session.ts`: `validateRegistrationInput(name: string, phone: string): string | null`。
- 保留 `createSessionService`、`ensureLoggedIn`、`RegisterResult` 行为不变。

- [ ] **Step 1: Write failing test** — 追加到 `tests/mp-ui.test.ts`

```ts
import { validateRegistrationInput } from '../miniprogram/core/session';

describe('validateRegistrationInput', () => {
  it('姓名必填、手机号选填但填了须 11 位数字', () => {
    expect(validateRegistrationInput('', '')).toBe('请填写姓名');
    expect(validateRegistrationInput(' 张三 ', '')).toBeNull();
    expect(validateRegistrationInput('张三', '13800138000')).toBeNull();
    expect(validateRegistrationInput('张三', '138')).toBe('请输入 11 位手机号');
    expect(validateRegistrationInput('张三', '138 0013 8000')).toBe('请输入 11 位手机号');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/mp-ui.test.ts --runInBand`
Expected: FAIL — `validateRegistrationInput` is not a function。

- [ ] **Step 3: Implement validation**

`name.trim() === ''` 返回 `请填写姓名`；`phone.trim()` 非空且不匹配 `/^\d{11}$/` 返回 `请输入 11 位手机号`；否则返回 `null`。

- [ ] **Step 4: Implement register page**

`pages/register/index.json`：`{ "navigationBarTitleText": "报名参加" }`。`index.ts` 数据：`eventId, loggedIn, name, phone, qrToken, alreadyRegistered, submitting, loggingIn, msg`；`onLoad` 记录 `eventId` 与 `loggedIn: tokenStore.isLoggedIn()`；`onShow` 刷新 `loggedIn`（已成功态保持）。`doLogin`：置 `loggingIn`，用 `wx.login` 取 code 后 `session.loginWithWechat(code)`（内部 `saveToken`），成功 `setData({ loggedIn: true, loggingIn: false, msg: '' })` 并 toast「已登录」；失败按 `messageForError(err instanceof ApiError ? err.code : 'WECHAT_LOGIN_FAILED')` 设置错误文案。`doRegister`：若已提交中直接 return；未登录提示「请先登录」；缺 `eventId` 提示「缺少活动 ID」；先 `validateRegistrationInput` 校验，再置 `submitting`、清 `msg`；成功 `setData({ msg:'报名成功', qrToken: result.qrToken || '', submitting:false }, () => { wx.nextTick(() => { if (this.data.qrToken) this.drawQr(this.data.qrToken); }); })` 并 toast「报名成功」；`ALREADY_REGISTERED` → `setData({ alreadyRegistered: true, submitting: false })`；其他错误 `messageForError(code)`；`drawQr` 保持现有 canvas 绘制与 dpr/留白逻辑，不显示 token 文本、不写 storage。`backToEvent`：`wx.navigateBack({ delta: 1, fail: () => wx.redirectTo({ url: \`/pages/event-detail/index?id=${this.data.eventId}\` }) })`。

`index.wxml` 按规格 §9.3 三态：
- 未登录：登录卡（标题「微信登录」、说明「仅用于活动报名与打卡身份」、主按钮「微信登录」/「登录中…」禁用、错误文案）。
- 已登录未报名且无成功态：表单卡（姓名*、手机号选填说明；按钮「提交报名」/「提交中…」禁用；错误文案）。
- 报名成功：成功卡（`.banner.banner-success`「报名成功」、说明「现场出示下方报名码供主理人扫码验票」、白色二维码卡内 `<canvas type="2d" id="qrCanvas" class="qr-canvas">`、次按钮「返回活动」）。
- 已报名（409）：提示卡「你已报名本期活动」+ 次按钮「返回活动」，隐藏表单与二维码。
- `index.wxss` 写登录卡/表单/二维码白卡居中/按钮样式；`.qr-canvas` 400rpx 方形白底内留白。

- [ ] **Step 5: Run tests and typecheck**

Run: `npx jest tests/mp-ui.test.ts tests/mp-auth.test.ts --runInBand && npm run typecheck:mp`
Expected: PASS。

- [ ] **Step 6: Commit**

```bash
git add miniprogram/core/session.ts miniprogram/pages/register tests/mp-ui.test.ts
git commit -m "feat(miniprogram): restyle register flow with login/form/qr states"
```

---

### Task 5: 现场扫码签到与活动回顾页

**Files:**
- Modify: `miniprogram/core/reviews.ts`
- Modify: `miniprogram/pages/scan-in/index.ts`、`index.wxml`、`index.wxss`、`index.json`
- Modify: `miniprogram/pages/reviews/index.ts`、`index.wxml`、`index.wxss`、`index.json`
- Modify: `tests/mp-ui.test.ts`

**Interfaces:**
- Produces in `core/reviews.ts`: `isEmptyReview(review: Pick<Review, 'photos' | 'pptFiles' | 'processText'>): boolean`。
- Consumes: Task 1 的 `fileNameFromUrl`、既有 `resolveAssetUrl`。

- [ ] **Step 1: Write failing test** — 追加到 `tests/mp-ui.test.ts`

```ts
import { isEmptyReview } from '../miniprogram/core/reviews';

describe('isEmptyReview', () => {
  it('无照片、无 PPT 且文字为空白时为空', () => {
    expect(isEmptyReview({ photos: [], pptFiles: [], processText: '   ' })).toBe(true);
    expect(isEmptyReview({ photos: ['/uploads/a.png'], pptFiles: [], processText: '' })).toBe(false);
    expect(isEmptyReview({ photos: [], pptFiles: [], processText: '流程' })).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/mp-ui.test.ts --runInBand`
Expected: FAIL — `isEmptyReview` is not a function。

- [ ] **Step 3: Implement `isEmptyReview`**

按 `photos.length === 0 && pptFiles.length === 0 && processText.trim() === ''` 返回布尔值。

- [ ] **Step 4: Implement scan-in page**

`pages/scan-in/index.json`：`{ "navigationBarTitleText": "现场签到" }`。`index.ts` 数据：`eventId, loggedIn, scanning, result: { kind: 'success' | 'error' | 'info'; text: string } | null`；`onLoad` 记录 id 与登录态，`onShow` 刷新 `loggedIn`。`scan`：未登录 → `setData({ result: { kind:'info', text:'请先登录后再扫码签到' } })`，不调用 `wx.scanCode`；已登录 → 置 `scanning`，调 `wx.scanCode`：`success` 时 `await tickets.scanIn(eventId, res.result)`，成功结果卡「签到成功」+ toast；失败结果卡 `messageForError(code)`；`fail` 时若 `errMsg` 含 `cancel` 仅轻 toast「已取消扫码」，否则结果卡「扫码失败，请重试」；所有分支结束 `scanning: false`。`goLogin` 跳 `register?id=${eventId}`。`index.wxml` 按规格 §9.5：说明卡（现场签到/说明）、主按钮大号 `btn btn-primary btn-scan`（「扫码签到」/「扫码中…」，`disabled="{{scanning}}"`）、未登录时提示条 + 次按钮「去登录」、结果卡 `class="result-card result-card--{{result.kind}}"`（success 带 ✓），全部通过数据绑定显示，不只用 toast。`index.wxss` 写大按钮与结果卡配色（成功 mint-soft/#0E5F50、错误 danger-soft/#A31F1F、提示 lemon-soft/#7A4A00）。

- [ ] **Step 5: Implement reviews page**

`pages/reviews/index.json`：`{ "navigationBarTitleText": "活动回顾" }`。`index.ts` 数据：`loading, error, eventId, photos: Array<{ url: string; failed: boolean }>, pptFiles: Array<{ url: string; name: string }>, processText, isEmpty`；`load()` 置 `loading`、清 `error`，调 `reviews.getReview(id)`，经 `resolveAssetUrl` 解析照片与 PPT，照片映射为 `{ url, failed: false }`，PPT 映射为 `{ url, name: fileNameFromUrl(url) }`，`isEmpty = isEmptyReview(...)`；失败置 `error: true`（不再只 toast）；`onLoad` 保存 id 并调用 `load`。`onPhotoError` 按 dataset 置对应 `photos[i].failed = true`；`previewImage` 用当前 `url` 与所有已解析照片 URL 调 `wx.previewImage`（仅未失败项或全部均可）；`openPpt` 调 `wx.downloadFile({ url, success: res => { if (res.statusCode === 200) wx.openDocument({ filePath: res.tempFilePath, showMenu: true, fail: () => wx.showToast({ title:'无法打开该资料', icon:'none' }) }); else wx.showToast({ title:'资料下载失败', icon:'none' }); }, fail: () => wx.showToast({ title:'资料下载失败', icon:'none' }) })`。`index.wxml` 按规格 §9.6：页头标题区「活动回顾」；加载骨架；错误卡「回顾加载失败，请重试」+ 次按钮「重试」`bindtap="load"`；`isEmpty` 时空态卡「本期回顾整理中，敬请期待」；否则按区块渲染：照片区（有照片时显示 3 列照片墙，每张 `mode="aspectFill"`，失败显示 `.thumb-failed`「图片加载失败」；点击预览）、流程回顾区（`processText` 非空时纸卡多行保留换行）、资料下载区（PPT 列表项：`PPT` 徽标 + 文件名 + `›`，整项点击 `openPpt`）。`index.wxss` 写页头、3 列照片墙、方形缩略图失败占位、PPT 列表样式。

- [ ] **Step 6: Run tests and typecheck**

Run: `npx jest tests/mp-ui.test.ts tests/mp-services.test.ts --runInBand && npm run typecheck:mp`
Expected: PASS。

- [ ] **Step 7: Commit**

```bash
git add miniprogram/core/reviews.ts miniprogram/pages/scan-in miniprogram/pages/reviews tests/mp-ui.test.ts
git commit -m "feat(miniprogram): restyle scan-in and reviews pages with result states"
```

---

## 完成标准

- 6 个页面全部按规格 §9.1–§9.6 的结构和状态渲染，WXSS 中无硬编码旧绿色 `#07c160` 主按钮。
- `npx jest --runInBand` 全部通过（含新增 `tests/mp-ui.test.ts`）且 `npm run typecheck:mp` 通过。
- 微信开发者工具编译无报错；活动列表/详情/报名/打卡/扫码签到/回顾在模拟器中无横向溢出，关键文案与状态矩阵一致。
