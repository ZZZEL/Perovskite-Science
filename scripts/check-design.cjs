const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets/ree-design-manifest.json')));
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const stripComments = text => text.replace(/\/\*[\s\S]*?\*\//g, '');
for (const [name, expected] of Object.entries(manifest.files)) {
  const actual = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'assets', name))).digest('hex');
  assert.equal(actual, expected, name + ': shared REE assets are read-only; use sync-ree-design.cjs');
}
const reference = process.env.REE_SCIENCE_ROOT || path.resolve(root, '../../稀土/REE-Science');
if (fs.existsSync(reference)) execFileSync(process.execPath, [path.join(__dirname, 'sync-ree-design.cjs'), '--check', '--source', reference], { stdio: 'inherit' });
const tokens = new Set([...stripComments(read('assets/design-tokens.css')).matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
const viewportName='assets/viewport-tokens.css';
execFileSync(process.execPath,[path.join(__dirname,'build-viewport-tokens.cjs'),'--check'],{stdio:'inherit'});
for(const [,token] of stripComments(read(viewportName)).matchAll(/(--[\w-]+)\s*:/g))tokens.add(token);
const viewport=JSON.parse(read('assets/viewport-tokens.json')).viewport;
const viewportLarge=`(width > ${viewport.small.max}px)`;
const viewportSmall=`(width <= ${viewport.small.max}px)`;
assert.deepEqual([...stripComments(read('assets/experiment-platform.css')).matchAll(/@media\s*([^{}]+)\{/g)].map(m=>m[1].trim()),[viewportSmall], 'Experiment layout uses only the shared small viewport tier');
assert.match(read('assets/experiment-platform.css'), /--xp-rail-width:\s*var\(--layout-experiment-rail-width\)/, 'Fixed rail uses the shared viewport token');
assert.doesNotMatch(read('assets/experiment-platform.js'), /sidebarCollapsed|setSidebar/, 'Fixed rail must not have a collapsed state');
for(const entry of ['index.html','experiments.html']){
 assert.ok(read(entry).includes('assets/viewport-tokens.css'), entry+' loads shared viewport CSS');
 assert.ok(read(entry).includes('assets/viewport-tokens.js'), entry+' loads shared viewport JS');
}

const layoutName = 'assets/conversation-layout.css';
const layout = stripComments(read(layoutName));
const layoutTokens = [...layout.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+)/g)];
assert.deepEqual(layoutTokens.map(m => [m[1], m[2].trim()]), [['--pvk-chat-max-width', '48rem']], 'Keep one project reading-width token');
tokens.add('--pvk-chat-max-width');
const workbenchLayoutName = 'assets/workbench-layout.css';
const workbenchLayout = stripComments(read(workbenchLayoutName));
const workbenchTokens = [...workbenchLayout.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+)/g)].map(m => [m[1], m[2].trim()]);
assert.deepEqual(workbenchTokens, [
  ['--workbench-width-default', 'var(--layout-workbench-width-default)'], ['--workbench-width-min', 'var(--layout-workbench-width-min)'],
  ['--pvk-agent-width-min', '400px'],
  ['--workbench-tab-height', 'var(--control-compact)'],
  ['--workbench-header-height', 'calc(var(--workbench-tab-height) + var(--space-1) * 2 + var(--tabbar-divider-width))']
], 'Keep the user-authorized two-scale workbench geometry in its adapter');
assert.deepEqual([...workbenchLayout.matchAll(/@media\s*([^{}]+)\{/g)].map(match => match[1].trim()), ['(hover: none)', '(prefers-reduced-motion: reduce)']);
workbenchTokens.forEach(([token]) => tokens.add(token));
const composerName = 'assets/composer.css';
const composer = stripComments(read(composerName));
const composerRoles = new Map([
  ['--composer-toolbar-height', 'var(--control-compact)'],
  ['--pvk-composer-shadow', '0 0 0 1px color-mix(in srgb, var(--reference-ink) 4%, transparent), 0 2px 8px 0 color-mix(in srgb, var(--reference-ink) 4%, transparent), 0 4px 80px 8px color-mix(in srgb, var(--reference-ink) 2.5%, transparent)']
]);
assert.deepEqual(new Map([...composer.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)].map(m => [m[1], m[2].trim().replace(/\s+/g, ' ')])), composerRoles,
  'Only the user-authorized composer geometry and elevation may differ; buttons inherit shared theme roles');
for (const [, selectors, declarations] of composer.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  if (/--[\w-]+\s*:/.test(declarations)) assert.equal(selectors.trim(), declarations.includes('--composer-toolbar-height:') ? '.composer, .subagent-composer-panel' : '.composer', 'Compact geometry is shared only with the same demonstration component');
}
tokens.add('--pvk-composer-shadow');
const themeName = 'assets/pvk-theme.css';
const theme = stripComments(read(themeName));
assert.match(theme, /^\s*:root\s*\{[^{}]+\}\s*$/s, 'Primary adaptation contains root tokens only');
const primaryRoles = new Map([
  ['--primary', '#1b9857'],
  ['--reference-blue-action', 'var(--primary)'],
  ['--reference-blue-accent', 'var(--primary)'],
  ['--reference-blue-action-hover', 'color-mix(in srgb, var(--primary) 80%, black)'],
  ['--reference-blue-action-active', 'color-mix(in srgb, var(--primary) 60%, black)'],
  ['--reference-blue-link', 'var(--primary)'],
  ['--reference-blue-link-hover', 'var(--reference-blue-action-hover)'],
  ['--reference-blue-soft', 'color-mix(in srgb, var(--primary) 8%, white)'],
  ['--reference-blue-100', 'color-mix(in srgb, var(--primary) 20%, white)'],
  ['--reference-blue-200', 'color-mix(in srgb, var(--primary) 50%, white)'],
  ['--pvk-agent-data', '#3976be'],
  ['--pvk-agent-composition', '#8460b6'],
  ['--pvk-agent-interface', '#a66b21']
]);
assert.deepEqual(new Map([...theme.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)].map(m => [m[1], m[2].trim()])), primaryRoles,
  'Only replace primary-related blue states and add the three user-requested agent identities; preserve semantic, neutral and file-format colors');
primaryRoles.forEach((value, role) => tokens.add(role));
// Device colors are a domain palette, independent of application status colors.
const layerColorName = 'assets/layer-colors.css';
const layerColors = stripComments(read(layerColorName));
const layerIds = ['metal', 'electron', 'perovskite', 'hole', 'transparent', 'other'];
const layerRules = [...layerColors.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
assert.equal(layerRules.length, 7, 'One six-color palette and six category bindings');
assert.equal(layerRules[0][1].trim(), ':root');
assert.deepEqual([...layerRules[0][2].matchAll(/(--[\w-]+)\s*:\s*(#[a-f\d]{6});/g)].map(m => m[1]), layerIds.map(id => '--pvk-layer-' + id));
layerIds.forEach((id, index) => {
  assert.equal(layerRules[index + 1][1].trim(), `[data-layer-category="${id}"]`);
  assert.equal(layerRules[index + 1][2].trim(), `--pvk-layer-color: var(--pvk-layer-${id});`);
  tokens.add('--pvk-layer-' + id);
});
tokens.add('--pvk-layer-color');
const adaptationName = 'assets/codex-typography.css';
const adaptation = stripComments(read(adaptationName));
const localTokens = [...adaptation.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]);
const projectTypeRoles = ['sans', 'home-title', 'page', 'section', 'title', 'body', 'chat', 'composer', 'home-input', 'process', 'nav', 'control', 'table', 'table-heading', 'caption', 'label', 'code', 'code-label', 'data', 'metric', 'file-card'].map(role => '--pvk-font-' + role);
const typeAliases = ['display', 'home-brand', 'page', 'title', 'subtitle', 'body', 'prose', 'input', 'control', 'caption', 'label', 'code', 'code-label', 'code-block-body', 'data', 'metric', 'dialog-title', 'table-body', 'table-heading', 'sidebar-item', 'sidebar-brand', 'sidebar-title', 'sidebar-account', 'sidebar-meta', 'workbench-title', 'preview-body', 'card-featured', 'card-description', 'select', 'menu-item', 'pagination'].map(role => '--font-' + role);
assert.deepEqual(new Set(localTokens), new Set(['--sans', '--pvk-chat-text', '--pvk-chat-description', '--pvk-chat-thinking', ...projectTypeRoles, ...typeAliases]));
for (const role of typeAliases) assert.ok(tokens.has(role), 'Only adapt existing shared font roles: ' + role);
for (const [, role, value] of stripComments(read('assets/design-tokens.css')).matchAll(/(--font-[\w-]+)\s*:\s*([^;{}]+)/g)) {
  if (/\d+(?:px|rem|em)\b/.test(value)) assert.ok(typeAliases.includes(role), 'Every shared font with a fixed size must join the responsive typography system: ' + role);
}
assert.deepEqual([...adaptation.matchAll(/@media\s*([^{}]+)\{/g)].map(match => match[1].trim()), [viewportLarge], 'Exactly two font scales with an exclusive 1440px boundary');
assert.doesNotMatch(adaptation, /@container|clamp\(|!important/, 'No extra type scale or forced business overrides');
assert.match(adaptation, /--sans:\s*var\(--pvk-font-sans\)/);
localTokens.forEach(token => tokens.add(token));
const colorSelectors = new Set([
  '.view-home .case-card',
  '.composer .cmdbox .cmd-input',
  '.chat-stream .ans-text, .subagent-message-bubble .conversation-prose, .subagent-message-bubble p',
  '.chat-stream .ans-text :is(b, strong)',
  '.chat-stream .pc-head .pc-summary, .chat-stream .pstep .pstep-title, .chat-stream .pstep-sum, .chat-stream .psub-head, .chat-stream .psub-node .psub-tx',
  '.chat-stream .proc-card[data-phase="planning"] .pc-summary'
]);
for (const [, selectors, declarations] of adaptation.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const selector = selectors.trim().replace(/\s+/g, ' ');
  if (selector === ':root') continue;
  for (const [, property, value] of declarations.matchAll(/([\w-]+)\s*:\s*([^;]+)/g)) {
    assert.ok(['font', 'color', 'font-weight', 'font-variant-numeric', 'overflow-wrap', 'opacity'].includes(property), 'No geometry/skin in text adaptation: ' + property);
    if (property === 'color') assert.ok(colorSelectors.has(selector), 'Only change documented conversation text colors: ' + selector);
    if (property === 'opacity') assert.equal(value.trim(), '1');
    else if (property === 'font-variant-numeric') assert.equal(value.trim(), 'tabular-nums');
    else if (property === 'overflow-wrap') assert.equal(value.trim(), 'anywhere');
    else assert.match(value.trim(), /^(var\(--[\w-]+\)|inherit)$/);
  }
}
for (const [, role] of adaptation.matchAll(/var\((--[\w-]+)/g)) assert.ok(tokens.has(role), 'Undefined typography token ' + role);
const html = read('index.html');
// These are scoped measurements supplied by the fitting code, not design tokens.
const interfaceMeasurements = new Set(['--iw-card-width', '--iw-diagram-scale', '--iw-text-scale']);
for (const property of interfaceMeasurements) {
  assert.ok(read('assets/interface-workbench.js').includes(`style.setProperty('${property}'`), 'Runtime geometry must be supplied by structure fitting: ' + property);
}
assert.ok(html.includes(`./assets/style.css?v=${manifest.stylesheet}`), 'Use the canonical REE stylesheet entry and version');
assert.match(html, /assets\/viewport-tokens\.js[^\n]+\n\s*<link rel="stylesheet" href="\.\/assets\/workbench-layout\.css">/, 'Apply the workbench width after shared tokens');
assert.match(html, /assets\/workbench-layout\.css[^\n]+\n\s*<link rel="stylesheet" href="\.\/assets\/pvk-theme\.css\?v=20261125-1b9857">/, 'Apply primary states after project workbench sizing');
assert.equal([...html.matchAll(/href="\.\/([^"?]+\.css)(?:\?[^"\n]+)?"/g)].at(-1)[1], adaptationName, 'Apply the documented typography after business styles');
assert.doesNotMatch(html, /conversation-flow\.css/, 'Conversation appearance belongs to the REE design system');
for (const [, name] of html.matchAll(/href="\.\/([^"?]+\.css)(?:\?[^"\n]+)?"/g)) {
  if (name === 'assets/style.css' || name === adaptationName || name === themeName || name === workbenchLayoutName || name === layerColorName || name === viewportName) continue;
  const css = stripComments(read(name));
  if (name !== layoutName && name !== workbenchLayoutName && name !== composerName) assert.doesNotMatch(css, /--[\w-]+\s*:/, name + ': do not redefine shared design tokens');
  assert.doesNotMatch(css, /#[a-f\d]{3,8}\b|\b(?:rgb|hsl)a?\(/i, name + ': colors must consume REE roles');
  assert.doesNotMatch(css, /(?<![\w-])(?:font-size|line-height)\s*:/i, name + ': use a complete REE font role');
  for (const [, role] of css.matchAll(/var\((--[\w-]+)/g)) assert.ok(tokens.has(role) || role === '--panel-w'
    || name === 'assets/interface-workbench.css' && interfaceMeasurements.has(role), name + ': undefined REE token ' + role);
  for (const [, property, value] of css.matchAll(/(?<![\w-])(font|font-weight|font-family|letter-spacing|border-radius|box-shadow)\s*:\s*([^;{}]+)/g)) {
    const remainder = value.replace(/var\(--[\w-]+\)/g, '').replace(/\b(?:inherit|none|0|important)\b/g, '').replace(/[,!]/g, '').trim();
    assert.equal(remainder, '', `${name}: ${property} must consume REE roles: ${value}`);
  }
  for (const [, selectors, declarations] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/\.(?:proc-card|pc-head|pc-body|pc-summary|pstep[\w-]*|psub[\w-]*|ans-text|ans-bubble|chat-bubble-user)\b/.test(selectors)) {
      assert.doesNotMatch(declarations, /(?<![\w-])(?:font[\w-]*|line-height|color|background[\w-]*|padding[\w-]*|margin[\w-]*|gap|border[\w-]*|box-shadow|opacity|width|height)\s*:/,
        name + ': conversation anatomy belongs to REE: ' + selectors.trim());
    }
  }
}
const flow = read('assets/conversation-flow.js');
assert.match(flow, /window\.REEConversation\.process\(task\)/);
assert.match(flow, /window\.REEConversation\.answer\(text\)/);
assert.doesNotMatch(flow, /flow-spin|pc-hint|pstep-state|psub-state|pstep-heading/, 'Do not fork REE process-card markup');
console.log('PASS: synchronized REE assets; preserved primary/semantic colors; global typography roles with one 1440px boundary and no geometry overrides.');
