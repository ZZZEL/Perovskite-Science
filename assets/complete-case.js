(function () {
  'use strict';
  // Product simulation adapted from heliofoundryx-complete-case-simulation.md.
  // No measured values or numerical model predictions are invented here.
  const initialFiles = ['science.aef1620_sm.pdf', 'perovskite_devices.xlsx', 'stability_results.docx'];
  const feedbackFiles = ['cs_comparison_results.xlsx', 'al2o3_cycle_comparison.xlsx', 'high_temperature_mppt.docx', 'damp_heat_test.docx'];
  const structure = [
    ['FTO', '透明电极'], ['NiOx', '空穴传输层'], ['MeO-DPPACz', '界面处理'],
    ['Al₂O₃', '界面处理'], ['FA₀.₉₂Cs₀.₀₈PbI₃', '吸光层'], ['Al₂O₃', '界面处理'],
    ['C₆₀', '电子传输层'], ['SnO₂', '电子传输层'], ['Au', '金属电极']
  ].map(([material, role], index) => ({ id: `case-layer-${index}`, material, role, thickness: null,
    color: ['#6f99bc', '#709d82', '#b08d54', '#8ba8c5', '#d28a70', '#8ba8c5', '#6b8fb3', '#536f96', '#b89448'][index],
    note: index === 3 || index === 5 ? '超薄阻挡层；厚度和沉积循环数待实验确定' : '完整案例候选材料；厚度待确定' }));
  const steps = [
    { title: '提出研究目标', user: '我想设计一款能够在 100 °C 下长期运行的反式钙钛矿太阳能电池。当前考虑 FAPbI₃ 基体系，希望重点优化 Cs 掺杂比例、空穴传输界面和器件稳定性。请根据我上传的论文和器件数据给出方案。',
      answer: '我会围绕 100 °C 高温运行稳定性，分别分析 Cs 组分和空穴传输界面，再综合器件方案。请先补充结构、材料范围和测试条件，以便确定分析边界。' },
    { title: '接收研究资料', user: '这是论文补充材料、器件数据和稳定性测试结果，请先整理这些资料。', files: initialFiles,
      answer: '已接收三份案例资料：论文补充材料、器件数据和稳定性结果。PDF 用于结构化抽取和界面证据检索，CSV 用于组分与性能关系分析，JSON 用于稳定性结果对照。接下来先确认研究约束。' },
    { title: '澄清设计约束', user: '开始分析前，还需要我确认哪些器件结构、材料和测试条件？',
      answer: '为建立可执行的设计任务，请确认：\n1. 是否限定 p-i-n 反式结构？\n2. 是否优先采用 FTO、NiOx 和现有 SAM？\n3. 是否以 100 °C 连续光照、最大功率点跟踪（MPPT）为主要测试条件？\n4. 是否允许推荐新的 SAM 或 Al₂O₃ 界面阻挡层？' },
    { title: '确认研究范围', user: '使用 p-i-n 结构，优先考虑 FTO 和 NiOx。稳定性重点是 100 °C 连续光照下的最大功率点稳定性，也希望参考湿热测试。允许推荐新的 SAM 和 Al₂O₃ 界面阻挡层。请同时比较不同 Cs 掺杂比例。',
      answer: '研究范围已确定：采用 p-i-n 架构，优先 FTO / NiOx；比较不同 Cs 比例和 SAM，评估 Al₂O₃ 阻挡层。以 100 °C 连续光照 MPPT 为主，湿热测试为补充。' },
    { title: '制定研究计划', user: '请根据已确认的范围制定研究计划，并安排组分和界面的分析。', plan: true,
      answer: '分析按以下顺序进行：\nP1 解析输入并建立共享状态\nP2 统一检索文献和器件证据\nP3 处理 PDF、CSV 和 JSON\nP4 分析 Cs 组分与 F₄ 稳定性的关系\nP5 分析 NiOx / SAM 界面\nP6 组织第二轮问询，解释组分与界面结果\nP7 综合候选方案并请你确认\nP8 输出器件设计和实验验证建议\n\nData Agent 负责资料整理，Composition Agent 负责组分分析，Interface Agent 负责界面分析；Central Agent 负责统一证据和综合方案。' },
    { title: '检索文献与器件证据', user: '请先检索与 Cs 掺杂、NiOx / SAM 界面和高温稳定性有关的文献与器件证据。', tab: 'retrieval',
      answer: '已完成案例中的证据检索，覆盖 FAPbI₃ / Cs 组分、100 °C MPPT、NiOx / SAM 以及 Al₂O₃ 阻挡层。检索采用 BM25 关键词与 FAISS 向量召回，经 RRF 融合后整理器件、趋势与文献片段。\n\n证据支持同时研究组分与界面。检索结果用于候选筛选，不能替代实验验证。' },
    { title: '整理与校验资料', user: '请统一整理 PDF、CSV 和 JSON 中的器件、组分、性能与稳定性字段，检查数据是否可用于后续分析。', agent: 'data', request: '将 PDF、CSV、JSON 转换为规范化数据，提取器件结构、组分、性能与稳定性字段，并保留来源和处理记录。',
      reply: 'PDF 结构化抽取、CSV 字段统一和 JSON 校验已完成。器件结构、组分、性能和稳定性字段已整理，共享状态已更新。',
      answer: '资料整理完成。数据智能体已统一材料、组分和稳定性字段，并保留来源记录。共享数据集可以进入组分建模和界面分析。' },
    { title: '第一轮 · Cs 组分分析', user: '请分析不同 Cs 掺杂比例与稳定性的关系，给出值得优先验证的组分方向。', agent: 'composition', request: '分析 Cs_ratio、FA_ratio 与 F4 的关系；数值化、比例归一化、合并近似重复样本，比较回归模型并保留预测不确定性。',
      reply: 'Cs 掺杂与 F₄ 呈非线性关系。适度 Cs 区域优于无 Cs 或过高 Cs 区域；预测区间存在不确定性，建议以低、中、高 Cs 做实验对照。', tab: 'composition',
      answer: '第一轮组分分析支持“适度 Cs 掺杂”的方向，但还不能直接确定最终比例。需要保留低、中、高 Cs 对照，并通过第二轮问询解释优先实验范围。' },
    { title: '第一轮 · NiOx / SAM 界面分析', user: '接下来请分析 NiOx / SAM 界面，比较候选分子，并评估 Al₂O₃ 阻挡层的作用。', tab: 'interface', agent: 'interface', request: '结合 SAM 描述符与界面文献，比较候选分子性质、能级匹配与长期稳定性，评估 MeO-DPPACz 和 Al₂O₃。',
      reply: 'SAM 分子结构与紫外稳定性相关。MeO-DPPACz 类材料值得验证；NiOx / SAM 需要同时考虑能级、沉积与长期稳定性。Al₂O₃ 可作为阻挡层候选，循环数仍待优化。',
      answer: '界面分析得到两条候选方向：NiOx / MeO-DPPACz 空穴传输界面，以及钙钛矿上下界面的超薄 Al₂O₃。需要继续核对紫外稳定性、界面复合、离子迁移和沉积影响。' },
    { title: '第二轮 · 解释组分结果', user: '为什么适度 Cs 掺杂可能改善高温稳定性？建议优先验证哪个比例，需要设置哪些对照？', tab: 'composition', agent: 'composition', request: '为什么适度 Cs 可能改善高温稳定性？哪个范围优先实验？需要哪些对照？',
      reply: '适度 Cs 可能影响晶格、缺陷状态和离子迁移。优先验证中等掺杂范围，并设置低、中、高 Cs 对照。论文验证方向中的 Cs8（FA₀.₉₂Cs₀.₀₈PbI₃）可作为优先实验点。',
      answer: '第二轮组分问询建议优先验证 Cs8，即 FA₀.₉₂Cs₀.₀₈PbI₃。这个选择来自模型方向与论文验证方向的结合；仍需要 Cs4、Cs8、Cs12 对照，判断其在当前工艺中的表现。' },
    { title: '第二轮 · 解释界面结果', user: '请进一步解释 MeO-DPPACz 的选择依据，以及它与上下界面 Al₂O₃ 的组合方式和验证风险。', tab: 'interface', agent: 'interface', request: '解释 MeO-DPPACz 的候选依据、与上下界面 Al₂O₃ 的组合方式，以及需要验证的风险。',
      reply: 'MeO-DPPACz 的分子结构和稳定性特征支持其作为候选 SAM。建议与 NiOx 结合，并测试上下界面 Al₂O₃。重点验证紫外降解、能级匹配、界面复合、离子迁移和沉积循环数。',
      answer: '两轮协作已完成。候选路线是 Cs8 + NiOx / MeO-DPPACz + 上下界面 Al₂O₃。组分与界面要联动验证；Al₂O₃ 循环数不能直接固定。' },
    { title: '综合候选器件方案', user: '请综合组分和界面分析，给出完整的候选器件结构与实验验证建议。', tab: 'interface',
      answer: '建议优先验证以下器件：\nFTO / NiOx / MeO-DPPACz / Al₂O₃ / FA₀.₉₂Cs₀.₀₈PbI₃ / Al₂O₃ / C₆₀ / SnO₂ / Au\n\n组分采用 Cs8，空穴传输界面采用 NiOx / MeO-DPPACz，并评估上下界面阻挡层。各层厚度与 Al₂O₃ 循环数保留待定。请确认是否进入实验验证，以及希望保留哪些对照组。' },
    { title: '用户确认实验对照', user: '确认进入实验验证。请保留 Cs4、Cs8 和 Cs12 作为组分对照，并比较不同 Al₂O₃ 循环数。', tab: 'composition',
      answer: '已确认进入实验验证。计划保留 Cs4 / Cs8 / Cs12 组分对照和不同 Al₂O₃ 循环数对照，开展高温 MPPT 与湿热测试。先固定其他工艺条件，再比较各变量的影响。' },
    { title: '交付设计与验证建议', user: '请整理最终的候选器件设计和验证建议，保存方案以便后续实验对照。', tab: 'interface',
      answer: '推荐器件设计已交付：\nFTO / NiOx / MeO-DPPACz / Al₂O₃ / FA₀.₉₂Cs₀.₀₈PbI₃ / Al₂O₃ / C₆₀ / SnO₂ / Au\n\n优先验证 Cs8，同时保留 Cs4 和 Cs12。比较缺陷密度、PL、离子迁移、J–V、紫外老化、100 °C MPPT 和湿热稳定性。\n\n模型受样本量限制，以上是待实验确认的候选设计。需要在相同条件下完成对照，才能判断当前工艺中的最优组分及阻挡层参数。' },
    { title: '接收实验反馈', files: feedbackFiles, user: 'Cs8 器件的缺陷密度最低，PL 最强。MeO-DPPACz 在紫外老化后变化较小。请根据实验结果更新方案，并比较不同 Al₂O₃ 循环数。', tab: 'composition',
      answer: '已接收组分对照、Al₂O₃ 循环数、高温 MPPT 和湿热测试四份案例资料。接下来统一实验字段，并与原候选方案建立对应关系。' },
    { title: '整理实验与预测对照', user: '请把新增实验结果与原来的候选方案和预测方向进行对照，说明哪些结论得到支持、哪些数据仍需补充。', agent: 'data', request: '整理新增实验资料，统一组分、界面、Al₂O₃ 循环数和稳定性字段，与原候选和预测方向对应。',
      reply: '已整理 Cs4 / Cs8 / Cs12、Al₂O₃ 循环数、紫外老化、高温 MPPT 和湿热结果，并更新共享状态。当前案例仅提供定性结论，缺少可用于数值偏差计算的原始测量值。',
      answer: '实验反馈与候选方向已完成定性对照：Cs8 的缺陷密度与 PL 表现支持组分建议，MeO-DPPACz 的紫外老化表现支持候选 SAM。案例未提供循环数对应的效率、复合和寿命数值，暂不能排名或计算预测偏差。' },
    { title: '更新方案并进入下一轮优化', user: '请根据这轮实验反馈更新方案，并明确下一轮 Al₂O₃ 参数优化的重点。', tab: 'interface',
      answer: '本轮实验反馈支持继续推进 Cs8 + MeO-DPPACz 候选。下一轮从候选筛选转向 Al₂O₃ 参数精调：在相同组分、SAM 和测试条件下，比较各循环数的效率、界面复合与高温稳定性，再确定阻挡层参数。\n\n当前保留原器件层序和组分；Al₂O₃ 循环数仍待实验确定。案例已完成“需求 → 检索 → 两轮分析 → 方案确认 → 实验反馈 → 迭代”的完整闭环。' }
  ];
  const evidence = [
    { id: 'case-paper', title: 'science.aef1620_sm.pdf · 组分与界面证据', type: '文献', source: '案例脚本 · 论文补充材料方向，页码待核对', query: 'FAPbI₃ Cs doping / NiOx SAM / Al₂O₃ / 100 °C MPPT', excerpt: '案例脚本将 Cs8、MeO-DPPACz 和 Al₂O₃ 作为论文验证方向。当前展示的是脚本整理的证据摘要，未实时解析 PDF，也未提供可核对的原文页码。', use: '组分与界面候选筛选' },
    { id: 'case-devices', title: 'perovskite_devices.xlsx · 器件和组分字段', type: '数据集', source: '案例资料 · 规范化流程模拟', query: 'Cs_ratio / FA_ratio / composition_features / F4', excerpt: '对组分数值化、归一化并合并近似重复样本，再比较模型与预测区间。脚本未提供原始 CSV 及数值预测，因此不显示虚构曲线或置信度。', use: 'Composition Agent 数据准备' },
    { id: 'case-stability', title: 'stability_results.docx · 稳定性测试条件', type: '数据集', source: '案例资料 · 稳定性字段校验模拟', query: '100 °C 连续光照 MPPT / 湿热测试', excerpt: '主要目标为 100 °C 连续光照下的 MPPT 稳定性，湿热测试作为补充。气氛、封装和老化终点在当前脚本中未完整给出。', use: '验证边界与条件核对' }
  ];
  // Explicit process objects from the case, independent of the narrative replies.
  function workbench(cursor, schemeId) {
    const source = (step, label, role = 'assistant') => ({ step, role, label });
    if (cursor < 4) return { composition: [], interfaces: [], evidence: [], outputs: [] };
    const composition = [{
      id: 'case-composition', title: '吸光层 · Cs 组分', target: 'FAPbI₃ 基吸光层', variable: 'Cs / FA 比例', metric: '稳定性 F₄',
      source: source(4, '研究范围确认', 'user'), evidenceIds: ['case-paper', 'case-devices'],
      fields: [
        { name: '组成变量', value: 'Cs / FA 比例', status: '已确认', source: source(4, '研究范围确认', 'user') },
        { name: '研究条件', value: '100 °C · 连续光照 · MPPT', status: '已确认', source: source(4, '研究范围确认', 'user') },
        { name: '比例范围', value: '未给出数值上下限', status: '待补充', source: source(4, '研究范围确认', 'user') }
      ], candidates: [], observations: [], artifacts: []
    }];
    if (cursor >= 10) composition[0].candidates.push({
      id: 'cs8', name: 'Cs8', formula: 'FA₀.₉₂Cs₀.₀₈PbI₃', purpose: '优先验证点',
      recommended: true, selection: cursor >= 13 ? 'priority' : 'none',
      decision: cursor >= 13 ? '已确认纳入' : '待确认', verification: cursor >= 15 ? '已收到定性反馈，原始数据待核对' : '待实验验证',
      source: source(10, '组分候选形成'),
      history: [source(10, '提出优先验证点'), ...(cursor >= 13 ? [source(13, '确认保留对照', 'user')] : []), ...(cursor >= 15 ? [source(15, '收到实验反馈', 'user')] : [])]
    });
    if (cursor >= 10) {
      const control = (name) => ({ id: name.toLowerCase(), name, formula: '具体配方待补充', purpose: '组分对照', selection: cursor >= 13 ? 'control' : 'none', decision: cursor >= 13 ? '已确认纳入' : '待确认', verification: '待实验验证', source: source(10, '提出组分对照'), history: [source(10, '提出组分对照'), ...(cursor >= 13 ? [source(13, '确认保留对照', 'user')] : [])] });
      composition[0].candidates = [control('Cs4'), composition[0].candidates[0], control('Cs12')];
    }
    if (cursor >= 15) composition[0].observations = [
      { object: 'Cs8', metric: '缺陷密度', value: '对照组内最低（定性）', sourceType: 'feedback', verification: '原始数值待核对', source: source(15, '用户实验反馈', 'user') },
      { object: 'Cs8', metric: 'PL', value: '对照组内最强（定性）', sourceType: 'feedback', verification: '原始数值待核对', source: source(15, '用户实验反馈', 'user') }
    ];
    const interfaces = [{
      id: 'case-sam', title: '空穴传输界面 · NiOx / SAM', lower: 'NiOx', upper: cursor >= 9 ? 'MeO-DPPACz（候选）' : 'SAM（待选）',
      source: source(4, '界面研究范围确认', 'user'), evidenceIds: ['case-paper'],
      fields: [{ name: '材料范围', value: '允许推荐新的 SAM', status: '已确认', source: source(4, '界面研究范围确认', 'user') }],
      candidates: cursor >= 9 ? [{ id: 'meo-dppacz', name: 'MeO-DPPACz', purpose: '候选 SAM', decision: cursor >= 13 ? '已确认纳入' : '待确认', verification: cursor >= 15 ? '已收到定性反馈，原始数据待核对' : '待实验验证', source: source(9, '界面候选形成'), history: [source(9, '提出候选 SAM'), ...(cursor >= 13 ? [source(13, '确认进入验证', 'user')] : []), ...(cursor >= 15 ? [source(15, '收到实验反馈', 'user')] : [])] }] : [],
      observations: cursor >= 15 ? [{ object: 'MeO-DPPACz', metric: '紫外老化', value: '老化后变化较小（定性）', verification: '原始数据待核对', source: source(15, '用户实验反馈', 'user') }] : [], artifacts: []
    }];
    if (cursor >= 11) ['lower', 'upper'].forEach((side) => interfaces.push({
      id: `case-barrier-${side}`, title: side === 'lower' ? '吸光层下侧阻挡层' : '吸光层上侧阻挡层',
      lower: side === 'lower' ? 'MeO-DPPACz（候选）' : '钙钛矿吸光层',
      upper: side === 'lower' ? '钙钛矿吸光层' : cursor >= 12 ? 'C₆₀' : '电子传输侧材料（待定）',
      inserts: ['Al₂O₃'], source: source(11, '上下界面插层候选'), evidenceIds: ['case-paper', 'case-stability'],
      fields: [{ name: 'Al₂O₃ 循环数', value: '具体取值待定', status: cursor >= 13 ? '对照已确认' : '待确认', source: source(cursor >= 13 ? 13 : 11, cursor >= 13 ? '循环数对照确认' : '参数待定', cursor >= 13 ? 'user' : 'assistant') }],
      candidates: [{ id: `al2o3-${side}`, name: 'Al₂O₃', purpose: '超薄插层候选', decision: cursor >= 13 ? '已确认纳入' : '待确认', verification: '待实验验证', source: source(11, '上下界面插层候选') }],
      observations: [], artifacts: []
    }));
    return {
      composition, interfaces,
      evidence: cursor >= 6 ? evidence : [],
      outputs: cursor >= 12 ? [{ id: 'case-candidate', title: 'Cs8 / MeO-DPPACz / Al₂O₃', schemeId, status: cursor >= 14 ? '已交付' : cursor >= 13 ? '已确认' : '待确认', source: cursor >= 14 ? source(14, '方案交付') : cursor >= 13 ? source(13, '确认进入验证', 'user') : source(12, '候选形成') }] : []
    };
  }
  window.PVKCompleteCase = { version: 1, steps, structure, evidence, initialFiles, workbench,
    initial: () => ({ version: 1, cursor: 0 }),
    calls(cursor) {
      return ['data', 'composition', 'interface'].map((id) => {
        const completed = steps.slice(0, cursor).filter((step) => step.agent === id);
        return { id, state: completed.length ? 'done' : cursor >= 5 ? 'queued' : 'idle', messages: completed.flatMap((step) => [
          { role: 'request', text: step.request }, { role: 'assistant', text: step.reply }
        ]) };
      });
    },
    analysis(cursor) {
      return steps.slice(0, cursor).filter((step) => step.agent && step.agent !== 'data').map((step) => ({ title: step.title, text: step.reply }));
    }
  };
})();
