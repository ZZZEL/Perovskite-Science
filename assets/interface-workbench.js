(function () {
  'use strict';
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const list = (value) => Array.isArray(value) ? value : [];
  const missing = '';
  const states = new Map();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let hoveredPick = null, hoveredMaterial = null, pressedPick = null;
  let inspectorTween;
  const drivers = new Map();
  let host, activeObject, context = {}, state;
  let detailsMeasurement;
  const diagramResize = new ResizeObserver(fitDiagram);
  function fitDiagram() {
    fitLayout();
    fitScene(host?.querySelector('.iw-scene'));
  }
  function fitLayout() {
    const layout = host?.matches('.iw-layout') ? host : null;
    const details = layout?.querySelector('.iw-details');
    const diagram = layout?.querySelector('.iw-diagram');
    if (!details || !diagram || !layout.clientWidth || !layout.clientHeight) return;
    const width = layout.clientWidth;
    const height = layout.clientHeight;
    const slab = diagram.querySelector('.iw-slab');
    if (!slab) return;
    // Read face widths in native diagram coordinates, independently of fitting
    // and hover motion. The top face spans the complete front + side silhouette.
    const svgScale = slab.clientWidth / slab.viewBox.baseVal.width;
    const frontWidth = slab.querySelector('.iw-slab-front').getBBox().width * svgScale;
    const fullWidth = slab.querySelector('.iw-slab-top').getBBox().width * svgScale;
    const content = details.innerHTML;
    const font = getComputedStyle(details.querySelector('.recipe-material') || details).font;
    if (detailsMeasurement?.node !== details
      || detailsMeasurement.content !== content || detailsMeasurement.font !== font) {
      detailsMeasurement = { node: details, content, font, heights: new Map() };
    }
    const measureDetails = cardWidth => {
      if (detailsMeasurement.heights.has(cardWidth)) return detailsMeasurement.heights.get(cardWidth);
      // Measure at the actual silhouette width: wrapping is part of the height
      // budget. Keep the live layout still while finding a fitting arrangement.
      const probe = details.cloneNode(true);
      probe.removeAttribute('id');
      probe.querySelectorAll('[id], [aria-live]').forEach(node => {
        node.removeAttribute('id'); node.removeAttribute('aria-live');
      });
      probe.inert = true;
      probe.style.cssText = `position:fixed;left:0;top:0;width:${cardWidth}px;--iw-card-width:100%;height:auto;max-height:none;visibility:hidden;pointer-events:none;font:${getComputedStyle(details).font};`;
      document.body.append(probe);
      try {
        const measuredHeight = probe.getBoundingClientRect().height;
        if (detailsMeasurement.heights.size >= 64) detailsMeasurement.heights.clear();
        detailsMeasurement.heights.set(cardWidth, measuredHeight);
        return measuredHeight;
      } finally { probe.remove(); }
    };
    const gap = parseFloat(getComputedStyle(layout).rowGap) || 0;
    const maxScale = width / diagram.offsetWidth;
    const minScale = Math.min(.75, maxScale);
    let scale = maxScale;
    let stacked = false;
    // Start at the widest possible card, then reduce the diagram to the height
    // left by that card. Starting from above converges without resize feedback
    // when narrower widths add lines to the material information.
    for (let attempt = 0; attempt < 24; attempt++) {
      const cardHeight = measureDetails(fullWidth * scale);
      const nextScale = Math.min(maxScale, (height - cardHeight - gap) / diagram.offsetHeight);
      if (nextScale < minScale) break;
      if (nextScale >= scale - .00001) { stacked = true; break; }
      scale = nextScale;
    }
    const mode = stacked ? 'stacked' : 'side-by-side';
    if (layout.dataset.iwLayout !== mode) layout.dataset.iwLayout = mode;
    if (!stacked) {
      const scene = layout.querySelector('.iw-scene').getBoundingClientRect();
      scale = Math.min(scene.width / diagram.offsetWidth, scene.height / diagram.offsetHeight);
    }
    details.style.setProperty('--iw-card-width', `${(stacked ? fullWidth : frontWidth) * scale}px`);
  }
  function fitScene(scene) {
    const diagram = scene?.querySelector('.iw-diagram');
    if (!diagram) return;
    const style = getComputedStyle(scene);
    const bounds = scene.getBoundingClientRect();
    const width = bounds.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const height = bounds.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    if (width <= 0 || height <= 0 || !diagram.offsetHeight) return;
    // Fit directly inside the viewport, without an extra sizing wrapper or
    // a downscale-only cap. Layer motion remains independent of this transform.
    const scale = Math.min(width / diagram.offsetWidth, height / diagram.offsetHeight);
    // Fit the cuboids while keeping labels at their unscaled product font roles.
    diagram.style.setProperty('--iw-diagram-scale', scale);
    diagram.style.setProperty('--iw-text-scale', 1 / scale);
    diagram.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }
  const current = () => activeObject;
  const selection = () => state.selections[activeObject.id] || 'overview';
  const isComplete = (object) => object.scope === 'complete';
  const scopeLabel = (object) => isComplete(object) ? '完整结构' : '局部结构';
  const value = (input, fallback = missing) => input == null || typeof input === 'object' || !String(input).trim() || /^(未报告|未提供|未注明|未标注|不适用|[-—–]+)$/.test(String(input).trim()) ? fallback : String(input);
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
  function structureFor(object) {
    let raw;
    if (Array.isArray(object.layers)) raw = object.layers.map((layer) => layerInput(layer));
    else {
      raw = object.lower ? [layerInput(object.lower, { role: object.lowerRole })] : [];
      list(object.inserts).forEach((input, i) => {
        const layer = layerInput(input);
        const role = layer.role || object.insertRoles?.[i];
        const form = layer.form || object.insertForms?.[i];
        // A surface treatment or ambiguous annotation is not a material slab.
        if (form === 'surface' || form === 'unspecified' || !form && (role?.includes('修饰') || /SAM/.test(layer.material || ''))) return;
        raw.push({ ...layer, role: role || '界面插层', kind: 'interlayer' });
      });
      if (object.upper) raw.push(layerInput(object.upper, { role: object.upperRole }));
    }
    let number = 0;
    const layers = raw.filter((layer) => layer && typeof layer.material === 'string' && layer.material.trim()).map((layer, index) => ({
      ...layer, index, role: layer.role || roleFor(layer.material), number: layer.kind === 'substrate' ? null : ++number
    }));
    return { layers, count: number };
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
    if (typeof layer.thickness === 'object') return value(layer.thickness?.value) === missing ? missing : `${layer.thickness.value}${layer.thickness.unit ? ' ' + layer.thickness.unit : ''}`;
    if (typeof layer.thickness === 'number') return `${layer.thickness}${layer.thicknessUnit ? ' ' + layer.thicknessUnit : ''}`;
    return `${value(layer.thickness)}${layer.thicknessUnit ? ' ' + layer.thicknessUnit : ''}`;
  }
  function composition(layer) {
    if (typeof layer.composition === 'string') return value(layer.composition);
    return list(layer.composition).filter(Boolean).map((part) => typeof part === 'string' ? part : [part.name, part.ratio].filter((x) => x != null && x !== '').join('：')).filter(Boolean).join('；') || missing;
  }
  function thicknessClass(layer) {
    const raw = typeof layer.thickness === 'object' ? layer.thickness?.value : layer.thickness;
    const match = String(raw ?? '').trim().match(/^(\d+(?:\.\d+)?)\s*(nm|μm|µm|um|mm|pm)?$/i);
    const unit = (typeof layer.thickness === 'object' ? layer.thickness?.unit : layer.thicknessUnit) || match?.[2];
    const factor = { nm: 1, 'μm': 1000, 'µm': 1000, um: 1000, mm: 1000000, pm: 0.001 }[String(unit || '').toLowerCase()];
    if (match && factor) {
      const nm = Number(match[1]) * factor;
      return nm <= 10 ? 'thin' : 'thick';
    }
    // Qualitative display classes do not assign a numerical thickness.
    if (layer.kind === 'interlayer' || /SAM|PACz|修饰|界面处理/i.test(layer.role + ' ' + layer.material)) return 'thin';
    return 'thick';
  }
  function properties(rows) {
    return `<dl class="iw-properties recipe-layers">${rows.map(([key, content]) => `<div><dt class="recipe-role">${escape(key)}</dt><dd class="recipe-material">${escape(content)}</dd></div>`).join('')}</dl>`;
  }
  function inspectorHTML(object, structure) {
    const { layers, count } = structure;
    const index = Number(selection().split('-')[1]);
    const layer = layers[index];
    const type = layer?.kind === 'interlayer' ? '材料薄层' : layer?.kind === 'substrate' ? '基底' : '材料层';
    const title = layer?.material || object.title || scopeLabel(object);
    const body = layer ? properties([
      ['材料', layer.material], ['层序位置', position(object, layer)], ['厚度', thickness(layer)],
      ['材料组成', composition(layer)], ['组分比例', value(layer.ratio)]
    ]) : properties([['材料层数', `${count} 层`]]);
    const action = layer ? `<footer class="iw-inspector-actions"><button type="button" class="btn btn-sm" data-iw-analyze-composition${context.busy ? ' disabled' : ''}>分析组分</button></footer>` : '';
    return `<header class="iw-card-head"><h3 class="type-title">${escape(title)}</h3><span class="type-caption muted">${escape(layer?.role || type)}</span></header><div class="iw-inspector-content">${body}</div>${action}`;
  }
  function slabHTML(index, displayThickness, prefix = 'iw-slab') {
    const id = `${prefix}-${index}`;
    const ratio = displayThickness === 'thin' ? 0.5 : 1;
    const frontTop = 22, frontBottom = frontTop + 59 * ratio, height = frontBottom + 3;
    // Every cap has the same origin and depth vector. Only the vertical body
    // thickness changes; include the cap and equal 3px insets in both frames.
    const frontLeft = [3, frontTop], frontRight = [357, frontTop];
    const backLeft = [43, frontTop - 19], backRight = [397, frontTop - 19];
    const bottomLeft = [3, frontBottom], bottomRight = [357, frontBottom];
    const backBottomRight = [397, frontBottom - 19];
    const face = (...points) => `M${points.map(point => point.join(' ')).join('L')}Z`;
    return `<svg class="iw-slab" viewBox="0 0 400 ${height}" preserveAspectRatio="none" aria-hidden="true"><defs>
      <linearGradient id="${id}-face" x2="0.2" y2="1"><stop class="iw-face-start"/><stop class="iw-face-end" offset="1"/></linearGradient>
      <linearGradient id="${id}-top" x2="0.6" y2="1"><stop class="iw-top-start"/><stop class="iw-top-end" offset="1"/></linearGradient>
      <linearGradient id="${id}-side" x2="0.8" y2="1"><stop class="iw-side-start"/><stop class="iw-side-end" offset="1"/></linearGradient>
      <radialGradient id="${id}-light"><stop class="iw-light-start"/><stop class="iw-light-end" offset="1"/></radialGradient>
      <clipPath id="${id}-front-clip"><rect x="3" y="${frontTop}" width="354" height="${frontBottom - frontTop}"/></clipPath>
      </defs><path class="iw-slab-top iw-selection-outline" fill="url(#${id}-top)" d="${face(frontLeft, backLeft, backRight, frontRight)}"/><path class="iw-slab-side iw-selection-outline" fill="url(#${id}-side)" d="${face(frontRight, backRight, backBottomRight, bottomRight)}"/><path class="iw-slab-front iw-selection-outline" fill="url(#${id}-face)" d="${face(frontLeft, frontRight, bottomRight, bottomLeft)}"/><g clip-path="url(#${id}-front-clip)"><ellipse class="iw-slab-light" cx="178" cy="${frontTop + 26 * ratio}" rx="135" ry="${62 * ratio}" fill="url(#${id}-light)"/></g><path class="iw-slab-highlight" d="M4 ${frontTop + 1}H356L396 ${frontTop - 18}"/></svg>`;
  }
  function diagramHTML(object, structure) {
    const picked = selection();
    return `<figure class="iw-diagram"><div class="iw-stack" role="group" aria-label="${scopeLabel(object)}，顶电极侧在上，基底侧在下">${[...structure.layers].reverse().map((layer) => {
      const i = layer.index;
      const displayThickness = thicknessClass(layer);
      const tone = layer.kind === 'interlayer' ? 'insert' : /吸光/.test(layer.role) ? 'absorber' : /传输/.test(layer.role) ? 'transport' : 'neutral';
      return `<button type="button" class="iw-layer iw-thickness-${displayThickness} iw-tone-${tone}" style="z-index: ${i + 1}" data-iw-pick="layer-${i}" aria-pressed="${picked === `layer-${i}`}" aria-controls="iwInspector" aria-label="${escape(position(object, layer))}，${escape(layer.material)}，${escape(layer.role)}"><span class="iw-layer-body">${slabHTML(i, displayThickness)}<span class="iw-layer-number type-code">${layer.number == null ? '—' : String(layerNumber(object, layer)).padStart(2, '0')}</span><span class="iw-layer-name"><strong class="type-control">${escape(layer.material)}</strong><span class="type-caption muted">${escape(layer.role)}</span></span></span></button>`;
    }).join('')}</div></figure>`;
  }
  function cancelMotion() {
    hoveredPick = hoveredMaterial = pressedPick = null;
    inspectorTween?.kill(); inspectorTween = null;
    drivers.forEach((properties) => properties.forEach((driver) => driver.tween.kill()));
    drivers.clear();
    if (!host || !window.gsap) return;
    const targets = host.querySelectorAll('.iw-layer-body, .iw-slab, .iw-slab-light, .iw-inspector, .iw-stack');
    gsap.killTweensOf(targets);
    gsap.set(targets, { clearProps: 'transform,opacity,visibility' });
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
  function resetPointer(clearHoverColor = true) {
    hoveredPick = pressedPick = null;
    if (clearHoverColor) hoveredMaterial = null;
    syncHover();
  }
  function syncHover() {
    if (!host || !window.gsap) return;
    host.querySelectorAll('[data-iw-pick]').forEach((button) => {
      const hover = hoveredPick === button.getAttribute('data-iw-pick');
      button.classList.toggle('is-hovered', hover);
      pose(button);
    });
    syncHoverColor();
  }
  function syncHoverColor(immediate = false) {
    if (!host || !window.gsap) return;
    host.querySelectorAll('[data-iw-pick]').forEach((button) => {
      const faded = hoveredMaterial && button.getAttribute('data-iw-pick') !== hoveredMaterial;
      // Only cuboid surfaces fade; material labels retain product contrast.
      drive(button.querySelector('.iw-slab'), { opacity: faded ? .55 : 1 }, immediate || reduce.matches);
    });
  }
  // Only hover opens a temporary gap. Selection keeps the default spacing.
  // Stationary material buttons keep picking independent of visual motion.
  function pose(button, immediate = false) {
    if (!window.gsap) return;
    const key = button.getAttribute('data-iw-pick');
    const down = pressedPick === key;
    const target = button.querySelector('.iw-layer-body');
    const instant = immediate || reduce.matches;
    const buttons = [...host.querySelectorAll('[data-iw-pick]')];
    const active = buttons.findIndex((entry) => entry.getAttribute('data-iw-pick') === hoveredPick);
    const index = buttons.indexOf(button);
    const gap = active < 0 ? 0 : 8;
    const y = reduce.matches || active < 0 || index === active ? 0 : index < active ? -gap : gap;
    drive(target, { x: 0, y, scale: reduce.matches ? 1 : down ? 0.985 : 1 }, instant);
  }
  function syncSelection(keyboard = false) {
    const picked = selection();
    host.querySelectorAll('[data-iw-pick]').forEach((button) => {
      const key = button.getAttribute('data-iw-pick');
      button.setAttribute('aria-pressed', String(key === picked));
    });
    host.querySelectorAll('[data-iw-pick]').forEach((button) => pose(button, keyboard));
    syncHoverColor(keyboard);
  }
  function draw() {
    const object = current();
    if (!object) return;
    const structure = structureFor(object);
    if (!state.selections[object.id]) state.selections[object.id] = defaultSelection(structure);
    const [kind, index] = selection().split('-');
    if (kind !== 'layer' || !structure.layers[Number(index)]) state.selections[object.id] = defaultSelection(structure);
    host.classList.add('iw-workspace', 'iw-structure', 'iw-layout', 'research-object');
    host.dataset.researchObject = object.id;
    host.dataset.domain = 'interface';
    host.tabIndex = -1;
    host.setAttribute('aria-label', object.title || scopeLabel(object));
    host.innerHTML = `<div class="iw-scene">${structure.layers.length ? diagramHTML(object, structure) : '<p class="type-body muted iw-empty">尚未明确材料层，暂无可视化结构。</p>'}</div><div class="iw-details"><section id="iwInspector" class="panel-surface iw-inspector" aria-label="选中材料信息" aria-live="polite" aria-atomic="true">${inspectorHTML(object, structure)}</section></div>`;
    syncSelection(true);
    diagramResize.disconnect();
    diagramResize.observe(host);
    diagramResize.observe(host.querySelector('.iw-scene'));
    const diagram = host.querySelector('.iw-diagram');
    if (diagram) diagramResize.observe(diagram);
    fitDiagram();
  }
  function motion(keyboard) {
    if (keyboard || reduce.matches || !window.gsap || !host?.offsetParent) return;
    inspectorTween = gsap.fromTo(host.querySelector('.iw-inspector'), { autoAlpha: 0.85, y: 4 }, { autoAlpha: 1, y: 0, duration: duration(), ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity,visibility' });
  }
  document.addEventListener('pointerdown', (event) => {
    const button = event.target.closest('[data-iw-pick]');
    if (!button || !host?.contains(button) || event.button !== 0) return;
    if (event.pointerType === 'touch') resetPointer();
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
    if (event.pointerType === 'touch' || !finePointer.matches) return;
    const button = event.target.closest('[data-iw-pick]');
    if (!button || !host?.contains(button) || button.contains(event.relatedTarget)) return;
    hoveredPick = hoveredMaterial = name === 'pointerover' ? button.getAttribute('data-iw-pick') : null;
    syncHover();
  });
  document.addEventListener('pointerout', (event) => {
    const stack = event.target.closest('.iw-stack');
    if (stack && host?.contains(stack) && !stack.contains(event.relatedTarget)) resetPointer();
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
    // Reset even on repeated clicks and while the pointer remains over the
    // stationary target. A fresh pointer entry can preview the layer again.
    resetPointer(keyboard);
    if (picked === selection()) {
      if (keyboard) { syncSelection(true); target.focus({ preventScroll: true }); }
      return;
    }
    const oldInspector = host.querySelector('.iw-inspector');
    inspectorTween?.kill(); inspectorTween = null;
    if (window.gsap) gsap.killTweensOf(oldInspector);
    state.selections[activeObject.id] = picked;
    syncSelection(keyboard);
    host.querySelector('#iwInspector').innerHTML = inspectorHTML(current(), structureFor(current()));
    fitDiagram();
    target.focus({ preventScroll: true }); motion(keyboard);
  });
  document.addEventListener('keydown', (event) => {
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
      cancelMotion(); diagramResize.disconnect(); host = root; activeObject = list(nextObjects)[0]; context = nextContext || {};
      if (!activeObject) {
        host.classList.remove('iw-workspace', 'iw-structure', 'iw-layout', 'research-object');
        for (const name of ['data-research-object', 'data-domain', 'data-iw-layout', 'tabindex', 'aria-label']) host.removeAttribute(name);
        host.innerHTML = '<p class="workbench-empty type-body muted">暂无界面输出</p>'; return;
      }
      if (!states.has(context.id)) states.set(context.id, { selections: {} });
      state = states.get(context.id);
      draw();
    }
  };
})();
