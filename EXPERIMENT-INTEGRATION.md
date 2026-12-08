# 实验平台数据边界

当前页面实现接入后的交互流程，但没有连接真实设备服务或模型服务。`assets/experiment-runtime.js` 是隔离的本地预览适配器，不是生产 API 客户端。

## 数据与操作

- 湿试验确认调用 `ExperimentRuntime.submit`，固定配置、校验容量与库存并受理排队；预览在设备空闲后扣减一次物料并开始执行。不提供暂停、继续、停止、取消排队、时间倍率、手工完工或手填测量值。
- 连接、可用状态、玻片数量、试剂可用总体积从 runtime 读取。`receiveStatus` 仅用于本地适配器输入与测试，不是用户登记入口。当前预览提供 96 个吸头、36 个试剂位的示例可用量；它们不是已接入的实测库存，真实可用数量和消耗由设备状态接口提供。
- 配方、任务、运行、物料快照及预览物料状态保存在同一份本地状态。排队预占从可用数量中扣除；不提供取消排队入口；已执行任务不会自动退回耗材。
- `preview-device` / `device-preview` 明确标识生成的设备预览记录；模拟、旧演示、旧人工数据保留各自来源。JSON、CSV、原始光谱下载和 Data Center 不能将这些记录标为仪器实测。
- 外部上传仅保存为任务/样品附件，不创建测量结果或覆盖设备数据。旧人工工序与表征只读；分析备注单独追加并保留时间与关联证据。

## 真实服务接入

设备服务应替换 preview runtime：上传与开始均等待服务确认；不实现运行中的人工中断命令；接收服务权威任务 ID、状态、时间、事件、库存及原始数据引用。使用幂等提交与事件去重，处理断线重连、乱序事件及刷新恢复；不得沿用本地计时器产生真实进度或测量结果。设备协议的字段、单位、范围和必填项需与服务合同逐项映射验证，此预览不声明完成硬件协议集成。

Agent 可注入 `window.ExperimentAgentTransport.request(request)`。四种业务意图为 `generate / adjust / launch / analyze`；详见 `EXPERIMENT-AGENT-FLOWS.md`。

- 请求包含 `schema: pvk.experiment.agent-request.v1`、`text`、可选 `intent`、`threadId`、`messages`，以及 `plan / draft / proposal`。工艺基准取正在编辑且有变化的草稿、当前选定/最新建议或明确关联任务的执行快照；界面切换不会静默覆盖当前对话。
- `records` 按用户所选 `runId + sampleId` 获取，包含 `taskId / taskTitle / sampleName / parameters / source / resultType / status / resultReady / measurement / spectrum`，同时传入首个 `sampleId` 和上下文 `runId`。缺失/未就绪数据必须保持缺失，不可据此生成测量事实。
- 响应必含 `text`，可含 `intent`、`proposal`、`changes`、`sections`、`analysisContext`、`launchDraft / launchMode`、`taskId`。`sections` 为 `{title,text}`；`changes` 为 `{sample,key,label,unit,before,after}`。`analysisContext` 保留分析使用的记录标识，用于明确下一轮基准。
- `proposal` 和 `launchDraft` 使用现有逐样品草稿结构，均须通过 `PVKExperimentCore.validateDevice`。生成/调整建议可采纳进草稿；发起建议只打开确认页，不直接创建任务、消耗库存或执行。
- 确认后设备请求由同源参数生成，只有 `processes` 中的 15 个字段；对话、版本、父任务等元数据不进入设备请求。
- 未注入真实服务时，`experiment-agent-flow.js` 提供明确标识的有限规则测试响应；真实服务错误不会静默降级为假成功建议。现有演示分析不是已经完成联调的科学推理模型。

摄像头保留未连接状态，真实接入应提供授权的流地址、连接状态与生命周期清理，不恢复本地视频回放入口。

## 验证

`check-experiment-automation.cjs` 覆盖创建、排队、连接/库存阻断、无执行中断入口、结果下载、Agent 采纳、刷新保留与六种标准宽度。`check-device-capacity.cjs` 覆盖 16/17 边界和库存预占；`check-manual-records.cjs` 验证历史数据只读与分析保留。`check-experiment-agent-intents.cjs` 覆盖四意图、连续调整、单样品修改、确认边界、湿试验预览提交、所选记录分析和真实服务错误。旧 recipe 用例仍引用已删除的 pause API，不能作为当前运行控制能力的依据。

## 当前四环节接口口径（2026-12-04）

以 `DEVICE-CONTRACT.md` 为准。主流程为基底装载 / 旋涂 / 薄膜后处理 / 薄膜表征，核心设备分别为机械臂 / 旋涂仪 / 反应台 / PL 光谱仪。A/B/C 是独立试剂、依次旋涂。旋涂 A/B/C 程序语义与振荡参数归属仍待确认；不把后者当作反应台温度。设备返回事件应分别覆盖表征结果可用与归位完成。运行迁移保持原始 15 字段上传请求；四环节元数据只存在于平台导出层。
