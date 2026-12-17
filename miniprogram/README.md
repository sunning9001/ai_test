# 读书会小程序(书友端)

无锡多巴胺读书会书友端微信小程序:浏览活动、报名、14 天打卡、扫码签到、活动回顾。原生小程序结构,业务逻辑集中在 `core/`(纯 TS,可单测),页面为薄胶水层。

## 接入后端

1. 用微信开发者工具「导入项目」打开本目录(`miniprogram/`)。
2. `project.config.json` 的 `appid` 换成你自己的小程序 AppID(测试号也可)。
3. `core/config.ts` 的 `baseUrl` 改成后端地址;本地联机需后端同局域网且关闭 urlCheck(已在 project.config.json 设置)。
4. 后端需已启动并完成迁移/seed(见根目录 README)。

## 身份与登录

书友首次进入需微信授权:`core/session.ts` 调 `wx.login` 拿 code → `POST /api/auth/wechat` → token 存本地 storage,后续请求自动带 Bearer token;401 时自动清除 token。

## 页面

- `pages/events`:活动列表。
- `pages/event-detail`:活动详情与功能入口。
- `pages/register`:报名(姓名/手机号),未登录先登录,重复报名给提示。
- `pages/checkin`:14 天打卡(文字必填/图片可选/补卡/只读窗口)+ 本期动态流。
- `pages/scan-in`:扫现场码自助签到。
- `pages/reviews`:活动回顾(照片/流程/PPT 链接)。

## 测试

`core/` 层逻辑在根目录用 Jest 测试:

```bash
npm test -- mp-   # 小程序相关测试(mp-api/mp-auth/mp-services/mp-smoke)
```
