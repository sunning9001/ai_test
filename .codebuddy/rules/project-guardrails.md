---
description: 项目核心开发约束：分层架构、API 契约、资源路径解析、依赖限制与仓库卫生
alwaysApply: true
enabled: true
---

# 项目核心开发约束

完整约定与命令见根目录 `AGENTS.md`（唯一权威指南）；本规则只列最易违反、需要每次对话遵守的硬约束。如有不一致，以 `AGENTS.md` 为准。

- 业务规则、数据解析、校验、格式化优先放入 `core/` 纯函数或服务；页面与 React 组件保持薄胶水层。
- `admin/core/` 与 `miniprogram/core/` 相互独立；同一规则（活动状态、日期格式、资源 URL 解析）需两端分别实现并各自保留测试。
- 不要擅自修改 API 契约、字段或错误码；错误响应统一为 `{ "error": { "code", "message" } }`。确需变更时先补测试、同步两端调用并更新文档。
- 相对资源路径（如 `/uploads/...`）必须经 `resolveAssetUrl`（小程序）或 `resolveAdminAssetUrl`（后台）解析后再使用，不要直接拼接。
- 不新增 UI 组件库、图标库、二维码生成/解码库；小程序保持原生实现与现有 TypeScript 编译方式，不引入构建步骤。
- 不执行破坏性 git 操作（`--amend`、跳过 hooks、`push --force`、`reset --hard` 等）；只暂存/提交本任务相关文件，不改动无关本地改动。
- 不提交 `.env`、`uploads/`、`*.db`、`dist/`、`*.log`；`miniprogram/project.private.config.json` 是微信开发者工具生成的本机配置，默认不提交；提交前检查 `miniprogram/project.config.json` 的 `git diff`，只保留有意改动。
