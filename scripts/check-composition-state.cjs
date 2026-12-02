// Exercise the shipped renderers and session API without launching a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const plain = (value) => JSON.parse(JSON.stringify(value));
const nodes = new Map(), handlers = new Map(), storage = new Map();
const notices = [], submissions = [];
let editorParts = [{ text: '保留研究草稿 ' }, { cat: 'file', id: 'input.csv', text: 'input.csv' }];
const document = {
  activeElement: null,
  querySelector(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {
      innerHTML: '', value: '', dataset: { workbenchTab: 'composition' }, hidden: false,
      addEventListener() {}, dispatchEvent() {},
      focus() { document.activeElement = this; }
    });
    return nodes.get(selector);
  },
  querySelectorAll(selector) {
    if (selector !== '[data-composition-choice]') return [];
    return [...this.querySelector('#researchComposition').innerHTML.matchAll(/<select\b[^>]*data-composition-choice[^>]*>/g)].map(([html]) => ({
      dataset: { objectId: html.match(/data-object-id="([^"]*)"/)[1], candidateId: html.match(/data-candidate-id="([^"]*)"/)[1] },
      focus() { document.activeElement = this; }
    }));
  },
  addEventListener(name, handler) { handlers.set(name, [...(handlers.get(name) || []), handler]); },
  dispatchEvent(event) { for (const handler of handlers.get(event.type) || []) handler(event); return true; },
  body: { insertAdjacentHTML() {} }
};
const sandbox = {
  document, Event, CustomEvent: class extends Event { constructor(type, options = {}) { super(type, options); this.detail = options.detail; } }, setTimeout, clearTimeout,
  sessions: [
    { id: 'case-one', messages: [], layers: [], caseStudy: { cursor: 10 } },
    { id: 'ordinary', messages: [], layers: [] }
  ],
  selectedTask: 'case-one', layers: [], selectedId: null,
  homeFiles: [], storageWarned: false, demoCatalogVersion: 2, sessionStorageKey: 'pvk.conversations.v1',
  localStorage: { setItem(key, value) { storage.set(key, value); } },
  $: (selector) => document.querySelector(selector),
  toast: (message) => notices.push(message),
  setWorkbenchTab() {}, openWorkbench() {}, syncWorkbench() { sandbox.saveSessions(); }, addChatMessage: (message) => submissions.push(message),
  PVKDesignLibrary: { get: () => null, renderChart: () => '' },
  PVKInterfaceWorkbench: { render() {} },
  PVKConversationFlow: { progress() {} },
  PVKComposer: { get: () => ({
    parts: () => editorParts,
    restore(parts) { editorParts = plain(parts); document.querySelector('#chatInput').value = editorParts.map((part) => part.text).join(''); }
  }) }
};
sandbox.window = sandbox;
vm.createContext(sandbox);
const app = read('app.js');
const saveStart = app.indexOf('  function saveSessions() {');
const apiStart = app.indexOf('  window.PVKWorkbenchContext = {');
assert.ok(saveStart > 0 && apiStart > 0);
vm.runInContext(app.slice(saveStart, app.indexOf('  function setRoute(', saveStart)), sandbox);
vm.runInContext(app.slice(apiStart, app.indexOf("  $('.workbench-tabs').addEventListener", apiStart)), sandbox);
vm.runInContext(read('assets/complete-case.js'), sandbox);
vm.runInContext(read('assets/demo-cases.js'), sandbox);
vm.runInContext(read('assets/research-workbench.js'), sandbox);
const api = sandbox.PVKResearch;
const html = () => document.querySelector('#researchComposition').innerHTML;
// Scripted suggestions have no real quantitative output to show.
assert.match(html(), /暂无组分输出/);
assert.doesNotMatch(html(), /Cs8|候选配比|select|svg/);
vm.runInContext(read('assets/case-data/composition-run.js'), sandbox);
sandbox.selectedTask = 'ordinary';
api.update(plain(sandbox.PVKCompositionRun.researchProcess));
assert.match(html(), /全样本拟合散点图/);
assert.match(html(), /Cs 一维扫描图/);
assert.match(html(), /钙钛矿吸光层/);
assert.match(html(), /高斯过程回归（GPR）/);
assert.match(html(), /Cs · FA · MA · Other/);
assert.match(html(), /Cs · MA · Other/);
assert.match(html(), /稳定性（F_4）/);
assert.doesNotMatch(html(), /本次指定|未注明|比例处理|推荐配比|本次未给出|本次建模|组分构成/);
assert.equal((html().match(/<img /g) || []).length, 2);
assert.doesNotMatch(html(), /分析概况|结果可信度|原始输出与报告|候选配比选择|<svg|<select|<button/);
// A real future recommendation is shown literally; titles and values remain escaped.
api.update({composition: [{id: 'safe', constituents: ['Cs', '<script>'], recommendation: 'Cs 0.05 / FA 0.95',
  analysisResult: {model_used: 'random_forest', model_choice: 'gpr', features: ['Cs'], target: 'PCE'},
  artifacts: [{id: 'bad', imagePath: './assets/case-data/../../private.png', title: 'BAD_IMAGE'}]
}]});
assert.match(html(), /Cs 0.05 \/ FA 0.95/);
assert.match(html(), /随机森林/);
assert.doesNotMatch(html(), /请求模型|gpr/);
assert.match(html(), /&lt;script&gt;/);
assert.doesNotMatch(html(), /<script>|<img|BAD_IMAGE|本次指定/);
assert.equal(submissions.length, 0);
sandbox.selectedTask = 'case-one'; api.setContext();
assert.match(html(), /暂无组分输出/);
assert.doesNotMatch(html(), /Cs 0.05|随机森林/);
console.log('PASS: original images, material layer and actual model; diagnostic annotations removed; literal recommendation, escaping, path validation and conversation isolation.');
