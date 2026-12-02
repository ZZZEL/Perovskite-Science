// Import only the saved diagnostic outputs; never read credentials or run a model.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.resolve(process.argv[2] || path.join(root, '../perovskite-agents_v207.12_Intern_S2_Colleague_Prompts/results/composition_standalone_20261124T064854'));
const read = (name) => fs.readFileSync(path.join(source, name), 'utf8').replace(/^\uFEFF/, '');
const result = JSON.parse(read('analysis_result.json'));
const meta = JSON.parse(read('test_metadata.json'));
const destination = path.join(root, 'assets/case-data/composition-run');
fs.mkdirSync(destination, { recursive: true });
const files = ['analysis_result.json', 'test_metadata.json', 'round1_fit.txt', 'round2_recommendation.txt', 'Composition单独测试结果.md', 'results/composition_fit_20261124T064854.csv', 'results/composition_feature_20261124T064854.csv', 'results/composition_fit_20261124T064854.png', 'results/composition_feature_20261124T064854.png'];
files.forEach((name) => fs.copyFileSync(path.join(source, name), path.join(destination, path.basename(name))));
const picture = (filename, id, title, imageAlt) => {
  const bytes = fs.readFileSync(path.join(destination, filename));
  return { id, title, imageAlt, role: 'image', imagePath: './assets/case-data/composition-run/' + filename, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};
const object = {
  id: 'composition-run-20261124', title: 'Cs 组分与稳定性',
  constituents: meta.input_features, recommendation: '',
  analysisResult: result, modelOrigin: meta.input_model ? 'specified' : null,
  artifacts: [
    picture('composition_fit_20261124T064854.png', 'fit-image', '全样本拟合散点图', '全部 15 条样本的真实值与预测值拟合散点图'),
    picture('composition_feature_20261124T064854.png', 'scan-image', 'Cs 一维扫描图', 'Cs 一维扫描原图，包含文献样本散点、模型曲线及程序标注的区间')
  ]
};
const session = {
  id: object.id, title: '组分分析 · 真实测试', demo: false, tab: 'composition', workbenchVersion: 4,
  layers: [], draft: '', files: [],
  messages: [{ role: 'assistant', text: '这是 2026 年 11 月 24 日的 Composition Agent 独立测试存档，展示已保存的真实输出，当前页面未发起新的模型请求。\n\n50 条文献记录经现有规则处理后，使用 15 条进行建模（训练 12 条，测试 3 条）。数值分析与绘图完成；测试集 R² 为 −1.032，MAE 为 0.381，暂不足以支持可靠的配比推荐。文字建议在 60 秒诊断时限内超时，未生成候选配方。\n\n右侧组分工作台展示组分构成、本次建模设置与两张真实输出原图。原有“100°C 稳定性优化”是另一条案例模拟，其 Cs8 推荐不属于本次测试结果。' }],
  researchProcess: { composition: [object], interfaces: [], evidence: [], outputs: [] }
};
fs.writeFileSync(path.join(root, 'assets/case-data/composition-run.js'), '// Saved real run, imported by scripts/import-composition-run.cjs. No live backend calls.\nwindow.PVKCompositionRun = ' + JSON.stringify(session, null, 2) + ';\n');
console.log(`Imported ${result.n_samples} records, ${files.length} source files.`);
