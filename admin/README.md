# 读书会网页管理后台

主理人用的网页后台:登录、活动发布/编辑、报名名单、打卡查看、回顾上传,以及手机验票页。React + TypeScript + Vite,业务逻辑在 `core/`(纯 TS,用根 Jest 测试),页面在 `src/`(tsc 类型检查)。

## 运行

```bash
cd admin
npm install
npm run dev        # 开发服务器 http://localhost:5173
npm run build      # 生产构建到 admin/dist/
npm run typecheck  # 页面类型检查
```

`core/config.ts` 的 `apiBaseUrl` 默认为 `http://localhost:3000`,改成后端地址(也可构建时注入)。

## 使用

1. 用 `npm run seed` 创建的管理员账号登录(见根目录 README)。
2. **活动**:新建/编辑活动,设置标题、地点、共读起止日期、天数、文字/图片必填、图片上限。
3. **报名名单 / 打卡 / 回顾**:按活动 ID 查看;回顾页可上传照片、PPT 和流程文字。
4. **验票**:手机浏览器打开验票页——输入书友出示的报名码 token 核销;或点"生成现场码"出示二维码供书友扫码签到。

登录 token 存 localStorage,401 自动清除并跳登录页。错误按后端 code 映射为可读提示。

## 测试

在仓库根目录:`npm test`(core 层测试与后端/小程序测试一起跑)。
