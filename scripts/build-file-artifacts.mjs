import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = path.join(root, 'tmp/file-formats');
await fs.mkdir(temp, { recursive: true });
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const name of ['complete-case.js', 'case-data/composition-run.js', 'case-data/sam-records.js', 'device-design-demo.js', 'device-demo-dialogue.js', 'demo-cases.js', 'research-demo-dialogues.js', 'layer-composition.js']) {
  vm.runInContext(await fs.readFile(path.join(root, 'assets', name), 'utf8'), sandbox, { filename: name });
}
const { PVKDeviceDemo: demo, PVKDemoCases: catalog } = sandbox.window;
const scope = process.argv.find((arg) => arg.startsWith('--case='))?.slice(7);
vm.runInContext(await fs.readFile(path.join(root, 'assets/case-data/demo-files.js'), 'utf8'), sandbox);
const previous = sandbox.window.PVKDemoFiles;
let caseId = 'stability';
const records = new Map();
const add = (file) => records.set(file.name, { ...file, caseId, path: file.path || './assets/case-data/research-demo/' + file.name });
const tableName = (artifact) => artifact.filename || `${artifact.title}.xlsx`;
for (const script of catalog.cases) {
  caseId = script.id;
  for (const file of script.id === 'stability' ? demo.documents : script.documents || []) add(file);
  for (let turn = 1; turn <= script.steps.length; turn++) {
    const data = sandbox.window.PVKLayerComposition.mergeProcess(script.workbench(turn), catalog.history(script.id));
    for (const file of data.deliverables || []) add({ name: file.filename, text: file.content, columns: file.columns, rows: file.rows });
    for (const object of [...(data.composition || []), ...(data.interfaces || [])]) {
      for (const artifact of object.artifacts || []) {
        if (artifact.columns?.length && artifact.rows?.length) add({ name: tableName(artifact), text: artifact.content || '', columns: artifact.columns, rows: artifact.rows });
      }
    }
  }
}
const images = await Promise.all(sandbox.window.PVKCompositionRun.researchProcess.composition[0].artifacts.map(async (artifact) => ({ title: artifact.title, data: 'data:image/png;base64,' + (await fs.readFile(path.join(root, artifact.imagePath))).toString('base64') })));
const previews = {};
caseId = 'stability';
for (const turn of demo.reportTurns) {
  const report = demo.report(turn);
  previews[report.version] = demo.reportHTML(turn, images);
  add({ name: `器件设计报告-v${report.version}.pdf`, text: demo.reportMarkdown(turn), preview: previews[report.version], path: demo.root + `器件设计报告-v${report.version}.pdf` });
}
const all = [...records.values()];
const changed = all.filter((file) => (!scope || file.caseId === scope) && (file.preview || !previous[file.name] || previous[file.name].text !== file.text));
await fs.writeFile(path.join(temp, 'records.json'), JSON.stringify(changed));
const python = process.env.PVK_PYTHON || path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe');
const docs = spawnSync(python, [path.join(root, 'scripts/build-word-artifacts.py'), path.join(temp, 'records.json'), root], { encoding: 'utf8' });
if (docs.status !== 0) throw new Error(docs.stderr || docs.stdout);
console.log(docs.stdout.trim());
const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
try {
  const page = await browser.newPage();
  for (const file of changed) {
    const dest = path.join(root, file.path);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    if (file.name.endsWith('.pdf')) {
      const image = file.imagePath ? 'data:image/png;base64,' + (await fs.readFile(path.join(root, file.imagePath))).toString('base64') : null;
      const body = image ? `<h1>${escape(file.text)}</h1><img src="${image}" style="width:100%">` : `<h1>论文补充材料摘录</h1><p>${escape(file.text).replace(/\n/g, '<br>')}</p>`;
      await page.setContent(file.preview || `<html lang="zh-CN"><meta charset="utf-8"><style>body{font:12pt/1.8 'Microsoft YaHei',sans-serif;color:#1a1c1f}h1{font-size:20pt}p{overflow-wrap:anywhere}</style><body>${body}</body></html>`);
      await page.evaluate(() => document.fonts.ready);
      await page.pdf({ path: dest, format: 'A4', printBackground: true, margin: { top: '18mm', right: '16mm', bottom: '18mm', left: '16mm' } });
    } else if (file.name.endsWith('.xlsx')) {
      const workbook = file.columns ? Workbook.create() : await Workbook.fromCSV(file.text, { sheetName: '数据' });
      const sheet = file.columns ? workbook.worksheets.add('数据') : workbook.worksheets.getItemAt(0);
      if (file.columns) sheet.getRangeByIndexes(0, 0, file.rows.length + 1, file.columns.length).values = [file.columns, ...file.rows];
      const used = sheet.getUsedRange();
      // CSV import retains strings; convert only numeric source literals, preserving full precision.
      const values = used.values.map((row, index) => row.map((value) => index && typeof value === 'string' && /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(value) ? Number(value) : value));
      used.values = values;
      used.format.font.name = 'Microsoft YaHei';
      used.format.columnWidth = 24;
      used.format.rowHeight = 42;
      used.format.wrapText = true;
      used.format.verticalAlignment = 'center';
      sheet.getRangeByIndexes(0, 0, 1, values[0].length).format.fill = '#E8F2EC';
      sheet.getRangeByIndexes(0, 0, 1, values[0].length).format.font.bold = true;
      sheet.freezePanes.freezeRows(1);
      workbook.recalculate();
      const inspection = await workbook.inspect({ kind: 'match', searchTerm: '#REF!|#DIV/0!|#VALUE!|#NAME\\?', options: { useRegex: true, maxResults: 10 }, maxChars: 1000 });
      if (/"cell"/.test(inspection.ndjson)) throw new Error(inspection.ndjson);
      const preview = await workbook.render({ sheetName: '数据', range: `A1:${String.fromCharCode(64 + values[0].length)}${Math.min(values.length, 7)}`, scale: 1, format: 'png' });
      await fs.writeFile(path.join(temp, file.name + '.png'), new Uint8Array(await preview.arrayBuffer()));
      await (await SpreadsheetFile.exportXlsx(workbook)).save(dest);
      await fs.rm(dest + '.inspect.ndjson', { force: true });
    }
  }
} finally { await browser.close(); }
const files = {};
const renames = {};
const mime = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
for (const file of all) {
  const ext = file.name.split('.').pop();
  if (!mime[ext]) throw new Error('Unsupported demo file: ' + file.name);
  const bytes = await fs.readFile(path.join(root, file.path));
  files[file.name] = { path: file.path, mime: mime[ext], base64: bytes.toString('base64'), size: bytes.length, text: file.text };
  if (ext === 'xlsx') renames[file.name.replace(/\.xlsx$/, '.csv')] = file.name;
  if (ext === 'docx') { renames[file.name.replace(/\.docx$/, '.json')] = file.name; renames[file.name.replace(/\.docx$/, '.md')] = file.name; }
  if (/^器件设计报告-v\d\.pdf$/.test(file.name)) for (const previous of ['html', 'md']) renames[file.name.replace(/\.pdf$/, '.' + previous)] = file.name;
}
renames['science_aef1620_sm_excerpts.txt'] = 'science_aef1620_sm_excerpts.pdf';
renames['stability_results.docx'] = '稳定性测试要求.docx';
await fs.writeFile(path.join(root, 'assets/case-data/demo-files.js'), '// Generated by scripts/build-file-artifacts.mjs.\nwindow.PVKDemoFiles = ' + JSON.stringify(files) + ';\nwindow.PVKDemoFileRenames = ' + JSON.stringify(renames) + ';\n');
await fs.writeFile(path.join(root, 'assets/case-data/device-demo/reports.js'), '// Internal report preview markup; downloadable reports are PDF files.\nwindow.PVKDeviceDemoReports = ' + JSON.stringify(previews) + ';\n');
// Retire only known generated chart PDFs, the superseded report and renamed protocol.
const retired = ['composition_fit_20261124T064854.pdf', 'composition_feature_20261124T064854.pdf', '器件设计报告-v2.pdf', 'stability_results.docx'];
for (const name of retired) {
  const file = previous[name];
  if (!file || records.has(name)) continue;
  const target = path.resolve(root, file.path);
  if (!['device-demo', 'research-demo'].some((folder) => path.dirname(target) === path.join(root, 'assets/case-data', folder))) throw new Error('Unexpected retired fixture path');
  await fs.mkdir(path.join(temp, 'retired'), { recursive: true });
  await fs.copyFile(target, path.join(temp, 'retired', name)).catch((error) => { if (error.code !== 'ENOENT') throw error; });
  await fs.rm(target, { force: true });
}
// Remove only obsolete, generated attachments from the two known fixture folders.
for (const folder of ['device-demo', 'research-demo']) {
  const directory = path.join(root, 'assets/case-data', folder);
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) if (entry.isFile() && /\.(txt|csv|json|md|html)$/.test(entry.name)) await fs.unlink(path.join(directory, entry.name));
}
console.log(`Updated ${changed.length} fixtures; catalog contains ${all.length} real PDF/Word/Excel attachments and one main-Agent report.`);
