# 读书会小程序端 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现书友使用的微信小程序:浏览活动、报名、14 天打卡(文字+图片)、扫码签到、查看活动回顾,对接自建后端 API。

**Architecture:** 原生微信小程序(TypeScript),页面负责渲染与交互,业务逻辑集中在 `miniprogram/core/` 的纯函数与 API 客户端中,便于在 Node/Jest 下测试。所有网络请求经 `apiClient`(带 token 注入与统一错误映射),身份 token 存本地 storage。页面通过 `core` 层提供的服务调用后端,不直接拼 URL。

**Tech Stack:** 原生微信小程序(WXML/WXSS/JS,TypeScript 编译),Jest(测试 core 层纯逻辑),后端 API 见 `README.md`。

**Spec:** `docs/superpowers/specs/2026-12-17-reading-club-app-design.md`
**依赖后端计划:** `docs/superpowers/plans/2026-12-17-backend.md`(API 已实现)

## Global Constraints

- 书友端必须是微信小程序。
- 报名免费,不接微信支付。
- 打卡:每天一篇,文字必填、图片可选(≤ maxImages),允许补卡、不强制连续,窗口结束只读;本期书友可见彼此打卡动态流(只读),无点赞/评论/转发/排行榜。
- 身份用微信授权 openid,token 存本地,请求带 Bearer token。
- 验票:书友扫现场码自助签到(小程序侧只需扫码并调用后端);另可展示报名码供主理人扫(后端已生成 qrToken,本端展示二维码)。
- 错误响应统一 `{error:{code,message}}`,映射为可读提示。

## Review Focus

- 未登录访问需鉴权操作(报名/打卡/扫码签到)→ 必须先引导微信登录,不能发出无 token 请求(测试见 Task 2、Task 5)。
- 打卡图片超过 maxImages → 本地即拦截,不发请求(测试见 Task 6)。
- 打卡窗口只读 → 页面不提供提交入口,提交被拒时给明确提示(测试见 Task 6)。
- API 返回 401 → 清除本地 token 并要求重新登录(测试见 Task 2)。
- 报名重复(409)→ 给"已报名"提示而非报错崩溃(测试见 Task 5)。

---

## File Structure

```
miniprogram/
  app.json, app.ts, app.wxss
  project.config.json
  pages/
    events/index.{ts,wxml,wxss,json}        # 活动列表
    event-detail/index.{ts,wxml,wxss,json}  # 活动详情 + 报名 + 展示报名码
    checkin/index.{ts,wxml,wxss,json}        # 14 天打卡 + 本期动态流
    scan-in/index.{ts,wxml,wxss,json}        # 扫码签到
    reviews/index.{ts,wxml,wxss,json}        # 活动回顾
  core/
    api.ts            # apiClient:baseUrl/token 注入/错误映射
    auth.ts           # token 存储与微信登录编排
    checkin.ts        # 打卡规则判断(可提交/图片校验)
    config.ts         # baseUrl 等配置
  utils/
    qr.ts             # 由 qrToken 生成展示用二维码数据(调用 qrcode 库或后端)
tests/
  api.test.ts
  auth.test.ts
  checkin.test.ts
```

---

### Task 1: 小程序工程骨架与测试基线

**Files:**
- Create: `miniprogram/app.json`, `miniprogram/app.ts`, `miniprogram/app.wxss`, `miniprogram/project.config.json`, `miniprogram/core/config.ts`, `tests/smoke.test.ts`

**Interfaces:**
- Produces: `config`(`baseUrl` 可配),小程序根配置。

- [ ] **Step 1: 写失败的冒烟测试**

```ts
// tests/smoke.test.ts
import { config } from '../miniprogram/core/config';
it('配置含 baseUrl', () => {
  expect(config.baseUrl).toMatch(/^https?:\/\//);
});
```

- [ ] **Step 2: 确认失败**

Run: `npm test -- smoke`
Expected: FAIL(找不到 config)

- [ ] **Step 3: 实现最小骨架**

`core/config.ts` 导出 `config = { baseUrl: process.env.API_BASE_URL || 'http://localhost:3000' }`。`app.json` 声明页面路径(先空 pages 数组占位,后续任务补)。`app.ts` 空 App({})。`app.wxss` 基础样式。`project.config.json` 最小配置(appid 占位 `touristappid`,编译 TypeScript 需 `setting.useCompilerPlugins` 或构建脚本;本计划不强制真机编译,core 层由 Jest 验证)。

- [ ] **Step 4: 确认通过**

Run: `npm test -- smoke`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add miniprogram tests/smoke.test.ts
git commit -m "feat: miniprogram skeleton and config"
```

---

### Task 2: API 客户端与鉴权存储

**Files:**
- Create: `miniprogram/core/api.ts`, `miniprogram/core/auth.ts`, `tests/api.test.ts`, `tests/auth.test.ts`

**Interfaces:**
- Consumes: `config`。
- Produces: `apiClient.get/post/put(path, opts)`(注入 Bearer token、解析 JSON、错误映射为 `ApiError`),`tokenStore`(get/set/clear), `loginWithWechat(code)`。

- [ ] **Step 1: 写失败测试**

`tests/api.test.ts`:
- 有 token 时请求头带 `Authorization: Bearer <token>`。
- 响应 401 时调用 `onUnauthorized` 回调(供清 token/重登)。
- 错误响应 `{error:{code,message}}` 抛 `ApiError` 带 code/message。
- 成功响应解析为 JSON。
`tests/auth.test.ts`:
- `saveToken/loadToken/clearToken` 基于注入的 storage(测试用内存 storage)。
- 未登录状态 `isLoggedIn()` 为 false。

- [ ] **Step 2: 确认测试失败**

Run: `npm test -- api auth`
Expected: FAIL

- [ ] **Step 3: 实现 apiClient 与 token 存储**

`api.ts`: `createApiClient({ getToken, onUnauthorized, request })` 返回 `{get,post,put}`;把底层请求函数注入(便于测试),生产用 `wx.request` 适配器。`ApiError(code,message,status)`。401 触发 `onUnauthorized`。`auth.ts`: `createTokenStore(storage)` 提供 `get/set/clear`,key 固定 `reading_club_token`;提供纯函数 `shouldRelogin(status)`（401→true）。

- [ ] **Step 4: 确认测试通过**

Run: `npm test -- api auth`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add miniprogram/core tests/api.test.ts tests/auth.test.ts
git commit -m "feat: miniprogram api client and auth store"
```

---

### Task 3: 活动列表与详情(页面骨架 + 数据服务)

**Files:**
- Create: `miniprogram/core/events.ts`, `miniprogram/pages/events/index.{ts,json,wxml,wxss}`, `miniprogram/pages/event-detail/index.{ts,json,wxml,wxss}`, `miniprogram/app.json`, `tests/events-service.test.ts`

**Interfaces:**
- Consumes: `apiClient`(Task 2)。
- Produces: `listEvents()`, `getEvent(id)` 服务函数;活动详情页拿到活动字段(含打卡规则)。

- [ ] **Step 1: 写失败测试**

`tests/events-service.test.ts`: `listEvents()` 调 `GET /api/events` 并返回数组;`getEvent(id)` 调 `GET /api/events/:id`;API 抛错时向上抛出。

- [ ] **Step 2: 确认失败**

Run: `npm test -- events-service`
Expected: FAIL

- [ ] **Step 3: 实现服务与页面骨架**

`events.ts` 封装两个服务函数。页面骨架:活动列表展示标题/地点/日期,点击进入详情;详情展示活动信息、打卡规则、报名按钮与"看打卡/看回顾"入口。页面为原生小程序结构,逻辑调用 core 服务。

- [ ] **Step 4: 确认测试通过**

Run: `npm test -- events-service`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add miniprogram tests/events-service.test.ts
git commit -m "feat: miniprogram event list and detail"
```

---

### Task 4: 微信登录与报名

**Files:**
- Create: `miniprogram/core/session.ts`, `miniprogram/pages/register/index.{ts,json,wxml,wxss}`, `tests/session.test.ts`

**Interfaces:**
- Consumes: `apiClient`, auth store(Task 2), `events` 服务(Task 3)。
- Produces: `loginWithWechat(code)`, `ensureLoggedIn()`(无 token 则引导登录);报名表单提交调用 `POST /api/events/:id/register`。

- [ ] **Step 1: 写失败测试**

`tests/session.test.ts`: `loginWithWechat(code)` 调 `POST /api/auth/wechat` 并存 token/user;`ensureLoggedIn()` 无 token 返回 false、有 token 返回 true;报名前未登录被拦截。

- [ ] **Step 2: 确认失败**

Run: `npm test -- session`
Expected: FAIL

- [ ] **Step 3: 实现 session 与报名页**

`session.ts`: 用 `wx.login` 拿 code(抽象为注入函数便于测试),调 `POST /api/auth/wechat`,存 token/user。`register` 页表单(name/phone),提交时先 `ensureLoggedIn()`,未登录则触发登录;登录后调报名接口,201 显示报名码,409 提示已报名。

- [ ] **Step 4: 确认测试通过**

Run: `npm test -- session`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add miniprogram tests/session.test.ts
git commit -m "feat: miniprogram wechat login and registration"
```

---

### Task 5: 14 天打卡与动态流

**Files:**
- Create: `miniprogram/core/checkin.ts`, `miniprogram/pages/checkin/index.{ts,json,wxml,wxss}`, `tests/checkin.test.ts`

**Interfaces:**
- Consumes: `apiClient`, 活动规则字段(Task 3)。
- Produces: `canSubmit(event, now)`(窗口内可提交)、`validateCheckin(event, day, content, images)`(返回错误或 null)、`submitCheckin`, `listMyCheckins`, `listEventCheckins`。

- [ ] **Step 1: 写失败测试(含 Review Focus:图片超限/只读窗口)**

`tests/checkin.test.ts`:
- `canSubmit`: now 在 [checkinStart, checkinEnd] 内为 true,之前/之后为 false。
- `validateCheckin`: images 超过 maxImages 返回错误;requireText 且 content 空返回错误;合法返回 null。
- 补卡:day 在 1..checkinDays 均允许(不校验连续)。

- [ ] **Step 2: 确认失败**

Run: `npm test -- checkin`
Expected: FAIL

- [ ] **Step 3: 实现打卡逻辑与页面**

`checkin.ts` 纯函数 + 服务函数。页面:展示 14 天格子(已打卡/可补卡/只读状态),表单(文字 textarea + 选图 wx.chooseMedia),提交前 `validateCheckin`,失败给提示;下方展示本期动态流(只读)。窗口只读时隐藏提交入口。

- [ ] **Step 4: 确认测试通过**

Run: `npm test -- checkin`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add miniprogram tests/checkin.test.ts
git commit -m "feat: miniprogram 14-day checkin and feed"
```

---

### Task 6: 扫码签到与活动回顾

**Files:**
- Create: `miniprogram/core/tickets.ts`, `miniprogram/core/reviews.ts`, `miniprogram/pages/scan-in/index.{ts,json,wxml,wxss}`, `miniprogram/pages/reviews/index.{ts,json,wxml,wxss}`, `tests/tickets.test.ts`, `tests/reviews.test.ts`

**Interfaces:**
- Consumes: `apiClient`。
- Produces: `scanIn(sceneToken)`, `getSceneCode` 不需要(主理人端生成), `getReview(eventId)`。

- [ ] **Step 1: 写失败测试**

`tests/tickets.test.ts`: `scanIn(token)` 调 `POST /api/events/:id/scan-in`,400(过期)/403(未报名)映射为可读错误。`tests/reviews.test.ts`: `getReview(eventId)` 调 `GET /api/events/:id/review` 并解析 photos/pptFiles 数组。

- [ ] **Step 2: 确认失败**

Run: `npm test -- tickets reviews`
Expected: FAIL

- [ ] **Step 3: 实现服务与页面**

`tickets.ts`/`reviews.ts` 服务函数。`scan-in` 页用 `wx.scanCode` 扫现场码→调 scanIn→成功提示。`reviews` 页展示照片(PPT 以链接/文件名列出)。

- [ ] **Step 4: 确认测试通过**

Run: `npm test -- tickets reviews`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add miniprogram tests/tickets.test.ts tests/reviews.test.ts
git commit -m "feat: miniprogram scan-in and reviews"
```

---

### Task 7: 全量回归与接入说明

**Files:**
- Create: `miniprogram/README.md`

**Interfaces:**
- Consumes: 全部上述 core 服务。

- [ ] **Step 1: 写接入说明**

记录:如何用微信开发者工具打开 `miniprogram/`、配置 `core/config.ts` 的 baseUrl 指向后端、appid 替换、真机预览;core 层 Jest 测试如何跑。

- [ ] **Step 2: 全量测试通过**

Run: `npm test`
Expected: 所有测试 PASS。

- [ ] **Step 3: 提交**

```bash
git add miniprogram/README.md
git commit -m "docs: miniprogram integration guide"
```
