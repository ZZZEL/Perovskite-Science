(function () {
  'use strict';
  // Offline demonstration. Archived computation, authored fixtures and proposed
  // experiments retain separate provenance throughout the conversation and report.
  const demo = window.PVKCompleteCase;
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const legacySteps = clone(demo.steps);
  const root = './assets/case-data/device-demo/';
  const initialFiles = ['science_aef1620_sm_excerpts.pdf', 'perovskite_devices.xlsx', '稳定性测试要求.docx'];
  const evidence = [
    { id: 'case-paper', title: '[D1] 论文补充材料 · 测试方法与 F₄ 定义', type: '文献', source: 'science_aef1620_sm_excerpts.pdf · 原补充材料 p.3 / p.47 §2.4', query: '100 °C MPPT / stability factor / NiOx SAM', excerpt: 'p.3：封装器件；100 °C、N₂ 气氛、连续白光 LED（100 mW cm⁻²）下 MPPT；湿热为 85 °C / 85% RH。p.47：F₄ 综合保持率（百分数）、时间（小时）与温度（K）。摘录核对自项目保存的论文文本。', use: '确定测试协议和指标口径；候选器件仍需实验验证' },
    { id: 'case-devices', title: '[D2] 组分建模 · 15 条已处理文献记录', type: '数据集', source: 'perovskite_devices.xlsx · 2026-11-24 独立 GPR 运行输入快照', query: 'Cs / MA / Other → F_4 / GPR / 样本与泛化误差', excerpt: '存档从 50 条文献记录处理得到 15 条样本，训练 12 条、测试 3 条。特征为 Cs / MA / Other，按行归一化；测试 R² = −1.032，MAE = 0.381。本页回放存档原图，不重新训练；模型不足以支持可靠的配比推荐。', use: '展示建模输入、拟合与 Cs 扫描；不能用扫描峰值证明 Cs8 最优' },
    { id: 'case-stability', title: '[D3] 设计任务与稳定性协议', type: '任务资料', source: '稳定性测试要求.docx · protocol 与 pending_fields（演示资料）', query: 'p-i-n / FTO NiOx / Cs 对照 / Al₂O₃ 循环数', excerpt: '本文件是演示任务协议，汇总研究目标与待记录字段，没有伪造老化曲线。保留 Cs4 / Cs8 / Cs12 对照；Al₂O₃ 循环数、膜厚、重复数、终止规则待确定。后续反馈文件仅含定性案例反馈。', use: '界定设计约束与数据缺口' }
  ];
  const set = (index, values) => Object.assign(demo.steps[index - 1], values);
  demo.initialFiles = initialFiles;
  set(1, { files: initialFiles, answer: '已收到你的研究问题和三份演示资料。我会由 Central Agent 统筹，依次核对文献、检查数据、组织组分与界面的两轮分析，最终形成器件设计与可下载报告。\n\n本演示回放已保存的建模输出；附件中的任务协议和后续实验反馈为示例内容。先确认器件范围和测试约束。' });
  set(2, { files: [], user: '请先检查这些附件，说明论文、组分数据和稳定性协议分别用于什么。', answer: '三份附件已归档，可点击资料卡查看内容并下载：\n• PDF：从论文补充材料提取的测试方法与 F₄ 定义，保留原页码。\n• Excel：真实独立组分运行使用的 15 条已处理文献样本；字段 Cs、MA、Other、F_4。\n• Word：本案例的研究目标、测试协议和待补充字段；不是测量结果。\n\n附件检查与后续 RAG 为离线演示，不会发起新的文件解析或模型调用。' });
  set(6, { answer: '已按“关键词召回 → 向量召回 → RRF 融合 → 来源核对”的 RAG 流程整理三条证据。检索 tab 可查看问题、摘录、原页码与引用对象。[D1–D3]\n\n[D1] 给出 100 °C、N₂、连续白光 MPPT 与湿热协议；[D2] 保留真实组分运行的输入和误差；[D3] 保留当前设计约束。这里回放预先整理的证据，不连接实时向量库。' });
  set(7, { request: '核对 PDF、Excel 与 Word 的来源和用途，区分文献样本、任务协议和实测结果；整理可供两位分析智能体共享的上下文。', reply: '已核对 15 条已处理组分样本与 Cs / MA / Other / F_4 四列，原值保持不变。论文摘录有 p.3 与 p.47 来源；Word 是任务协议，没有实测曲线。共享上下文保留来源、100 °C MPPT 目标与待补充条件。', answer: '数据智能体已完成资料核对：15 条已处理文献记录用于回放组分建模；论文摘录用于测试方法与指标校对；Word 用于约束管理。原始测量曲线尚缺，不能把任务协议当成实验结果。[D1–D3]' });
  set(8, { request: '回放 2026-11-24 的 GPR 组分运行，检查特征、样本和泛化表现，输出拟合与 Cs 扫描原图，说明能否支持配比推荐。', reply: '已载入真实运行存档：15 条样本（12 训练、3 测试），特征 Cs / MA / Other，目标 F_4。测试 R² −1.032、MAE 0.381；泛化表现不足。两张原图已交付组分 tab，本次未生成可靠的推荐配比。', answer: '组分 tab 已产出建模设置、全样本拟合散点图与 Cs 一维扫描图，均来自已保存的真实运行。[D2]\n\n测试 R² 为 −1.032，MAE 为 0.381，当前模型不足以确定最优 Cs 比例。扫描图只用于观察模型行为，不能据此把 Cs8 定为最优配方。' });
  set(9, { answer: demo.steps[8].answer + '\n\n上述 MeO-DPPACz / Al₂O₃ 路线来自完整案例脚本，属于待验证候选；[D1] 支持测试协议，不直接证明该路线最优。界面 tab 展示对应接触关系。' });
  set(10, { request: '结合当前误差，能否推荐 Cs8？请明确候选来源，给出可以比较的组分对照，避免把案例选择描述成模型结论。', reply: '不能根据当前 GPR 确定最优比例。Cs8（FA₀.₉₂Cs₀.₀₈PbI₃）是案例脚本指定的优先验证点；Cs4 / Cs8 / Cs12 构成设计对照。保持工艺与协议一致后再用实验决定，模型没有给出可靠推荐。', answer: '建议将案例中的 Cs8（FA₀.₉₂Cs₀.₀₈PbI₃）作为优先验证点，并设置 Cs4 / Cs8 / Cs12 对照。\n\n这是案例候选设计，当前 GPR 未生成可靠配比推荐；Cs8 也不是从图中峰值推导的最优结果。[D2] 组分 tab 保留真实运行图像和模型设置，候选配方记录在完整器件方案与报告中。' });
  set(14, { answer: demo.steps[13].answer + '\n\n已生成《100°C 稳定性器件设计报告》初版，包含输入资料、RAG 依据、一二级执行节点、三位子智能体对话、七层器件结构和实验矩阵。可预览或下载 PDF 文件。' });
  set(17, { answer: '已依据本案例的定性实验反馈更新报告：Cs8 与 MeO-DPPACz 保留为优先验证路线；Al₂O₃ 循环数与膜厚继续待定。\n\n下一轮固定组分、SAM 与测试协议，分别比较上下界面插层和沉积循环数，记录 J–V、稳态输出、复合表征及完整高温 MPPT 曲线。当前反馈没有原始测量值，无法计算预测偏差、给循环数排名或推断寿命。\n\n《100°C 稳定性器件设计报告》已更新至 v2，初版和更新版均可下载。本演示完成了“需求与附件 → 计划 → RAG → 三位子智能体双轮协作 → 三个 tab 产出 → 报告与反馈”的闭环。' });
  demo.plan = [
    { title: 'P1 · 确认输入与设计约束', end: 5, chips: ['核对三份附件、p-i-n 架构与 100 °C 目标', '建立组分、界面、测试协议的共享上下文'] },
    { title: 'P2 · RAG 检索与证据核对', end: 6, chips: ['BM25 关键词召回 + FAISS 向量召回（演示）', 'RRF 融合，保留 D1–D3 来源与适用范围'] },
    { title: 'P3 · 数据智能体整理资料', end: 7, chips: ['核对 15 条样本与 Cs / MA / Other / F_4 字段', '区分文献样本、任务协议和实测结果'] },
    { title: 'P4 · 组分智能体交付分析', end: 8, chips: ['载入 GPR 运行设置与两张存档原图', '检查测试误差，保留推荐配比为空'] },
    { title: 'P5 · 界面智能体比较候选', end: 9, chips: ['比较 NiOx / SAM 接触与候选分子', '评估上下界面 Al₂O₃ 插层及验证风险'] },
    { title: 'P6 · 第二轮交叉核对', end: 11, chips: ['组分智能体解释 Cs8 的案例候选来源', '界面智能体复核 SAM 与插层组合'] },
    { title: 'P7 · 综合方案并确认对照', end: 13, chips: ['形成七层候选器件，记录待定参数', '用户确认 Cs4 / Cs8 / Cs12 与循环数对照'] },
    { title: 'P8 · 交付报告与反馈迭代', end: 17, chips: ['保存方案、验证矩阵与 v1 设计报告', '整理定性反馈，更新 v2 报告与下一轮计划'] }
  ];
  set(5, { answer: demo.plan.map((step) => step.title.replace(' · ', ' ')).join('\n') + '\n\nData Agent 负责资料与来源核对；Composition Agent 负责组分运行回放与结果解释；Interface Agent 负责界面候选与插层分析。Central Agent 统一调度和交付，每个一级任务都可展开二级工具节点。' });
  const operation = (index, title, chips) => set(index, { operations: [{ title, chips }] });
  operation(6, 'RAG · 检索与证据关联', demo.plan[1].chips);
  operation(7, 'Data Agent · 资料与来源核对', demo.plan[2].chips);
  operation(8, 'Composition Agent · 组分运行回放', demo.plan[3].chips);
  operation(10, 'Composition Agent · 第二轮问询', ['核对泛化误差与推荐边界', '标明 Cs8 来源并保留三组对照']);
  operation(14, 'Central Agent · 生成设计报告', ['汇总器件、证据与三位子智能体记录', '生成 v1 报告，保存正式候选方案']);
  operation(17, 'Central Agent · 更新完整报告', ['关联定性反馈并保留原始数据缺口', '更新 v2 报告与下一轮 Al₂O₃ 验证计划']);
  const priorWorkbench = demo.workbench;
  demo.workbench = (cursor, schemeId) => {
    const data = priorWorkbench(cursor, schemeId);
    data.evidence = cursor >= 6 ? clone(evidence) : [];
    if (cursor >= 8) {
      const record = clone(window.PVKCompositionRun.researchProcess.composition[0]);
      Object.assign(record, { id: 'case-composition', title: '吸光层 · 真实 GPR 运行回放', source: { step: 8, label: '组分运行存档回放' }, evidenceIds: ['case-devices'], recommendation: '' });
      data.composition = [record];
    } else data.composition = [];
    if (cursor >= 12) data.interfaces = [{
      id: 'case-device', title: '完整候选器件 · Cs8 / MeO-DPPACz', scope: 'complete',
      layers: demo.structure.map((layer, index) => ({ ...layer, kind: layer.kind || (/界面处理/.test(layer.role) ? 'interlayer' : 'layer'), ...(/吸光/.test(layer.role) ? { composition: 'FA / Cs', ratio: '0.92 / 0.08', ratioBasis: 'A 位摩尔分数' } : {}) })),
      source: { step: 12, label: '综合候选器件' }, evidenceIds: ['case-paper', 'case-stability']
    }, ...data.interfaces];
    return data;
  };
  demo.evidence = evidence;
  const protocol = { kind: 'demonstration_protocol', measured_results: null, architecture: 'p-i-n', preferred: ['FTO', 'NiOx'], candidate: 'FA0.92Cs0.08PbI3 / MeO-DPPACz / Al2O3', protocol: { temperature_C: 100, atmosphere: 'N2', illumination: 'white LED, 100 mW cm^-2', operating_point: 'MPPT', encapsulated: true, damp_heat: '85 C / 85% RH, separate test', source: '论文补充材料 p.3' }, controls: ['Cs4', 'Cs8', 'Cs12'], pending_fields: ['layer_thickness', 'Al2O3_cycles', 'replicates', 'termination_rule', 'raw_ageing_curves'] };
  const feedback = [
    ['cs_comparison_results.xlsx', 'sample,defect_density_relative,PL_relative,record_type\nCs4,not_provided,not_provided,qualitative_demo\nCs8,lowest,strongest,qualitative_demo\nCs12,not_provided,not_provided,qualitative_demo\n'],
    ['al2o3_cycle_comparison.xlsx', 'position,cycles,PCE,recombination,record_type\nlower,pending,not_provided,not_provided,qualitative_demo\nupper,pending,not_provided,not_provided,qualitative_demo\n'],
    ['high_temperature_mppt.docx', JSON.stringify({ kind: 'qualitative_demo_feedback', temperature_C: 100, operating_point: 'MPPT', raw_curve: null, measured_values: null, conclusion: '原始数据待补充，不能给循环数排名或计算寿命' }, null, 2)],
    ['damp_heat_test.docx', JSON.stringify({ kind: 'qualitative_demo_feedback', temperature_C: 85, RH_percent: 85, raw_curve: null, measured_values: null }, null, 2)]
  ];
  const documents = [
    { name: initialFiles[0], text: '论文补充材料摘录（核对自本地 science_aef1620_sm_extracted.txt）\n\n原文 p.3 · Stability test\nAll the devices were encapsulated. Damp heat: 85 °C / 85% RH. Operational stability: 100 °C, N₂, continuous white LED (100 mW cm⁻²), maximum power point tracking.\n\n原文 p.47 · §2.4 Stability Factor Computation\nF₄ = M × t × exp[−3000 × (1/T − 1/298)] / 10⁶\nM: performance retention in percent; t: hours; T: kelvin.\n\n本 PDF 为提取文本的整理摘录，并非论文原始 PDF。材料候选与器件推荐来自案例脚本，不能由测试协议直接推出。' },
    { name: initialFiles[1], resourceCategory: 'training', text: 'Cs,MA,Other,F_4\n' + window.PVKCompositionRun.researchProcess.composition[0].analysisResult.processed_data.map((row) => [row.Cs, row.MA, row.Other, row.F_4].join(',')).join('\n') + '\n' },
    { name: initialFiles[2], text: '# 稳定性测试要求\n\n本文件记录本案例的器件目标与待确认的测试条件，不包含实测结果。采用 p-i-n 结构，优先使用 FTO / NiOx 与 FAPbI₃ 基吸光层。\n\n## 高温运行稳定性\n\n参考论文补充材料第 3 页：封装器件，在 N₂ 气氛、100 °C、连续白光 LED（100 mW cm⁻²）下进行最大功率点跟踪。\n\n## 湿热补充测试\n\n85 °C / 85% RH，独立评价，不与高温 MPPT 混合排名。\n\n## 待确认参数\n\n各层厚度、Al₂O₃ 循环数、重复样品数、终止规则及原始老化曲线均待提供。Cs4 / Cs8 / Cs12 是案例待验证对照，尚无新实验测量值。' },
    ...feedback.map(([name, text]) => ({ name, text }))
  ].map((file) => ({ ...file, path: root + file.name }));
  const processed = window.PVKCompositionRun.researchProcess.composition[0].analysisResult.processed_data;
  const dataOutput = { id: 'normalized-data', title: 'DataAgent · 整理后组分数据', filename: '组分整理数据.xlsx',
    columns: ['Cs', 'MA', 'Other', 'F_4'], rows: processed.map((row) => [row.Cs, row.MA, row.Other, row.F_4]),
    content: 'DataAgent 整理的 15 条文献样本。保留原始数值，不包含新的测量结果。', source: { step: 1, label: 'DataAgent 数据整理结果' } };
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const matrix = [
    ['组分对照', 'Cs4 / Cs8 / Cs12', '相同 SAM、插层、批次与测试协议', 'J–V、稳态输出、PL、缺陷与完整 MPPT 曲线'],
    ['SAM 对照', '原 SAM / MeO-DPPACz', '固定 Cs8，记录 NiOx 处理与 SAM 工艺', '覆盖、润湿、紫外老化与接触复合'],
    ['插层位置', '无插层 / 下侧 / 上侧 / 双侧', '固定 Cs8 与 SAM，循环数先统一', '效率、复合与高温稳定性的权衡'],
    ['循环数', '不同 Al₂O₃ 循环数，具体取值待定', '分别记录上下侧位置、工艺与厚度', '同条件重复实验与完整曲线'],
    ['湿热补充', '85 °C / 85% RH', '独立数据组；记录封装与终止规则', '完整曲线，与 MPPT 分开评价']
  ];
  function reportMarkdown(cursor = 2) {
    cursor = 2;
    const version = 1;
    const rows = (headers, values) => [headers, headers.map(() => '---'), ...values].map((row) => '| ' + row.join(' | ') + ' |').join('\n');
    return '# 100°C 稳定性器件设计报告\n\n版本 v' + version + ' · 2026-11-26 · 演示研究报告\n\n'
      + '## 研究目标与结论\n\n设计 p-i-n 反式器件，以 100 °C 连续光照 MPPT 稳定性为主目标，湿热测试为补充。七层基线采用 Cs8 / MeO-DPPACz，各层厚度待定；Al₂O₃ 留作后续独立对照，不加入当前器件层序。\n\n'
      + '**来源说明：** 对话与 RAG 是离线脚本回放；组分图和误差来自 2026-11-24 的真实独立 GPR 存档。测试 R² = −1.032、MAE = 0.381，未生成可靠配比推荐。Cs8 是案例脚本的优先验证点，不能视为模型最优结果。反馈附件仅含定性演示记录。\n\n'
      + '## 用户问题与输入资料\n\n' + demo.steps[0].user + '\n\n' + documents.slice(0, 3).map((file) => '- ' + file.name).join('\n') + '\n\n'
      + '## 执行记录\n\n' + demo.plan.map((step) => '### ' + step.title + '\n\n' + step.chips.map((chip) => '- ' + (typeof chip === 'string' ? chip : chip.label)).join('\n')).join('\n\n') + '\n\n'
      + '## RAG 依据与适用范围\n\n' + evidence.map((item) => '### ' + item.title + '\n\n来源：' + item.source + '\n\n检索：' + item.query + '\n\n' + item.excerpt + '\n\n用途：' + item.use).join('\n\n') + '\n\n'
      + '## 组分分析\n\n先生成器件结构，再由用户选中 FA₀.₉₂Cs₀.₀₈PbI₃ 材料层并点击“分析组分”。中心智能体将该层材料、功能、组成、比例和完整层序交给组分智能体，完成后生成组分分析 Tab。\n\n参考输出来自 15 条已处理文献样本；12 条训练、3 条测试。GPR 特征 Cs / MA / Other，目标 F_4。两张图是运行原图，未针对当前材料层重新训练。不能由拟合程度或扫描峰值确定新器件的配比。\n\n'
      + '## 完整候选器件\n\n' + demo.structure.map((layer) => layer.material).join(' / ') + '\n\n' + rows(['位置（基底侧起）', '材料', '功能', '厚度'], demo.structure.map((layer, i) => [String(i + 1), layer.material, layer.role, '待定'])) + '\n\n'
      + '## 后续研究建议\n\n保留 Cs4 / Cs8 / Cs12 组分对照；SAM 与 Al₂O₃ 的位置、循环数分开比较。重复数、批次与终止规则在实验前确定。该建议为主 Agent 汇总的文字建议，不包含已执行实验或新增实测数据。\n\n'
      + '## 三位子智能体的协作对话\n\n' + (window.PVKLayerComposition?.reportCalls(cursor) || demo.calls(cursor)).map((agent) => '### ' + ({ data: '数据智能体', composition: '组分智能体', interface: '界面智能体' })[agent.id] + '\n\n' + agent.messages.map((message) => '**' + (message.role === 'request' ? 'Central Agent → 子智能体' : '子智能体 → Central Agent') + '**\n\n' + message.text).join('\n\n')).join('\n\n') + '\n\n'
      + '## ' + (version === 2 ? '实验反馈与下一轮计划' : '交付状态与后续计划') + '\n\n' + (version === 2 ? demo.steps[2].answer : '已确认 Cs4 / Cs8 / Cs12 与 Al₂O₃ 对照方案。等待原始实验数据；不预填测量值、不计算寿命或循环数排名。') + '\n\n'
      + '## 完整用户与 AI 对话记录\n\n' + demo.steps.slice(0, cursor).map((step, i) => '### 第 ' + (i + 1) + ' 轮 · ' + step.title + '\n\n**用户**\n\n' + step.user + (step.files?.length ? '\n\n附件：' + step.files.join('、') : '') + '\n\n**AI**\n\n' + step.answer).join('\n\n') + '\n';
  }
  function reportHTML(cursor, images = []) {
    const text = reportMarkdown(cursor);
    const body = text.split('\n\n').map((part) => {
      if (part.startsWith('### ')) return '<h3>' + escape(part.slice(4)) + '</h3>';
      if (part.startsWith('## ')) return '<h2>' + escape(part.slice(3)) + '</h2>';
      if (part.startsWith('# ')) return '<h1>' + escape(part.slice(2)) + '</h1>';
      if (part.startsWith('| ')) {
        const lines = part.split('\n').filter((_, i) => i !== 1).map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
        return '<div class="table-wrap"><table>' + lines.map((row, i) => '<tr>' + row.map((cell) => '<' + (i ? 'td' : 'th') + '>' + escape(cell) + '</' + (i ? 'td' : 'th') + '>').join('') + '</tr>').join('') + '</table></div>';
      }
      return '<p>' + escape(part).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') + '</p>';
    }).join('\n');
    const figures = images.map((image) => '<figure><figcaption>' + escape(image.title) + ' · 2026-11-24 运行原图</figcaption><img alt="' + escape(image.title) + '" src="' + escape(image.data) + '"></figure>').join('');
    return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>100°C 稳定性器件设计报告 · v' + 1 + '</title><style>body{font:16px/1.8 system-ui,"Microsoft YaHei",sans-serif;color:#202b29;max-width:960px;margin:48px auto;padding:0 24px}h1{font-size:30px;line-height:1.4}h2{margin-top:44px;padding-top:20px;border-top:1px solid #dce4df;color:#1e5948}h3{margin-top:28px}p{overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:10px;border:1px solid #dce4df;text-align:left;vertical-align:top}th{background:#f2f6f3}.table-wrap{overflow:auto}figure{margin:28px 0}img{width:100%;height:auto}figcaption{color:#52635b;font-size:14px}@media print{body{margin:0;max-width:none;font-size:11pt}h2,h3{break-after:avoid}tr,figure{break-inside:avoid}h2{margin-top:24px}}</style></head><body><main>' + body.replace('<h2>完整候选器件</h2>', figures + '<h2>完整候选器件</h2>') + '</main></body></html>';
  }
  window.PVKDeviceDemo = { version: 3, root, initialFiles, documents, dataOutput, matrix, reportMarkdown, reportHTML, legacySteps,
    report() { const version = 1; return { version, cursor: 2, name: '100°C 稳定性器件设计报告 · v' + version, path: root + 'device-design-report-v' + version }; }
  };
})();
