# Better Harness Task-Loop Report

## At a Glance

- Loop Effectiveness: 53/100 (changes only after comparable later task outcomes)
- Asset Health / Repair Progress: 50/100 (1 verified, 0 partial, 1 pending)
- Demonstrated autonomy radius: R0 (unobserved; Low confidence)
- Strongest loop: Not enough evidence difference to name one.
- Largest observed leak: Use the priority moves; no single loop is uniquely weakest.
- Top expected gain: 干净检出与其他工具都能获得项目命令、验证约定与交接状态。

## What You Can Rely On Today

- 项目已有明确的规格、UI 设计与实施计划，并在 AGENTS.md 中记录了验证与提交纪律。
- 存在 Jest 测试、类型检查与构建命令，且 Quick 会话中观察到 npm test 执行。

## What You Gain Next

- 任务理解: 干净检出与其他工具都能获得项目命令、验证约定与交接状态。 Smallest move: 把 AGENTS.md、CODEBUDDY.md、docs/HANDOFF.md 纳入版本控制，并收敛重复的指南。
- 任务理解: 提交只包含有意的项目配置，本机配置不会混入仓库。 Smallest move: 在 .gitignore 中忽略项目私有配置，并撤销 project.config.json 中无关的本机改动。



### Why these moves matter

### 关键 agent 指南与交接文档未被 git 跟踪，干净检出看不到这些约束
- Priority: Medium · Evidence: static evidence only
- Reason: 事实：git 状态与项目证据包显示 AGENTS.md、CODEBUDDY.md、docs/HANDOFF.md 为未跟踪文件，证据包因此把 agentInstructions 标为 missing（没有已跟踪的 AGENTS.md 或 CLAUDE.md）。推断：新克隆、其他工作树或只读已跟踪文件的工具只能看到 README 与 specs，拿不到常用命令、验证定义、活动三态/扫码/打卡约束与交接结论；同时 AGENTS.md 与 CODEBUDDY.md 维护同一套约定，后续更新容易只改一份而产生漂移。Owner：项目仓库维护者。不确定项：本次未执行任何提交，也未观测远端或其他机器是否存在副本。
- Expected Output:
  1. AGENTS.md、CODEBUDDY.md、docs/HANDOFF.md 成为已跟踪文件，干净检出可发现项目命令、验证约定与交接状态。
  2. AGENTS.md 与 CODEBUDDY.md 收敛为单一权威来源，另一份仅作引用。

### 微信开发者工具的本机私有配置未被 .gitignore 忽略，可能随提交进入仓库
- Priority: Low · Evidence: static evidence only
- Reason: 事实：工作区存在未被忽略的 miniprogram/project.private.config.json，同时已跟踪的 miniprogram/project.config.json 被微信开发者工具自动改写（git diff 有改动），而 AGENTS.md 明确要求 project.private.config.json 默认不提交并在提交前检查 project.config.json 的 diff。推断：按现状执行 git add -A 会把本机配置（例如本机 appid、urlCheck 等设置）带入提交，提交卫生只能依赖人工检查。Owner：项目仓库维护者。不确定项：当前尚未发生实际误提交，本次只读审查未改动文件。
- Expected Output:
  1. miniprogram/project.private.config.json 被 .gitignore 命中，不会出现在待提交变更中。
  2. miniprogram/project.config.json 不残留微信开发者工具自动写入的无关本机改动。

## Five Lifecycle Dimensions

| Dimension | What the evidence proves | Evidence boundary | Summary | Boundary / blocker |
| --- | --- | --- | --- | --- |
| 任务理解 | It exists | static evidence only | 规格、UI 约束与架构边界记录详细，但作为权威上下文的 AGENTS.md、CODEBUDDY.md 与 docs/HANDOFF.md 未被 git 跟踪，且两份指南重复维护；本机配置也缺少忽略规则。 | AGENTS.md、CODEBUDDY.md、docs/HANDOFF.md 未被 git 跟踪，且本机配置缺少忽略规则。 |
| 可控执行 | It exists | static evidence only | 根与 admin 的 package.json 脚本、Prisma 迁移与 seed 命令、独立测试库约定和 /health 探活均有记录，操作入口可发现；本次只读审查未实际启动服务或执行命令。 | 本次只读审查未实际启动服务或执行命令，运行期行为未观测。 |
| 改动验证 | It is connected | connected, not seen in a task yet | 存在 Jest 测试、类型检查与构建命令，且 Quick 会话中观察到 npm test 执行；但最终改动后的检查相关性在窗口内 unresolved，页面级行为与运行期失败的诊断通道本次未观测到已执行的验证结果。 | Quick 窗口内最终改动后的检查相关性 unresolved，未有 reviewed-relevant check。 |
| 可靠交付 | Not observed yet | not observed in this boundary | 本地 git 提供回退路径，但真实交付验收边界（例如远端评审或 CI 决定）在本次审查中不可访问，交付验收保持未观测。 | 真实交付验收边界不可访问，交付验收保持未观测。 |
| 经验沉淀 | Not observed yet | not observed in this boundary | Quick 会话窗口的重复流程发现不完整（候选全属同一上下文组、缺少请求根），无法确认两个独立可比的 Task Episode；项目资产清单仅有 1 条 Rules（AGENTS.md），没有已确认的重复流程或知识需求可提升为资产覆盖发现。 | Quick 窗口重复流程发现不完整（候选同属同一上下文组、缺少请求根），未确认两个独立可比的 Task Episode。 |

## The 15 Small Checks

| Dimension | Small check | What the evidence proves | Evidence boundary |
| --- | --- | --- | --- |


## Evidence and Boundaries

- Episode coverage: 19 episodes, 17 edited, 0 closed, 0 repaired-and-passed
- Model: agent-work-loop-v4
- Session selection: all-eligible; 4 sessions analyzed of 4 eligible sessions; High confidence
- Delivery grades observed: not observed
- Source gaps: not observed
- Learning comparison: Needs a comparison; 0 declared intervention(s)
