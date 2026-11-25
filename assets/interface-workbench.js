(function () {
  'use strict';
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const list = (value) => Array.isArray(value) ? value : [];
  const missing = '——';
  const states = new Map();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let hoveredPick = null, pressedPick = null, objectPointerInput = false;
  let inspectorTween, stackTween;
  let spotlightTween;
  const spotlight = { amount: 0 };
  const drivers = new Map();
  let host, objects = [], context = {}, state;
  const diagramResize = new ResizeObserver(fitDiagram);
  function fitDiagram() {
    const scene = host?.querySelector('.iw-scene');
    const diagram = scene?.querySelector('.iw-diagram');
    if (!diagram) return;
    const frame = diagram.parentElement;
    if (getComputedStyle(scene).display !== 'flex') {
      diagram.style.removeProperty('transform'); frame.style.removeProperty('width'); frame.style.removeProperty('height'); return;
    }
    const style = getComputedStyle(scene);
    const bounds = scene.getBoundingClientRect();
    const width = bounds.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const height = bounds.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    if (width <= 0 || height <= 0 || !diagram.offsetHeight) return;
    // The frame owns the fitted bounds; inner layer transforms remain free
    // to animate selection without changing layout or creating a scrollbar.
    const scale = Math.min(1, width / diagram.offsetWidth, height / diagram.offsetHeight);
    frame.style.width = `${diagram.offsetWidth * scale}px`;
    frame.style.height = `${diagram.offsetHeight * scale}px`;
    diagram.style.transform = `scale(${scale})`;
  }
  const current = () => objects.find((entry) => entry.id === state?.objectId);
  const selection = () => state.selections[state.objectId] || 'overview';
  const isComplete = (object) => object.scope === 'complete';
  const scopeLabel = (object) => isComplete(object) ? '完整结构' : '局部结构';
  const value = (input, fallback = missing) => input == null || typeof input === 'object' || !String(input).trim() || /^(未报告|未提供|未注明|未标注|不适用)$/.test(String(input).trim()) ? fallback : String(input);
  function roleFor(material) {
    if (/^NiO[xₓ]?$/i.test(material)) return '空穴传输层';
    if (/Perovskite|钙钛矿|^PVK$|^FA|^Cs/i.test(material)) return '吸光层';
    if (/PACz|PADBC|SAM|MeO-Ph|MeO-DPPACz/i.test(material)) return '界面修饰层';
    if (/^C[₆6][₀0]$|^SnO[₂2]$/.test(material)) return '电子传输层';
    return missing;
  }
  function layerInput(input, extra = {}) {
    return { ...(typeof input === 'string' ? { material: input } : input), ...extra };
  }
  // Legacy SAM annotations do not establish a separate physical layer. Preserve
  // them on the contact until the output explicitly identifies their form.
  function structureFor(object) {
    const modifications = [];
    let raw;
    if (Array.isArray(object.layers)) raw = object.layers.map((layer) => layerInput(layer));
    else {
      raw = object.lower ? [layerInput(object.lower, { role: object.lowerRole })] : [];
      list(object.inserts).forEach((input, i) => {
        const layer = layerInput(input);
        const role = layer.role || object.insertRoles?.[i];
        const form = layer.form || object.insertForms?.[i];
        const ambiguous = !form && (role?.includes('修饰') || /SAM/.test(layer.material || ''));
        if (form === 'surface' || form === 'unspecified' || ambiguous) {
          modifications.push({ ...layer, form: form || 'unspecified', contactIndex: Math.max(0, raw.length - 1) });
        } else raw.push({ ...layer, role: role || '界面插层', kind: 'interlayer' });
      });
      if (object.upper) raw.push(layerInput(object.upper, { role: object.upperRole }));
    }
    let number = 0;
    const layers = raw.filter((layer) => layer && typeof layer.material === 'string' && layer.material.trim()).map((layer, index) => ({
      ...layer, index, role: layer.role || roleFor(layer.material), number: layer.kind === 'substrate' ? null : ++number
    }));
    const contacts = layers.slice(0, -1).map((lower, index) => {
      const explicit = list(object.contacts).find((contact) => contact.index === index) || {};
      const entries = [...modifications.filter((item) => item.contactIndex === index), ...list(explicit.modifications)];
      // Historical treatment identifies a surface operation, not a new material.
      if (index === 0 && object.treatment) entries.push({ form: 'surface', name: object.treatment, side: 'lower' });
      return { ...explicit, index, lower, upper: layers[index + 1], modifications: entries };
    });
    return { layers, contacts, count: number, insertCount: layers.filter((layer) => layer.kind === 'interlayer').length,
      unresolvedCount: contacts.flatMap((contact) => contact.modifications).filter((item) => !item.form || item.form === 'unspecified').length };
  }
  function layerNumber(object, layer) {
    if (layer.number == null) return null;
    return Number.isInteger(layer.globalPosition) ? layer.globalPosition : Number.isInteger(object.startLayerNumber) ? object.startLayerNumber + layer.number - 1 : layer.number;
  }
  function defaultSelection(structure) {
    const layer = structure.layers.find((entry) => /吸光/.test(entry.role))
      || structure.layers.find((entry) => entry.kind !== 'substrate') || structure.layers[0];
    return layer ? `layer-${layer.index}` : 'overview';
  }
  function position(object, layer) {
    if (layer.kind === 'substrate') return '基底';
    return `第 ${layerNumber(object, layer)} 层`;
  }
  function thickness(layer) {
    if (value(layer.thickness) === missing && typeof layer.thickness !== 'object') return missing;
    if (typeof layer.thickness === 'object') return value(layer.thickness?.value) === missing ? missing : `${layer.thickness.value}${layer.thickness.unit ? ' ' + layer.thickness.unit : `（单位：${missing}）`}`;
    if (typeof layer.thickness === 'number') return `${layer.thickness}${layer.thicknessUnit ? ' ' + layer.thicknessUnit : `（单位：${missing}）`}`;
    return `${value(layer.thickness)}${layer.thicknessUnit ? ' ' + layer.thicknessUnit : ''}`;
  }
  function composition(layer) {
    if (typeof layer.composition === 'string') return value(layer.composition);
    return list(layer.composition).filter(Boolean).map((part) => typeof part === 'string' ? part : [part.name, part.ratio].filter((x) => x != null && x !== '').join('：')).filter(Boolean).join('；') || missing;
  }
  function properties(rows) {
    return `<dl class="iw-properties">${rows.map(([key, content]) => `<div><dt class="type-caption muted">${escape(key)}</dt><dd class="type-body">${escape(content)}</dd></div>`).join('')}</dl>`;
  }
  const formLabel = (form) => ({ surface: '表面修饰', interlayer: '独立插层', unspecified: '形式未明确' }[form] || '形式未明确');
  function modificationHTML(modification, contact) {
    const side = modification.side === 'upper' ? `${contact.upper.material} · 基底侧表面` : modification.side === 'lower' ? `${contact.lower.material} · 顶电极侧表面` : missing;
    return `<div class="iw-modification"><strong class="type-control">${escape(modification.name || modification.material || '表面修饰')}</strong>${properties([
      ['修饰形式', formLabel(modification.form)], ['修饰位置', side], ['修饰材料', value(modification.material)],
      ['材料组成', composition(modification)], ['组分比例', value(modification.ratio)], ['计量口径', value(modification.ratioBasis)],
      ['插层厚度', modification.form === 'surface' ? missing : thickness(modification)]
    ])}</div>`;
  }
  function inspectorHTML(object, structure) {
    const { layers, contacts, count, insertCount, unresolvedCount } = structure;
    const picked = selection();
    const index = Number(picked.split('-')[1]);
    let type, title, body;
    if (picked.startsWith('layer-') && layers[index]) {
      const layer = layers[index];
      type = layer.kind === 'interlayer' ? '独立插层' : layer.kind === 'substrate' ? '基底' : '材料层';
      title = layer.material;
      body = properties([
        ['材料', layer.material], ['功能', layer.role], ['层序位置', position(object, layer)], ['厚度', thickness(layer)],
        ['材料组成', composition(layer)], ['组分比例', value(layer.ratio)], ['计量口径', value(layer.ratioBasis)]
      ]);
    } else if (picked.startsWith('contact-') && contacts[index]) {
      const contact = contacts[index];
      type = '接触界面'; title = `${contact.lower.material}（基底侧） → ${contact.upper.material}（顶电极侧）`;
      const interlayer = contact.lower.kind === 'interlayer' ? contact.lower : contact.upper.kind === 'interlayer' ? contact.upper : null;
      body = properties([
        ['界面位置', `${position(object, contact.lower)}与${position(object, contact.upper)}之间`],
        ...(!contact.modifications.length && !interlayer ? [['修饰情况', contact.modified === false ? '明确未修饰' : missing]] : [])
      ]);
      if (interlayer) body += `<div class="iw-modification"><strong class="type-control">独立插层 · ${escape(interlayer.material)}</strong>${properties([['材料组成', composition(interlayer)], ['组分比例', value(interlayer.ratio)], ['计量口径', value(interlayer.ratioBasis)], ['插层厚度', thickness(interlayer)]])}</div>`;
      body += contact.modifications.map((modification) => modificationHTML(modification, contact)).join('');
    } else {
      type = '结构概览'; title = object.title || scopeLabel(object);
      body = properties([
        ['材料层数', `${unresolvedCount ? '已明确 ' : ''}${count} 层${insertCount ? `，其中独立插层 ${insertCount} 层` : ''}`], ['排列方向', '基底侧 → 顶电极侧'],
        ['材料层序', layers.map((layer) => layer.material).join(' → ') || '尚未明确'], ['接触界面', `${contacts.length} 处`]
      ]);
    }
    const action = picked.startsWith('layer-') && layers[index] ? `<footer class="iw-inspector-actions"><button type="button" class="btn btn-primary" data-iw-analyze-composition${context.busy ? ' disabled' : ''}>分析组分</button></footer>` : '';
    return `<section class="panel-surface iw-inspector" aria-label="选中对象信息"><div class="iw-card-head"><span class="type-caption muted">${type}</span></div><h3 class="type-title">${escape(title)}</h3><div class="iw-inspector-content">${body}</div>${action}</section>`;
  }
  function slabHTML(index, topSurface, bottomSurface) {
    const id = `iw-slab-${index}`;
    return `<svg class="iw-slab" viewBox="0 0 400 84" preserveAspectRatio="none" aria-hidden="true"><defs>
      <linearGradient id="${id}-face" x2="0.2" y2="1"><stop class="iw-face-start"/><stop class="iw-face-end" offset="1"/></linearGradient>
      <linearGradient id="${id}-top" x2="0.6" y2="1"><stop class="iw-top-start"/><stop class="iw-top-end" offset="1"/></linearGradient>
      <linearGradient id="${id}-side" x2="0.8" y2="1"><stop class="iw-side-start"/><stop class="iw-side-end" offset="1"/></linearGradient>
      <radialGradient id="${id}-light"><stop class="iw-light-start"/><stop class="iw-light-end" offset="1"/></radialGradient>
      <clipPath id="${id}-front-clip"><rect x="3" y="22" width="354" height="59"/></clipPath>
      </defs><path class="iw-slab-top iw-selection-outline" fill="url(#${id}-top)" d="M3 22 43 3H397L357 22Z"/><path class="iw-slab-side iw-selection-outline" fill="url(#${id}-side)" d="m357 22 40-19v58l-40 20Z"/><path class="iw-slab-front iw-selection-outline" fill="url(#${id}-face)" d="M3 22H357V81H3Z"/><g clip-path="url(#${id}-front-clip)"><ellipse class="iw-slab-light" cx="178" cy="48" rx="135" ry="62" fill="url(#${id}-light)"/></g><path class="iw-slab-highlight" d="M4 23H356L396 4"/>${topSurface ? '<path class="iw-surface-band" d="M3 22H357L397 3"/>' : ''}${bottomSurface ? '<path class="iw-surface-band" d="M3 78H357L397 59"/>' : ''}</svg>`;
  }
  function contactSheetHTML(index) {
    const id = `iw-sheet-${index}`;
    const plane = 'M3 19 60 -8H454L397 19Z';
    return `<svg class="iw-contact-sheet" style="z-index: ${index * 2 + 3}" viewBox="0 -8 400 29" preserveAspectRatio="none" aria-hidden="true"><defs>
      <linearGradient id="${id}-face" x1="0" y1="0" x2="0.6" y2="1"><stop class="iw-sheet-start"/><stop class="iw-sheet-end" offset="1"/></linearGradient>
      <linearGradient id="${id}-sheen" x1="0" y1="0" x2="0.5" y2="1"><stop class="iw-light-start"/><stop class="iw-light-end" offset="1"/></linearGradient>
      </defs><path class="iw-contact-plane iw-selection-outline" fill="url(#${id}-face)" d="${plane}"/><path class="iw-contact-edge iw-selection-outline" d="M3 19H397V21H3Z"/><path class="iw-contact-edge iw-selection-outline" d="M397 19 454 -8V-6L397 21Z"/><path class="iw-contact-sheen" fill="url(#${id}-sheen)" d="${plane}"/><path class="iw-contact-highlight" d="M4 19H397L453 -7"/></svg>`;
  }
  function diagramHTML(object, structure) {
    const picked = selection();
    return `<div class="iw-fit"><figure class="iw-diagram"><div class="iw-stack" role="group" aria-label="${scopeLabel(object)}，顶电极侧在上，基底侧在下">${[...structure.layers].reverse().map((layer) => {
      const i = layer.index;
      const neighbor = picked === `contact-${i}` || picked === `contact-${i - 1}`;
      const contact = structure.contacts[i - 1];
      const topSurface = structure.contacts[i]?.modifications.some((m) => m.form === 'surface' && m.side === 'lower');
      const bottomSurface = contact?.modifications.some((m) => m.form === 'surface' && m.side === 'upper');
      const tone = layer.kind === 'interlayer' ? 'insert' : /吸光/.test(layer.role) ? 'absorber' : /传输/.test(layer.role) ? 'transport' : 'neutral';
      const modifications = contact?.modifications || [];
      const contactLabel = modifications.length ? modifications.map((m) => `${m.material || m.name || '修饰'} · ${formLabel(m.form)}`).join('；') : '接触界面';
      return `<button type="button" class="iw-layer iw-tone-${tone}${neighbor ? ' is-neighbor' : ''}" style="z-index: ${i * 2 + 2}" data-iw-pick="layer-${i}" aria-pressed="${picked === `layer-${i}`}" aria-controls="iwInspector" aria-label="${escape(position(object, layer))}，${escape(layer.material)}，${escape(layer.role)}${topSurface ? '，顶电极侧表面已修饰' : ''}${bottomSurface ? '，基底侧表面已修饰' : ''}"><span class="iw-layer-body">${slabHTML(i, topSurface, bottomSurface)}<span class="iw-layer-number type-code">${layer.number == null ? '—' : String(layerNumber(object, layer)).padStart(2, '0')}</span><span class="iw-layer-name"><strong class="type-control">${escape(layer.material)}</strong><span class="type-caption muted">${escape(layer.role)}</span></span></span></button>${contact ? `<button type="button" class="iw-contact${modifications.length ? ' has-modification' : ''}" data-iw-pick="contact-${i - 1}" aria-pressed="${picked === `contact-${i - 1}`}" aria-controls="iwInspector" aria-label="查看 ${escape(contact.lower.material)} 与 ${escape(contact.upper.material)} 之间的界面，${escape(contactLabel)}" title="${escape(contact.lower.material)} / ${escape(contact.upper.material)}${modifications.length ? ` · ${escape(contactLabel)}` : ''}">${contactSheetHTML(i - 1)}<span class="iw-contact-target" style="z-index: ${structure.layers.length * 2 + 1}" aria-hidden="true"></span></button>` : ''}`;
    }).join('')}</div></figure></div>`;
  }
  function artifactsHTML(object) {
    const artifacts = list(object.artifacts).filter((artifact) => ['literature', 'computed', 'experimental'].includes(artifact.sourceType));
    if (!artifacts.length) return '';
    return `<section class="panel-surface iw-data-card"><details><summary class="type-control">已有数据 · ${artifacts.length} 项</summary>${artifacts.map((artifact) => {
      const cols = list(artifact.columns), rows = list(artifact.rows);
      const downloadable = artifact.content != null || (cols.length && rows.length);
      return `<div class="research-artifact"><strong class="type-body">${escape(artifact.title)}</strong>${cols.length && rows.length ? `<div class="table-region" tabindex="0" role="region" aria-label="${escape(artifact.title)}"><table class="tbl tbl-compact"><thead><tr>${cols.map((col) => `<th scope="col">${escape(col)}</th>`).join('')}</tr></thead><tbody>${rows.filter(Array.isArray).map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}${downloadable ? `<button type="button" class="text-btn" data-research-action="download-artifact" data-domain="interface" data-object-id="${escape(object.id)}" data-artifact-id="${escape(artifact.id)}">下载数据</button>` : ''}</div>`;
    }).join('')}</details></section>`;
  }
  function researchDetailsHTML(object) {
    if (!object.showResearchDetails) return '';
    const table = (columns, rows, label) => `<div class="table-region" tabindex="0" role="region" aria-label="${escape(label)}"><table class="tbl tbl-compact"><thead><tr>${columns.map((column) => `<th scope="col">${escape(column)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const candidates = list(object.candidates);
    const observations = list(object.observations);
    const plans = list(object.artifacts).filter((artifact) => artifact.kind === 'experiment-plan');
    return (candidates.length ? `<section class="panel-surface iw-data-card"><h3 class="type-subtitle">候选与研究决策</h3>${table(['材料', '研究角色', '决策', '验证状态'], candidates.map((entry) => [entry.name, entry.purpose, entry.decision, entry.verification]), 'SAM 候选与决策')}</section>` : '')
      + (observations.length ? `<section class="panel-surface iw-data-card"><h3 class="type-subtitle">实验反馈 · 待复核</h3>${table(['对象', '观察项', '定性反馈', '数据缺口'], observations.map((entry) => [entry.object, entry.metric, entry.value, entry.verification]), 'SAM 定性反馈')}</section>` : '')
      + (plans.length ? `<section class="panel-surface iw-data-card"><h3 class="type-subtitle">验证计划</h3><p class="type-caption muted">待执行的实验安排</p>${plans.map((plan) => `<details><summary class="type-control">${escape(plan.title)}</summary>${table(plan.columns, plan.rows, plan.title)}<button type="button" class="text-btn" data-research-action="download-artifact" data-domain="interface" data-object-id="${escape(object.id)}" data-artifact-id="${escape(plan.id)}">下载验证矩阵</button></details>`).join('')}</section>` : '');
  }
  function cancelMotion() {
    spotlightTween?.kill(); spotlightTween = null; spotlight.amount = 0;
    inspectorTween?.kill(); stackTween?.kill();
    inspectorTween = stackTween = null;
    drivers.forEach((properties) => properties.forEach((driver) => driver.tween.kill()));
    drivers.clear();
    if (!host || !window.gsap) return;
    const targets = host.querySelectorAll('.iw-layer-body, .iw-slab, .iw-slab-light, .iw-contact-sheet, .iw-contact-sheen, .iw-inspector, .iw-stack');
    gsap.killTweensOf(targets);
    gsap.set(targets, { clearProps: 'transform,opacity,visibility' });
    hoveredPick = pressedPick = null;
  }
  function duration(role = '--motion-state') {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(role)) / 1000 || 0.15;
  }
  function drive(target, vars, immediate) {
    if (!target) return;
    if (immediate) {
      drivers.get(target)?.forEach((driver) => driver.tween.kill());
      drivers.delete(target);
      gsap.killTweensOf(target); gsap.set(target, vars);
      return;
    }
    if (!drivers.has(target)) drivers.set(target, new Map());
    const properties = drivers.get(target);
    // quickTo resets individual numeric properties; expand the compound scale
    // alias so both axes can be retargeted without snapping on repeated input.
    const numeric = { ...vars };
    if ('scale' in numeric) { numeric.scaleX = numeric.scaleY = numeric.scale; delete numeric.scale; }
    for (const [property, destination] of Object.entries(numeric)) {
      if (!properties.has(property)) properties.set(property, gsap.quickTo(target, property, { duration: duration(), ease: 'power3.out', overwrite: 'auto' }));
      properties.get(property)(destination);
    }
  }
  function resetPointer() {
    hoveredPick = pressedPick = null;
    syncHover();
  }
  function syncHover() {
    if (!host || !window.gsap) return;
    host.querySelectorAll('[data-iw-pick]').forEach((button) => {
      const hover = hoveredPick === button.getAttribute('data-iw-pick');
      button.classList.toggle('is-hovered', hover);
      pose(button);
    });
  }
  // Selection owns the persistent separation. Hover only brightens the preview;
  // stationary buttons and contact targets keep picking independent of motion.
  function pose(button, immediate = false) {
    if (!window.gsap) return;
    const key = button.getAttribute('data-iw-pick');
    const down = pressedPick === key;
    const body = button.querySelector('.iw-layer-body');
    const target = body || button.querySelector('.iw-contact-sheet');
    const instant = immediate || reduce.matches;
    const buttons = [...host.querySelectorAll('[data-iw-pick]')];
    const selected = buttons.findIndex((entry) => entry.getAttribute('aria-pressed') === 'true');
    const preview = buttons.findIndex((entry) => entry.getAttribute('data-iw-pick') === hoveredPick);
    const active = preview >= 0 ? preview : selected;
    const index = buttons.indexOf(button);
    const gap = active < 0 ? 0 : buttons[active].classList.contains('iw-contact') ? 16 : 12;
    const y = reduce.matches || active < 0 || index === active ? 0 : index < active ? -gap : gap;
    drive(target, { x: 0, y, scale: reduce.matches ? 1 : down ? 0.985 : 1 }, instant);
  }
  function syncSelection(keyboard = false) {
    const picked = selection();
    host.querySelectorAll('[data-iw-pick]').forEach((button) => {
      const key = button.getAttribute('data-iw-pick');
      button.setAttribute('aria-pressed', String(key === picked));
      if (button.classList.contains('iw-layer')) {
        const i = Number(key.split('-')[1]);
        button.classList.toggle('is-neighbor', picked === `contact-${i}` || picked === `contact-${i - 1}`);
      }
    });
    host.querySelectorAll('[data-iw-pick]').forEach((button) => pose(button, keyboard));
    paintSpotlight();
  }
  function paintSpotlight() {
    if (!host || !window.gsap) return;
    host.querySelectorAll('[data-iw-pick]').forEach((button) => {
      const graphic = button.querySelector('.iw-slab, .iw-contact-sheet');
      if (graphic) gsap.set(graphic, { opacity: button.getAttribute('aria-pressed') === 'true' ? 1 : 1 - spotlight.amount * 0.45 });
    });
  }
  function flashSpotlight(keyboard) {
    spotlightTween?.kill();
    if (keyboard || reduce.matches || !window.gsap) {
      spotlight.amount = 0; paintSpotlight(); return;
    }
    // A brief dip helps locate the new selection, then restores every layer.
    // Retarget from the current amount when selections arrive mid-transition.
    spotlightTween = gsap.timeline({ onUpdate: paintSpotlight });
    spotlightTween.to(spotlight, { amount: 1, duration: duration() / 2, ease: 'power3.out' })
      .to(spotlight, { amount: 0, duration: duration('--motion-dialog'), ease: 'power3.out' });
  }
  function draw(focusKey) {
    const object = current();
    if (!object) return;
    const structure = structureFor(object);
    if (!state.selections[object.id]) state.selections[object.id] = defaultSelection(structure);
    const [kind, index] = selection().split('-');
    if ((kind === 'layer' && !structure.layers[Number(index)]) || (kind === 'contact' && !structure.contacts[Number(index)])) state.selections[object.id] = defaultSelection(structure);
    host.innerHTML = `<article class="iw-workspace research-object" data-research-object="${escape(object.id)}" data-domain="interface" tabindex="-1">
      <section class="panel-surface iw-structure" aria-label="${escape(object.title || scopeLabel(object))}">
        <div class="iw-layout"><div class="iw-scene">${structure.layers.length ? diagramHTML(object, structure) : '<p class="type-body muted iw-empty">尚未明确材料层，暂无可视化结构。</p>'}</div><div class="iw-details">${objects.length > 1 ? `<div class="iw-object-control"><select class="ui-input iw-object-select" id="iwObjectSelect" data-iw-object-select aria-label="选择界面示例">${objects.map((entry, i) => `<option value="${escape(entry.id)}"${entry.id === object.id ? ' selected' : ''}>${escape(entry.title || `界面示例 ${i + 1}`)}</option>`).join('')}</select><svg class="iw-select-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>` : ''}<div id="iwInspector" aria-live="polite" aria-atomic="true">${inspectorHTML(object, structure)}</div></div></div>
      </section>
    </article>`;
    syncSelection(true);
    diagramResize.disconnect();
    diagramResize.observe(host.querySelector('.iw-scene'));
    const diagram = host.querySelector('.iw-diagram');
    if (diagram) diagramResize.observe(diagram);
    fitDiagram();
    if (focusKey) [...host.querySelectorAll('button, select')].find((el) => el.getAttribute(focusKey.name) === focusKey.value)?.focus({ preventScroll: true });
  }
  function motion(keyboard, objectChanged = false) {
    if (keyboard || reduce.matches || !window.gsap || !host?.offsetParent) return;
    inspectorTween = gsap.fromTo(host.querySelector('.iw-inspector'), { autoAlpha: 0.55, y: 5 }, { autoAlpha: 1, y: 0, duration: duration(objectChanged ? '--motion-dialog' : '--motion-state'), ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity,visibility' });
    if (objectChanged) stackTween = gsap.fromTo(host.querySelector('.iw-stack'), { autoAlpha: 0.5, y: 8 }, { autoAlpha: 1, y: 0, duration: duration('--motion-dialog'), ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity,visibility' });
  }
  function chooseObject(id, keyboard = true) {
    if (!state || !objects.some((entry) => entry.id === id)) return;
    cancelMotion(); state.objectId = id;
    delete state.selections[id];
    draw({ name: 'id', value: 'iwObjectSelect' }); motion(keyboard, true); flashSpotlight(keyboard);
  }
  document.addEventListener('pointerdown', (event) => {
    if (host?.contains(event.target) && event.target.matches('[data-iw-object-select]')) objectPointerInput = true;
    const button = event.target.closest('[data-iw-pick]');
    if (!button || !host?.contains(button) || event.button !== 0) return;
    pressedPick = button.getAttribute('data-iw-pick'); pose(button);
  });
  function releasePress() {
    if (!pressedPick || !host) return;
    const button = [...host.querySelectorAll('[data-iw-pick]')].find((entry) => entry.getAttribute('data-iw-pick') === pressedPick);
    pressedPick = null;
    if (button) pose(button);
  }
  document.addEventListener('pointerup', releasePress);
  document.addEventListener('pointercancel', releasePress);
  for (const name of ['pointerover', 'pointerout']) document.addEventListener(name, (event) => {
    if (event.pointerType === 'touch') return;
    const button = event.target.closest('[data-iw-pick]');
    if (!button || !host?.contains(button) || button.contains(event.relatedTarget)) return;
    hoveredPick = name === 'pointerover' ? button.getAttribute('data-iw-pick') : null;
    syncHover();
  });
  document.addEventListener('pointerout', (event) => {
    const stack = event.target.closest('.iw-stack');
    if (stack && host?.contains(stack) && !stack.contains(event.relatedTarget)) resetPointer();
  });
  document.addEventListener('change', (event) => {
    if (event.target.matches('[data-iw-object-select]') && host?.contains(event.target)) {
      chooseObject(event.target.value, !objectPointerInput); objectPointerInput = false;
    }
  });
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-iw-analyze-composition]') && host?.contains(event.target)) {
      const object = current();
      const structure = structureFor(object);
      const index = Number(selection().split('-')[1]);
      if (!selection().startsWith('layer-') || !structure.layers[index]) return;
      window.PVKWorkbenchContext.analyzeLayerComposition({ objectId: object.id, objectTitle: object.title || scopeLabel(object), layerIndex: index, layer: structure.layers[index], sequence: structure.layers.map((layer) => layer.material) });
      return;
    }
    const target = event.target.closest('[data-iw-pick]');
    if (!target || !host?.contains(target)) return;
    const picked = target.getAttribute('data-iw-pick');
    const keyboard = event.detail === 0;
    if (keyboard) cancelMotion();
    if (picked === selection()) {
      if (keyboard) { syncSelection(true); target.focus({ preventScroll: true }); }
      return;
    }
    const oldInspector = host.querySelector('.iw-inspector');
    inspectorTween?.kill(); inspectorTween = null;
    if (window.gsap) gsap.killTweensOf(oldInspector);
    state.selections[state.objectId] = picked;
    syncSelection(keyboard);
    flashSpotlight(keyboard);
    host.querySelector('#iwInspector').innerHTML = inspectorHTML(current(), structureFor(current()));
    target.focus({ preventScroll: true }); motion(keyboard);
  });
  document.addEventListener('keydown', (event) => {
    if (host?.contains(event.target) && event.target.matches('[data-iw-object-select]')) objectPointerInput = false;
    const button = event.target.closest('.iw-stack [data-iw-pick]');
    if (!button || !host?.contains(button) || !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    const buttons = [...host.querySelectorAll('.iw-stack [data-iw-pick]')];
    const index = buttons.indexOf(button);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
    event.preventDefault(); buttons[next].click();
  });
  function settleSelection() {
    cancelMotion();
    if (host && state && current()) syncSelection(true);
  }
  reduce.addEventListener('change', settleSelection);
  finePointer.addEventListener('change', settleSelection);
  document.addEventListener('visibilitychange', () => { if (document.hidden) settleSelection(); });
  window.PVKInterfaceWorkbench = {
    render(root, nextObjects, nextContext) {
      cancelMotion(); diagramResize.disconnect(); host = root; objects = list(nextObjects); context = nextContext || {};
      if (!objects.length) { host.innerHTML = '<p class="workbench-empty type-body muted">暂无界面输出</p>'; return; }
      if (!states.has(context.id)) states.set(context.id, { objectId: objects[0].id, selections: {} });
      state = states.get(context.id);
      if (!objects.some((entry) => entry.id === state.objectId)) state.objectId = objects[0].id;
      draw();
    },
    selectObject: (id) => chooseObject(id)
  };
})();
