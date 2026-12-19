---
description: 修改管理后台或小程序界面/交互时参考：活动三态、可访问性与窄屏、打卡与验票页边界、错误文案
alwaysApply: false
enabled: true
---

# UI 与页面流程规范

UI 规格以 `docs/superpowers/specs/2026-12-18-ui-design.md` 为准，实现计划在 `docs/superpowers/plans/2026-12-18-ui-*.md`；完整约束见 `AGENTS.md`「UI/UX 约束」。

- 视觉方向：珊瑚橙主色 + 纸卡质感；设计 tokens 位于 `miniprogram/app.wxss` 与 `admin/src/styles.css`。
- 活动状态文案固定三态：`即将开始 / 共读中 / 已结束`，由 `getEventStatus` 计算（边界时刻均为共读中）。
- 保持 WCAG AA 对比度、可见焦点和足够触控区；390px 等窄屏不得出现页面级横向溢出。
- 图片加载失败时显示占位块与「图片加载失败」文案，不显示破图图标。
- 详情弹窗/页面状态需覆盖加载、空数据、错误、重试；错误文案优先经 `messageForError` / `adminMessageForError` 映射为中文可读提示，不直接展示未映射英文错误码。
- 小程序打卡页：未登录不得请求任何受保护接口（不请求动态流）；已登录未报名本期只请求 `GET /api/me/registrations`，不得请求 `GET /api/events/:id/checkins`；报名返回后在 `onShow` 刷新；打卡窗口外格子不可选且隐藏表单；选图数不超过 `maxImages - 当前数量`。
- 后台验票页：A 区验票不依赖活动 ID；B 区现场码在活动 ID 为空时禁用并提示；`BarcodeDetector`/`getUserMedia` 缺失、权限拒绝或非安全上下文需给出可读降级，手动粘贴路径始终可用；不展示原始 token；扫码与验票互斥，取消扫码或卸载后不得提交旧结果；切换活动 ID 或生成失败时清除旧现场码，仅展示当前活动的现场码；现场码按 `isSceneExpired` 判断，到期时刻即过期。
- 回顾页：自动加载期间显示加载态；加载失败时禁用保存，避免空表单覆盖已有回顾。
