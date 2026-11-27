(function () {
  'use strict';
  const demo = window.PVKCompleteCase;
  const delivery = window.PVKDeviceDemo;
  const clone = (value) => JSON.parse(JSON.stringify(value));
  // Retain the prior script for migration and its explicit domain objects.
  const previousSteps = clone(demo.steps);
  const previousWorkbench = demo.workbench;
  // Recorded execution nodes; the backend has no structured planning stream.
  const plan = [
    { title: 'RAG · 检索证据', workbenchTab: 'retrieval', chips: [
      { label: '查看检索文献', open: { tab: 'retrieval' } },
      { label: '查看命中内容与来源', open: { tab: 'retrieval', evidence: true } }
    ], delegations: [] },
    { title: 'DataAgent · 整理输入资料', workbenchTab: false, chips: [
      { label: '查看输入组分数据', open: { file: 'perovskite_devices.xlsx' } },
      { label: '查看整理后数据 · 15 条记录', open: { data: true } }
    ] },
    { title: '界面 Agent · 分析界面候选', workbenchTab: false, chips: ['基于文献片段分析 NiOx / SAM 与插层', '返回界面候选与适用条件'] },
    { title: '界面 Agent · 解释分析结果', workbenchTab: false, chips: ['核对组合依据与数据缺口', '返回候选建议与风险说明'] },
    { title: '主 Agent · 汇总器件结构', workbenchTab: 'interface', chips: [
      { label: '查看器件结构与材料层', open: { tab: 'interface' } },
      '保留厚度、循环数等未确定参数'
    ], delegations: [] }
  ];
  const confirmation = [
    { title: '确认实验范围与冻结基线', chips: ['接收 Cs4 / Cs8 / Cs12 与循环数对照的确认', '固定其余材料与协议，记录未定参数'] },
    { title: '主 Agent · 复核完整组分研究', workbenchTab: 'composition', chips: [{ label: '查看组分数据、拟合指标与原图', open: { tab: 'composition' } }, '汇总组分 Agent 两轮回复与局限'] },
    { title: '主 Agent · 交付研究报告', workbenchTab: false, chips: ['汇总器件、证据、组分研究及文字建议', '完整研究结束后交付一份 PDF 报告'], delegations: [] }
  ];
  const feedbackPlan = [
    { title: '数据智能体整理实验反馈', chips: ['关联四份反馈附件与原验证矩阵', '核对定性观察、原始曲线与数值缺口'] },
    { title: '组分智能体复核候选', chips: ['比较 Cs4 / Cs8 / Cs12 的现有反馈', '区分方向支持与定量性能验证'] },
    { title: '界面智能体复核优化重点', chips: ['复核 MeO-DPPACz 与 Al₂O₃ 的证据范围', '设计上下侧插层与循环数的分阶段对照'] },
    { title: '主 Agent · 汇总反馈复核', workbenchTab: 'interface', chips: ['保留未被实验确定的厚度和循环数', '返回复核结论与待补数据；不新增报告文件'], delegations: [] }
  ];
  demo.steps = [
    { title: '先生成完整候选器件结构', autonomous: true, processKind: 'execution', workflow: plan, files: delivery.initialFiles, tab: 'interface',
      user: '我想设计一款能在 100 °C 连续光照下稳定运行的反式钙钛矿太阳能电池，采用 p-i-n 结构，优先使用 FTO / NiOx 和 FAPbI₃ 基吸光层。请结合附件中的论文、组分数据和稳定性协议，先完成资料核对、文献检索和界面分析，生成完整候选器件结构；之后由我选中材料层并点击“分析组分”，再调用组分智能体。重点比较 Cs 掺杂比例与 SAM，允许引入 MeO-DPPACz 或 Al₂O₃ 插层；以高温 MPPT 为主，湿热测试为补充。请说明推荐依据、风险和仍需实验确定的参数。',
      answer: '**完整候选器件结构已生成，请先选中需要分析的材料层。** 我已完成资料核对、文献检索和界面候选复核，将结果放入“器件结构”Tab。\n\n**候选结构**\nFTO / NiOx / MeO-DPPACz / FA₀.₉₂Cs₀.₀₈PbI₃ / C₆₀ / SnO₂ / Au\n当前演示为七层基线，各层厚度待实验确定；Al₂O₃ 仅作为后续独立对照，不加入当前层序。Cs8 是案例中的优先验证点，尚不是模型确定的最优比例。建议保留 Cs4 / Cs8 / Cs12，以及 SAM、插层位置和循环数的分阶段对照。[D1–D3]\n\n**下一步：从材料层发起组分分析**\n在“器件结构”Tab 中选中 FA₀.₉₂Cs₀.₀₈PbI₃ 吸光层，点击右侧卡片底部的“分析组分”。我会把该层的材料、功能、组成、比例和完整层序交给组分智能体；调用过程在下方“智能体交互”中展示。完成后自动生成“组分分析”Tab，并带入所选材料层的信息。\n本 Demo 会关联已有文献数据的 GPR 存档及两张原图，明确区分历史参考输出与针对当前材料层重新建模。此时尚未调用组分智能体，也没有提前生成组分分析结果。\n\n**界面与验证边界**\nNiOx / MeO-DPPACz 是当前七层基线中的待验证组合；Al₂O₃ 留作后续对照。先比较 SAM，再比较无插层、仅下侧、仅上侧、双侧，最后优化循环数。100 °C、N₂、连续白光 MPPT 与 85 °C / 85% RH 湿热分别评价，不混合排名。[D1]\n\n完成材料层组分分析后，再确认实验范围，我会整理验证矩阵与报告。本次为离线流程演示，候选器件仍需实验验证。'
    },
    { title: '确认验证范围并交付完整报告', autonomous: true, workflow: confirmation, tab: 'interface',
      user: '按这个方案推进。保留 Cs4 / Cs8 / Cs12 组分对照，比较原 SAM 与 MeO-DPPACz，并分开验证 Al₂O₃ 插层位置和循环数；其余条件保持一致。请整理实验矩阵，将器件设计纳入完整报告。',
      answer: '**已按你确认的范围整理候选器件设计，并生成《100°C 稳定性器件设计报告》v1。** 我已将研究建议整理成分阶段验证矩阵，供后续实验记录与方案对照使用。\n\n'
        + '**实验矩阵与推进顺序**\n1. 组分：比较 Cs4 / Cs8 / Cs12，固定 SAM、插层和其余成膜条件；记录初始输出、PL、缺陷与完整高温 MPPT 曲线。\n2. SAM：固定选定组分，对照原 SAM / MeO-DPPACz；记录 NiOx 处理、溶剂、浓度、覆盖与润湿、接触复合和紫外老化。\n3. 插层位置：固定组分与 SAM，比较无插层、仅下侧、仅上侧、双侧 Al₂O₃；先统一沉积参数，再比较效率、复合与稳定性的权衡。\n4. 沉积循环数：在位置对照后开展循环数梯度，分别记录上下侧位置、工艺和实际膜厚。具体循环数与厚度待实验前确定。\n5. 湿热补充：单独建立 85 °C / 85% RH 数据组，不与高温 MPPT 曲线混合排名。[D1、D3]\n\n'
        + '**每组应保留的记录**\n样品编号、批次、完整层序、实际组分、SAM 工艺、插层位置与循环数、封装、温度、气氛、光照、工作点、初始效率与完整老化曲线。重复样品数、归一化基准和终止规则应在实验前统一。建议同时保留失败样品与原始文件，避免只用终点保持率作判断。\n\n'
        + '**结果如何用于决策**\n先核对同批次对照与重复样品，再分别比较初始输出和同一时点的保持率。若效率改善而稳定性下降，优先排查覆盖、接触复合和沉积损伤，保留原基线复测；若曲线未达到 80% 阈值，只报告观察窗口内的结果，不把结束时间直接写成已测得的 T80。现有 GPR 仍用于资料分析，不据此承诺最优配比或器件寿命。[D1、D2]\n\n'
        + '**报告与方案内容**\n报告已汇总研究需求、输入资料、RAG 证据、八个一级任务与二级执行节点、三位子智能体对话、组分原图、七层器件和实验矩阵。界面 tab 可查看完整器件结构；下方可预览或下载 PDF 报告。后续上传实验结果后，我会继续完成资料核对、专业复核和报告更新。'
    },
    { title: '自主复核实验反馈并更新方案', autonomous: true, workflow: feedbackPlan, files: previousSteps[14].files, tab: 'interface',
      user: '这是首轮实验反馈：Cs8 组缺陷密度最低、PL 最强，MeO-DPPACz 在紫外老化后变化较小；Al₂O₃ 不同循环数的结果还没有整理完整。我上传了组分、循环数、高温 MPPT 和湿热四份资料，请综合复核方案，明确下一轮重点，并更新报告。',
      answer: '**建议保留 Cs8 / MeO-DPPACz 作为下一轮基线，把优化重点收敛到 Al₂O₃ 的位置与沉积参数。报告已更新至 v2。** 我已将四份附件交给数据智能体核对，并分别调用组分、界面智能体复核现有结论和下一轮实验安排。\n\n'
        + '**本轮反馈支持到什么程度**\nCs8 的较低缺陷密度与较强 PL 为继续保留该组分提供方向性支持；MeO-DPPACz 的紫外老化反馈支持继续验证该 SAM。当前附件仅包含定性示例反馈，缺少测量值、重复样品、完整曲线及误差统计，因此不能据此宣称稳定性提升幅度、确定最优循环数，或计算预测偏差和器件寿命。组分智能体也复核了这一点：新增观察不改变原 GPR 泛化不足的判断。\n\n'
        + '**方案更新**\n保留七层基线 FTO / NiOx / MeO-DPPACz / FA₀.₉₂Cs₀.₀₈PbI₃ / C₆₀ / SnO₂ / Au 作为器件候选记录；Cs4 与 Cs12 继续保留为组分对照。Al₂O₃ 的上下侧配置、循环数和膜厚继续标为待定。确认进入实验只代表研究选择，不代表候选已通过性能验证。\n\n'
        + '**下一轮优先完成的工作**\n先补齐无插层、仅下侧、仅上侧、双侧的同批次对照，在一致沉积参数下判断插层位置的贡献；再针对值得保留的位置开展循环数梯度。固定 Cs8、SAM、封装和 MPPT 协议，分别记录初始效率、稳态输出、复合表征及完整高温老化曲线。湿热结果继续单独评价，避免用不同应力条件下的终点数据混合排序。\n\n'
        + '**具体决策规则**\n如果增加循环数后初始输出或传输表现下降，即使终点保持率更高，也需检查接触损失和归一化基准，不能只选保持率最高的一组。如果某个配置在重复样品中同时改善输出与同条件稳定性，再进入更细的循环数比较；若批次或误差信息不足，优先复测并保留基线。循环数与厚度的最终值应由这组对照决定。\n\n'
        + '**本次交付**\nv2 报告保留初版方案与实验矩阵，新增四份反馈资料的核对结果、三位子智能体的复核对话、结论边界和下一轮计划。检索、组分和界面产物仍可逐项追溯，v1 / v2 报告均可下载。'
    }
  ];
  delivery.previousInteractionSteps = clone(demo.steps);
  demo.steps[1].user = '按这个方案推进。保留 Cs4 / Cs8 / Cs12 组分对照，比较原 SAM 与 MeO-DPPACz，并分开验证 Al₂O₃ 插层位置和循环数；其余条件保持一致。请汇总已完成的组分研究、器件设计与后续文字建议，由主 Agent 交付研究报告。';
  demo.steps[2].user = demo.steps[2].user.replace('，并更新报告。', '。');
  demo.plan = plan;
  demo.interactionVersion = 6;
  demo.requiresLayerComposition = true;
  const events = [
    { turn: 1, at: 2, id: 'data', request: previousSteps[6].request, reply: previousSteps[6].reply },
    { turn: 1, at: 3, id: 'interface', request: previousSteps[8].request, reply: previousSteps[8].reply },
    { turn: 1, at: 4, id: 'interface', request: previousSteps[10].request, reply: previousSteps[10].reply },
    { turn: 3, at: 1, id: 'data', request: '核对本轮组分、循环数、高温 MPPT 与湿热四份资料，关联实验矩阵，标明哪些是定性反馈，哪些原始值与曲线缺失。', reply: '已关联四份定性演示资料。Cs8 缺陷密度与 PL、MeO-DPPACz 紫外老化为用户描述；循环数、PCE、复合和老化曲线缺少原始测量值，不能计算预测偏差或进行数值排名。' },
    { turn: 3, at: 2, id: 'composition', request: '结合 Cs8 的定性反馈复核原候选与 Cs4 / Cs12 对照，明确这是否足以证明最优比例或改变 GPR 的适用边界。', reply: '反馈支持将 Cs8 保留为优先基线，但不能证明最优比例。保留 Cs4 / Cs12 同条件对照；原 GPR 测试表现不足的判断不变，需要重复样品和原始曲线后再比较定量效果。' },
    { turn: 3, at: 3, id: 'interface', request: '复核 MeO-DPPACz 与 Al₂O₃ 组合，给出下一轮位置和循环数的比较顺序，以及效率、复合与稳定性存在权衡时的处理规则。', reply: '保留 MeO-DPPACz 作为待验证基线。先做无插层、仅下侧、仅上侧与双侧对照，再在选定位置比较循环数；分别记录膜厚、初始输出、复合与完整 MPPT 曲线。出现权衡先核对归一化、接触损失和重复样品，不以单个终点保持率选最优。' }
  ];
  const completed = (cursor, progress) => progress?.turn === cursor ? progress.completed : Infinity;
  demo.steps.forEach((step, index) => {
    step.processKind = 'execution';
    step.workflow?.forEach((node, position) => {
      node.delegations = events.filter((event) => event.turn === index + 1 && event.at === position + 1)
        .map(({ id, request, turn, at }) => ({ id, request, sequence: turn * 1000 + at * 2 }));
      node.delegations.forEach((entry) => node.chips.push({ label: '查看请求与回复', open: { agent: entry.id, sequence: entry.sequence } }));
    });

  });
  demo.steps[0].answer = '**候选器件结构已整理。** 文献检索、数据核对和两轮界面分析已完成。左侧“智能体交互”保留各 Agent 的请求与回复；右侧工作台可查看检索结果和器件结构。\n\n**候选层序**\nFTO / NiOx / MeO-DPPACz / FA₀.₉₂Cs₀.₀₈PbI₃ / C₆₀ / SnO₂ / Au\n厚度和 Al₂O₃ 循环数尚未确定。Cs8 是案例候选，不能视为模型最优配比。\n\n**下一步：完成组分研究**\n在“器件结构”中选择吸光层并点击“分析组分”。我会将材料、组成、比例和层序交给组分 Agent，依次完成结果分析与解释，再统一汇总到“组分分析”。本 Demo 回放已有 15 条文献样本的 GPR 存档，不针对当前器件重新训练。\n\n本阶段没有 PDF 报告。完成吸光层组分研究并确认研究范围后，由主 Agent 汇总交付。';
  demo.steps[1].answer = '**完整组分研究已汇总，研究报告由主 Agent 统一交付。** 已核对所选吸光层、两轮组分回复、模型指标与原图，并结合界面分析整理候选器件与后续建议。\n\n历史 GPR 使用 15 条样本，测试 R² −1.032、MAE 0.381，不能据此确定最优配比。Cs4 / Cs8 / Cs12 仍作为待实验验证的对照；Al₂O₃ 的位置、循环数与厚度待定。100 °C MPPT 与湿热数据分别评价。\n\n左侧保留三位 Agent 的完整往来消息；右侧“组分分析”查看数据、指标和两张原图，“器件结构”查看层序。下方 PDF 是主 Agent 在本轮研究结束后的汇总报告，点击可在工作台预览。';
  demo.steps[2].answer = '**本轮反馈已复核，暂不新增报告文件。** 数据 Agent 核对了四份附件，组分与界面 Agent 分别返回复核意见；消息均保留在左侧交互区。\n\nCs8 的较低缺陷密度与较强 PL、MeO-DPPACz 的紫外老化变化较小，均为本案例的定性反馈。缺少原始数值、重复样品、误差和完整曲线，不能计算性能提升、确定最优循环数或器件寿命。\n\n保留 Cs8 / MeO-DPPACz 作为待验证基线，继续保留 Cs4 / Cs12 对照。下一轮补齐 Al₂O₃ 的位置、循环数和膜厚记录，分别比较初始输出与同条件稳定性。已有组分结果和器件结构仍在右侧工作台；此前的完整研究 PDF 保留，本轮没有新的建模研究报告。';
  demo.calls = (cursor, progress) => ['data', 'composition', 'interface'].map((id) => {
    const done = events.filter((event) => event.id === id && (event.turn < cursor || event.turn === cursor && event.at <= completed(cursor, progress)));
    const active = progress && (!progress.phase || progress.phase === 'running') && events.find((event) => event.id === id && event.turn === cursor && event.at === (progress.executing === undefined ? progress.completed + 1 : progress.executing));
    const sequence = (event) => event.turn * 1000 + event.at * 2;
    return { id, state: active ? 'running' : done.length ? 'done' : cursor ? 'queued' : 'idle', messages: [...done.flatMap((event) => [{ role: 'request', text: event.request, sequence: sequence(event) }, { role: 'assistant', text: event.reply, sequence: sequence(event) + 1 }]), ...(active ? [{ role: 'request', text: active.request, sequence: sequence(active) }] : [])] };
  });
  const remap = (value) => {
    if (Array.isArray(value)) return value.map(remap);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, key === 'step' && Number.isInteger(entry) ? entry >= 15 ? 3 : entry >= 13 ? 2 : 1 : remap(entry)]));
  };
  demo.workbench = (cursor, schemeId, progress) => {
    if (!cursor) return { composition: [], interfaces: [], evidence: [], outputs: [] };
    const count = completed(cursor, progress);
    const stage = cursor === 1 ? [0, 6, 7, 9, 11, 12][Math.min(count, 5)] : cursor === 2 ? count >= confirmation.length ? 14 : 12 : count >= feedbackPlan.length ? 17 : count >= 1 ? 15 : 14;
    const data = remap(previousWorkbench(stage, schemeId));
    data.composition = [];
    data.deliverables = stage >= 7 ? [clone(delivery.dataOutput)] : [];
    return data;
  };
  demo.designReady = (cursor, progress) => cursor > 1 || cursor === 1 && completed(cursor, progress) >= 5;
  demo.reportReady = (cursor, progress, session) => delivery.availableReport(cursor, progress, session) === 2;
  delivery.availableReport = (cursor, progress, session) => {
    const selection = session?.recipeSelection;
    if (selection && (selection.status !== 'confirmed' || selection.confirmedId !== 'demo-double-interlayer')) return 0;
    const researched = session?.layerCompositionRuns?.some((run) => run.status === 'done' && run.researchComplete);
    if (!researched || cursor < 2) return 0;
    return cursor === 2 && completed(cursor, progress) < confirmation.length ? 0 : 2;
  };
  delivery.reportTurns = [2];
  delivery.upgradeSession = (session) => {
    if (session.caseStudy?.id !== 'stability') return;
    session.messages.forEach((message) => {
      if (message.layerCompositionRunId || !Number.isInteger(message.step)) return;
      const before = delivery.previousInteractionSteps[message.step - 1], after = demo.steps[message.step - 1];
      if (!before || !after) return;
      if (message.role === 'assistant' && (message.caseId === 'stability' || message.stage === before.title)) {
        Object.assign(message, { workflow: clone(after.workflow), processKind: 'execution', autonomous: true, plan: false });
        if (message.text === before.answer) message.text = after.answer;
      }
      if (message.role === 'user' && message.text === before.user) message.text = after.user;
      if (message.files) message.files = message.files.map((file) => file === 'stability_results.docx' ? '稳定性测试要求.docx' : file);
    });
    (session.files || []).forEach((file) => { if (file.simulated && file.name === 'stability_results.docx') file.name = '稳定性测试要求.docx'; });
    const oldDraft = delivery.previousInteractionSteps.findIndex((step) => step.user === session.draft);
    if (oldDraft >= 0) { session.draft = demo.steps[oldDraft].user; session.draftParts = [{ text: session.draft }]; }
    window.PVKLayerComposition.upgradeSession(session);
    if (session.caseStudy.mode === 'history') window.PVKLayerComposition.seedHistory(session);
    if (session.workbench?.previewReports) session.workbench.previewReports = session.workbench.previewReports.filter((key) => key !== 3);
    session.caseStudy.version = 6;
  };
  delivery.previousSteps = previousSteps;
  delivery.agentEvents = events;
})();
