(function () {
  'use strict';
  // The single initial archive is the deliverable of conversation 1.
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const demo = window.PVKCompleteCase;
  const delivery = window.PVKDeviceDemo;
  const layers = clone(demo.structure);
  const research = demo.workbench(3, 'PSC-001');
  const run = window.PVKCompositionRun.researchProcess.composition[0];
  const time = '2026-11-24';
  const conditions = '封装器件；100 °C；N₂；连续白光 LED（100 mW cm⁻²）；MPPT。85 °C / 85% RH 湿热另立数据组。';
  const citations = research.evidence.map((entry) => ({ referenceId: entry.id, location: entry.source }));
  const descriptions = [
    '透明导电基底，本轮固定；厚度及制备条件待记录。',
    '优先采用的空穴传输层，记录表面处理与批次。',
    '候选 SAM，来自案例设计；紫外老化反馈为定性观察，需同条件验证。',
    'Cs8 优先实验点，同时保留 Cs4 / Cs12。现有 GPR 泛化不足，不能证明 Cs8 最优。',
    '电子传输侧材料，本轮固定；沉积条件与厚度待记录。',
    '电子传输侧材料，本轮固定；工艺与实际厚度待记录。',
    '顶部金属电极，本轮固定；厚度、沉积和封装待记录。'
  ];
  layers.forEach((layer, index) => { layer.description = descriptions[index]; });
  const references = delivery.documents.map((file, index) => ({
    id: index < 3 ? ['case-paper', 'case-devices', 'case-stability'][index] : 'case-feedback-' + (index - 2),
    title: index < 3 ? research.evidence[index].title : '首轮定性反馈 · ' + file.name,
    kind: index === 0 ? '论文摘录' : index === 1 ? '文献数据快照' : '演示任务资料',
    filename: file.name, content: file.text, example: index >= 2
  }));
  references.push({ id: 'case-conversation', title: '会话 1 · 三轮研究对话与子智能体协作', kind: '研究记录', filename: '会话1研究记录.md', content: delivery.reportMarkdown(3) });
  const base = { object: { type: 'whole' }, sourceType: 'manual', source: '会话 1 的研究设计与反馈复核', structureSnapshot: layers, recordedAt: time, conditions, citations };
  const sourceFile = (file) => ({ filename: file.name, content: file.text, path: file.path });
  const matrix = { ...base, id: 'case-validation-matrix', title: '分阶段实验验证矩阵', type: 'dataset', columns: ['阶段', '比较变量', '固定条件', '主要记录', '状态'], rows: [
    ['组分', 'Cs4 / Cs8 / Cs12', 'SAM、插层与其他成膜条件', 'J–V、稳态输出、PL / 缺陷、完整 MPPT', '待补齐数值与重复样品'],
    ['SAM', '原 SAM / MeO-DPPACz', '选定组分与其他材料', '覆盖、润湿、接触复合、紫外老化', '已有定性反馈，待验证'],
    ['插层位置', '无 / 仅下侧 / 仅上侧 / 双侧 Al₂O₃', '组分、SAM、统一沉积参数', '初始输出、复合、完整 MPPT', '下一轮优先'],
    ['循环数', '选定位置的循环数梯度', '位置与其他条件', '循环数、实际膜厚、输出与稳定性', '具体数值待定'],
    ['湿热', '85 °C / 85% RH', '独立于高温运行测试', '封装、原始曲线、终止与归一化', '独立评价']
  ] };
  matrix.files = [{ filename: '分阶段实验验证矩阵.json', content: JSON.stringify({ columns: matrix.columns, rows: matrix.rows }, null, 2) }];
  const composition = { ...base, id: 'case-composition-run', title: '组分 GPR 真实运行存档', type: 'analysis', object: { type: 'layer', layerId: layers.find((layer) => /吸光/.test(layer.role)).id },
    sourceType: 'calculation', source: '2026-11-24 独立组分运行存档；分析归属数据集，非当前器件性能预测', runId: window.PVKCompositionRun.id,
    modelInfo: { modelName: 'Gaussian Process Regression', nSamples: 15, features: ['Cs', 'MA', 'Other'], targetColumn: 'F_4', validation: '12 条训练 / 3 条测试', metrics: [{ label: '测试 R²', value: -1.032 }, { label: '测试 MAE', value: 0.381 }] },
    columns: ['项目', '记录'], rows: [['数据来源', '50 条文献记录处理为 15 条样本'], ['模型边界', '泛化表现不足；不据此确定最优配比'], ['候选来源', 'Cs8 为优先实验点，保留 Cs4 / Cs12 对照']], files: [sourceFile(delivery.documents[1])] };
  const images = [...window.PVKDeviceDemoReports[2].matchAll(/src="(data:image\/png;base64,[^"]+)"/g)].map((match) => match[1]);
  run.artifacts.forEach((artifact, index) => { if (images[index]) composition.files.push({ filename: artifact.imagePath.split('/').pop(), path: artifact.imagePath, dataUrl: images[index] }); });
  const feedback = { ...base, id: 'case-qualitative-feedback', title: '首轮反馈与待补数据', type: 'dataset', sourceType: 'example', source: '会话 1 第 3 轮定性演示反馈；没有原始测量曲线', columns: ['对象', '当前观察', '结论边界', '需补资料'], rows: [
    ['Cs8', '缺陷密度较低、PL 较强（定性）', '保留优先基线，不能证明最优', '数值、样品、批次、误差与曲线'],
    ['MeO-DPPACz', '紫外老化后变化较小（定性）', '支持继续验证，不能定量评价改善', '老化条件、原始值与重复样品'],
    ['Al₂O₃', '循环数资料未整理完整', '位置、循环数和厚度继续待定', '位置对照、工艺、膜厚与 MPPT 曲线']
  ], files: delivery.documents.slice(3).map(sourceFile) };
  const agents = { ...base, id: 'case-agent-dialogues', title: '三位子智能体的委派与复核记录', type: 'dataset', columns: ['智能体', '角色', '对话内容'], rows: demo.calls(3).flatMap((agent) => agent.messages.map((message) => [agent.id, message.role === 'request' ? '主智能体委派' : '专业回复', message.text])) };
  agents.files = [{ filename: '子智能体协作记录.json', content: JSON.stringify(demo.calls(3), null, 2) }];
  const reports = delivery.reportTurns.map((cursor) => ({ ...base, id: 'case-report-v' + delivery.report(cursor).version, title: delivery.report(cursor).name, type: '研究报告', files: [
    { filename: '器件设计报告-v' + delivery.report(cursor).version + '.md', content: delivery.reportMarkdown(cursor) },
    { filename: '器件设计报告-v' + delivery.report(cursor).version + '.html', mimeType: 'text/html;charset=utf-8', content: window.PVKDeviceDemoReports[delivery.report(cursor).version] }
  ] }));
  window.PVKSchemeDemoCases = { version: 2, schemes: [{
    id: 'PSC-001', name: '100°C 稳定性 · Cs8 / MeO-DPPACz / Al₂O₃', sourceConversationId: 'stability', created: time, updated: time, layers,
    description: '由会话 1「器件设计与优化」形成的完整研究档案。采用 p-i-n 九层候选结构，优先研究 100 °C MPPT 稳定性；保存输入资料、RAG 依据、真实组分分析存档、三位子智能体对话、分阶段验证矩阵、定性反馈及 v1/v2 报告。Cs8 为优先实验点，非可靠模型最优值；Al₂O₃ 位置、循环数与各层厚度待实验确定。尚无足够实测数据支持定量器件性能或寿命结论。',
    interfaceDescriptions: Object.fromEntries(layers.slice(0, -1).map((layer, index) => [index, layer.material + ' / ' + layers[index + 1].material + '：' + (index >= 2 && index <= 5 ? '候选界面；优先核对覆盖、接触复合与插层位置/工艺，保持同条件对照。' : '本轮固定的相邻接触；记录制备与处理条件。')])),
    references, analysisArtifacts: [composition, matrix, feedback, agents, ...reports],
    results: [{ ...base, id: 'case-next-experiment', kind: 'experiment-plan', title: '下一轮插层位置与循环数验证计划', sample: 'Cs8-SAM-Al2O3（编号待实验分配）', batch: '待实验登记', method: '先完成无插层、仅下侧、仅上侧和双侧的同批次对照，再在选定位置比较循环数；保留 Cs4 / Cs12 和原 SAM 对照。补齐重复样品与原始曲线后再判断。', metrics: [] }]
  }] };
})();
