// Import a completed InterfaceAgent run. Credentials and internal reasoning are never copied.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const project = path.join(root, '../perovskite-agents_v207.12_Intern_S2_Colleague_Prompts');
const source = path.resolve(process.argv[2] || path.join(project, 'results/interface_cached_20261124_151943'));
const result = JSON.parse(fs.readFileSync(path.join(source, 'result.json'), 'utf8'));
if (!result.success || result.finish_reason !== 'stop' || !result.answer?.trim()) throw new Error('A completed real answer is required');
const passages = JSON.parse(fs.readFileSync(path.join(project, 'results/interface_test_20261124_150409/retrieved_passages.json'), 'utf8'));
const destination = path.join(root, 'assets/case-data/interface-run');
fs.mkdirSync(destination, { recursive: true });
fs.writeFileSync(path.join(destination, 'answer.md'), result.answer + '\n');
fs.writeFileSync(path.join(destination, 'passages.json'), JSON.stringify(passages, null, 2));
fs.writeFileSync(path.join(destination, 'run.json'), JSON.stringify({ model: result.model, started_at: result.started_at, finished_at: result.finished_at, first_answer_seconds: result.first_answer_seconds, model_seconds: result.model_seconds, finish_reason: result.finish_reason }, null, 2));
const sourceMessage = { messageIndex: 2, label: '查看 Agent 原始回答' };
const evidence = passages.map((entry, i) => ({
  id: `interface-real-evidence-${i + 1}`, title: `${entry.file} · 第 ${entry.page} 页`, type: '文献片段',
  source: `本次实际传入的 PDF 提取文本 · ${entry.file} p.${entry.page}`,
  excerpt: entry.text, use: i === 2 ? 'ITO 上的 SAM 锚定机制，迁移至 NiOx 属于待验证假设' : '本次界面设计回答的输入证据'
}));
const common = {
  lower: 'NiOx', upper: 'Perovskite', lowerRole: '空穴传输层', upperRole: '吸光层',
  inserts: ['SAM'], insertRoles: ['界面修饰层'], candidateLayerIndex: 1,
  source: sourceMessage, outputOrigin: 'real-import',
  provenance: { label: '真实调用存档', model: result.model, date: '2026-11-24', file: './assets/case-data/interface-run/answer.md' },
  candidates: ['MeO-Ph', 'MeO-2PACz'].map((name) => ({ id: name.toLowerCase(), name, source: sourceMessage })),
  // These are reviewed display annotations extracted from prose, not backend JSON fields.
  extraction: 'reviewed-prose', parameterNote: '厚度、溶剂、浓度和处理时间尚未确定。',
  artifacts: [{ id: 'interface-raw-answer', title: 'Agent 原始回答', sourceType: 'agent-text', filename: 'InterfaceAgent-原始回答.md', mime: 'text/markdown;charset=utf-8', content: result.answer + '\n' }]
};
const objects = [
  { ...common, id: 'interface-real-hybrid', title: 'SAM 杂化界面',
    designNote: '在 NiOx 与吸光层之间引入 SAM。回答提出 MeO-Ph、MeO-2PACz 两种材料方向，用于界面钝化与能级匹配。',
    evidenceIds: evidence.slice(0, 2).map((e) => e.id) },
  { ...common, id: 'interface-real-anchoring', title: '预处理与 SAM 锚定', treatment: 'NiOx 表面羟基化预处理',
    designNote: '先处理 NiOx 表面，再沉积 SAM，以改善锚定与覆盖均匀性。',
    limitation: '依据来自 ITO 表面研究；迁移到 NiOx 尚未验证。原回答中的约 5 nm、寿命及均匀性数值不作为本方案参数。',
    evidenceIds: [evidence[2].id] }
];
const session = {
  id: 'interface-run-20261124', title: '界面设计 · 真实测试', demo: false, tab: 'interface', workbenchVersion: 4,
  layers: [], draft: '', files: [],
  messages: [
    { role: 'assistant', text: '这是 2026 年 11 月 24 日 Interface Agent 的成功调用存档，使用已解析的三段文献直接提问。当前页面展示保存结果，不会重新调用模型。右侧结构和候选材料由原回答经人工核对后整理；不是后端已经提供的结构化接口。\n\n第二套方案将 ITO 的表面处理机制类比到 NiOx，尚未验证；原回答中的相关厚度和性能数值不作为 NiOx 方案参数。' },
    { role: 'user', text: result.question },
    { role: 'assistant', text: result.answer }
  ],
  subagents: [{ id: 'interface', state: 'done', messages: [{ role: 'request', text: result.question }, { role: 'assistant', text: result.answer }] }],
  researchProcess: { composition: [], interfaces: objects, evidence, outputs: [] }
};
fs.writeFileSync(path.join(root, 'assets/case-data/interface-run.js'), '// Saved real InterfaceAgent output; reviewed prose annotations, no live backend calls.\nwindow.PVKInterfaceRun = ' + JSON.stringify(session, null, 2) + ';\n');
console.log(`Imported complete ${result.model} answer and ${passages.length} actual input passages.`);
