const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const name of ['complete-case.js', 'case-data/composition-run.js', 'case-data/sam-records.js', 'device-design-demo.js', 'device-demo-dialogue.js', 'demo-cases.js', 'research-demo-dialogues.js', 'layer-composition.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'assets', name), 'utf8'), sandbox, { filename: name });
}
require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-file-artifacts.mjs'), ...process.argv.slice(2)], { stdio: 'inherit' });
const guidePath = path.join(root, '演示脚本.md');
const catalog = sandbox.window.PVKDemoCases;
fs.writeFileSync(guidePath, '# 三个完整 Demo 演示脚本\n\n首页卡片预填完整需求；发送后由 AI 自主执行多个任务。侧边栏仅预置三个完整历史，器件设计与研究产物由对话及工作台承接，不设置独立器件档案。对话及 RAG 为离线演示；组分原图回放真实存档，定性反馈与教学例子明确标注来源。\n\n' + catalog.cases.map((script) => '## ' + script.label + '：' + script.title + '\n\n共 ' + script.steps.length + ' 轮对话输入' + (script.requiresLayerComposition ? '，另有一次材料层按钮操作。' : '。') + '\n\n' + script.steps.map((step, index) => '### ' + (index + 1) + '. ' + step.title + '\n\n**用户**\n\n' + step.user + (step.files?.length ? '\n\n资料：' + step.files.join('、') : '') + '\n\n**AI**\n\n' + step.answer + (script.requiresLayerComposition && index === 0 ? '\n\n**工作台操作 · 从材料层发起组分分析**\n\n1. 打开“器件结构”，选中 FA₀.₉₂Cs₀.₀₈PbI₃ 吸光层。\n2. 点击右侧信息卡片底部“分析组分”；请求自动携带所选层的材料、功能、比例和完整层序。\n3. 左侧“智能体交互”展示组分智能体的两轮请求与回复，进行中禁用重复提交。\n4. 主 Agent 汇总完成后进入右侧“组分分析”Tab，展示该层的来源、实际数据、拟合指标和两张存档原图。\n5. 确认研究范围后，主 Agent 统一交付一份 PDF；输入整理、子 Agent 分析和定性反馈复核均不产生报告 PDF。' : '')).join('\n\n')).join('\n\n'));
console.log('Updated demo guide and one main-Agent PDF report, issued after complete composition research.');
