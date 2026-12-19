---
description: 修改共享行为或修复 bug 时的测试、类型检查、构建与 UI 验证要求
alwaysApply: true
enabled: true
---

# 验证与交付约束

完整验证定义见 `AGENTS.md`「变更验证」；以下为完成后必须满足的最低要求。

- 修改共享行为或修复 bug：先写能复现问题的失败测试并确认失败，再实现并跑通；不删除或弱化测试来通过。
- 完成后运行全量测试 `npx jest --runInBand`（当前基线：22 个测试套件 / 114 个测试通过，正常变更不应回退）。
- 小程序改动补充运行 `npm run typecheck:mp`；后台改动补充运行 `cd admin && npx tsc --noEmit && npm run build`。
- UI 变更需在浏览器或微信开发者工具中验证实际渲染、关键状态与 390px 等窄屏无横向溢出，不能只凭单测声称视觉完成。
- 真机能力（摄像头权限/扫码、`wx.chooseMedia`、`wx.scanCode`、PPT 下载/打开）未实测时，必须在结果与交接说明中明确列为未验证，不得声称已验证。
- 测试使用独立数据库 `file:./test.db`，不要用开发库执行破坏性测试。
- 完成后如实报告：改动内容、实际验证结果、未验证或未解决项；需长期保留的决策写入 `docs/HANDOFF.md` 或 `AGENTS.md`。
