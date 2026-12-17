# 读书会后端(Reading Club Backend)

无锡多巴胺读书会工具的自建后端,为微信小程序(书友端)和网页管理后台(主理人端)提供 API。Node.js + TypeScript + Express + Prisma + SQLite。

## 环境准备

1. Node.js 20+(本机 v26 亦可)。
2. 复制 `.env.example` 为 `.env`,按需修改各项(生产环境务必改 `JWT_SECRET`)。
   - `DATABASE_URL`:数据库连接串,默认 `file:./dev.db`。
   - `WECHAT_APPID` / `WECHAT_SECRET`:微信小程序凭证,用于书友 `code` 换 `openid`。
   - `UPLOAD_DIR` / `UPLOAD_MAX_BYTES`:上传目录与单文件大小上限。

## 安装与运行

```bash
npm install
npx prisma migrate deploy      # 应用数据库迁移(首次/部署时)
npm run seed                   # 创建首个管理员(账号密码见 .env 的 SEED_* )
npm run build                  # 编译 TypeScript 到 dist/
npm start                      # 启动服务,默认 3000 端口
```

`npm run seed` 用 `.env` 里的 `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` 创建管理员,密码经 bcrypt 加密;可重复运行(已存在则更新密码)。生产环境务必先把 `JWT_SECRET` 改成强随机值。

开发热重载:`npm run dev`。

健康检查:`GET /health` → `{"status":"ok"}`。

## 测试

测试使用独立数据库 `file:./test.db`,首次需先建表:

```bash
DATABASE_URL="file:./test.db" npx prisma db push --skip-generate
npm test
```

> 国内环境若 Prisma 引擎下载卡住,设置 `PRISMA_ENGINES_MIRROR=https://registry.npmmirror.com/-/binary/prisma`。

## API 一览

鉴权:受保护接口在请求头带 `Authorization: Bearer <token>`。`admin` 角色仅主理人,`member` 为书友。

### 身份

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | `/api/auth/admin/login` | 公开 | `{username,password}` → `{token}` |
| POST | `/api/auth/wechat` | 公开 | `{code,name?,phone?}` → `{token,user}`,微信登录/注册 |

### 活动

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | `/api/events` | admin | 新建活动(含打卡规则字段) |
| PUT | `/api/events/:id` | admin | 编辑活动(标题/地点/日期/打卡规则) |
| GET | `/api/events` | 公开 | 活动列表 |
| GET | `/api/events/:id` | 公开 | 活动详情 |
| POST | `/api/events/:id/register` | member | 报名 → `{registration, qrToken}` |
| GET | `/api/events/:id/registrations` | admin | 报名名单 |
| GET | `/api/events/:id/checkins` | member | 本期打卡动态流(仅本期书友) |

活动字段:`title, description, location, coverUrl?, checkinStart, checkinEnd, checkinDays(默认14), requireText(默认true), requireImage(默认false), maxImages(默认9), eventDate`。`checkinEnd - checkinStart` 的日历天数须等于 `checkinDays`。

### 报名与打卡

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/api/me/registrations` | member | 我的报名 |
| POST | `/api/registrations/:id/checkins` | member | 提交打卡 `{day,content,images[]}` |
| GET | `/api/registrations/:id/checkins` | member | 我的打卡(仅本人) |

打卡:每天一篇、允许补卡、不强制连续;窗口结束后只读;图片数 ≤ `maxImages`。

### 验票

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | `/api/tickets/verify` | admin | `{token}` 核销报名码,重复返回 `{status:"already"}` |
| POST | `/api/events/:id/scene-code` | admin | `{minutes?}` → `{sceneToken,expiresAt}` 现场码 |
| POST | `/api/events/:id/scan-in` | member | `{sceneToken}` 书友自助签到 |

### 活动回顾与文件

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/api/admin/events/:id/checkins` | admin | 查看某活动全部打卡 |
| POST | `/api/upload` | admin | `multipart` 字段 `files`,→ `{urls}` |
| POST | `/api/upload/member` | member | 书友上传打卡图片,→ `{urls}` |
| PUT | `/api/events/:id/review` | admin | `{photos[],pptFiles[],processText}` |
| GET | `/api/events/:id/review` | 公开 | 回顾数据 |
| GET | `/uploads/:file` | 公开 | 静态文件 |

错误响应统一为 `{error:{code,message}}`。
