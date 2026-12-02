(function () {
  'use strict';
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const orders = ['substrate_to_electrode', 'electrode_to_substrate'];

  // Legacy positional pairing is explicit: a comma is not generally a recipe delimiter.
  // Keep the original payload separately, especially shared model fits and upstream status.
  function fromLegacySnapshot(payload) {
    if (!Array.isArray(payload?.layers) || !payload.layers.length) throw new Error('配方缺少材料层。');
    const positions = payload.layers.map((layer) => layer.position);
    if (positions.some((position) => !Number.isFinite(position)) || new Set(positions).size !== positions.length) throw new Error('需要明确且不重复的层位置。');
    const ordered = [...payload.layers].sort((a, b) => b.position - a.position);
    if (ordered[0].role !== 'TCO' || ordered.at(-1).role !== 'Metal Electrode') throw new Error('旧格式需要先明确基底侧与顶电极侧，不能猜测层序。');
    const choices = ordered.map((layer) => typeof layer.material === 'string' ? layer.material.split(/,\s*/).map((entry) => entry.trim()) : []);
    if (choices.some((items) => items.length !== 2 || items.some((item) => !item))) throw new Error('当前旧格式需要每层恰好两项，并明确按相同序号配对；请提供两个独立配方。');
    return {
      revision: payload.revision,
      recipes: [0, 1].map((choice) => ({ id: `recipe-${choice + 1}`, title: `配方${choice === 0 ? '一' : '二'}`, layerOrder: 'substrate_to_electrode',
        layers: ordered.map((layer, index) => PVKLayerTypes.normalize({ id: `recipe-${choice + 1}-layer-${index}`, role: layer.role, material: choices[index][choice], sourcePosition: layer.position })) }))
    };
  }
  function normalize(payload) {
    const entries = Array.isArray(payload) ? payload : payload?.recipes;
    if (!Array.isArray(entries) || !entries.length) throw new Error('请提供独立配方数组 recipes。');
    const ids = new Set();
    return entries.map((entry, index) => {
      const id = String(entry.id || `recipe-${index + 1}`);
      if (ids.has(id)) throw new Error('配方标识不能重复。');
      ids.add(id);
      if (!orders.includes(entry.layerOrder)) throw new Error('请明确配方层序方向 layerOrder。');
      if (!Array.isArray(entry.layers) || !entry.layers.length) throw new Error('配方缺少材料层。');
      const layers = clone(entry.layers);
      if (layers.some((layer) => typeof layer.material !== 'string' || !layer.material.trim() || typeof layer.role !== 'string' || !layer.role.trim() || /[,，]/.test(layer.material))) throw new Error('每套配方的每层必须明确为一个材料选项；不能包含逗号拼接的候选。混合材料请用明确的组成表达。');
      if (entry.layerOrder === 'electrode_to_substrate') layers.reverse();
      return { ...clone(entry), id, title: entry.title || `配方 ${index + 1}`, layerOrder: 'substrate_to_electrode',
        layers: layers.map((layer, position) => PVKLayerTypes.normalize({ ...layer, id: layer.id || `${id}-layer-${position}`, material: layer.material.trim(), position })) };
    });
  }
  function create(payload, sourceMessageIndex, options = {}) {
    const candidates = normalize(options.legacyPaired ? fromLegacySnapshot(payload) : payload);
    return { version: 1, id: `recipes-${sourceMessageIndex}`, status: 'pending', selectedId: null, confirmedId: null,
      sourceMessageIndex, sourceRevision: payload.revision ?? null, sourcePayload: clone(payload), candidates, legacyPaired: options.legacyPaired === true, demo: options.demo === true };
  }
  const pending = (session) => Boolean(session?.recipeSelection && session.recipeSelection.status !== 'confirmed');
  const chosen = (session) => session?.recipeSelection?.status === 'confirmed'
    ? session.recipeSelection.candidates.find((candidate) => candidate.id === session.recipeSelection.confirmedId) : null;
  function choose(session, id) {
    const selection = session?.recipeSelection;
    if (!selection || selection.status !== 'pending' || !selection.candidates.some((candidate) => candidate.id === id)) return false;
    selection.selectedId = id;
    return true;
  }
  function confirm(session) {
    const selection = session?.recipeSelection;
    if (!selection || selection.status !== 'pending') return null;
    const candidate = selection.candidates.find((entry) => entry.id === selection.selectedId);
    if (!candidate) return null;
    selection.status = 'confirmed'; selection.confirmedId = candidate.id;
    selection.confirmationMessageIndex = session.messages.length;
    return { ...clone(candidate), layers: candidate.layers.map(PVKLayerTypes.normalize) };
  }
  function render(message, session, index) {
    const selection = [...(session.recipeSelectionHistory || []), session.recipeSelection].find((entry) => entry?.sourceMessageIndex === index);
    if (!selection) return '';
    const confirmed = selection.status === 'confirmed';
    const superseded = selection.status === 'superseded';
    const readonly = confirmed || superseded;
    const selected = confirmed ? selection.candidates.find((entry) => entry.id === selection.confirmedId) : null;
    return `<form class="recipe-confirmation card" data-recipe-selection="${escape(selection.id)}" aria-label="使用一套完整配方并生成器件结构">
      <header class="recipe-header">
        <h3 class="type-title">选择配方</h3>
      </header>
      <div class="recipe-options">${selection.candidates.map((candidate, number) => {
        const adopted = selected?.id === candidate.id;
        const label = `配方${number < 26 ? String.fromCharCode(65 + number) : number + 1}`;
        const action = adopted
          ? `<span class="recipe-adopted" role="img" aria-label="已使用${label}：${escape(candidate.title)}" title="已使用${label}">${REEVisuals.icon('check')}</span>`
          : readonly ? '' : `<button type="submit" class="btn btn-ghost btn-sm recipe-adopt" value="${escape(candidate.id)}" data-adopt-recipe aria-label="使用${label}：${escape(candidate.title)}">使用${label}</button>`;
        return `<div class="recipe-candidate"><article class="recipe-option" aria-label="${label}：${escape(candidate.title)}，层序从基底到顶电极">
          <ol class="recipe-layers">${candidate.layers.map((layer) => `<li><h4 class="recipe-role">${escape(PVKLayerTypes.category(layer.role, layer.material).label)}</h4><span class="recipe-material">${escape(layer.material)}</span></li>`).join('')}</ol>
        </article><div class="recipe-option-actions">${action}</div></div>`;
      }).join('')}</div>
      <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">${confirmed ? `已使用：${escape(selected?.title)}` : superseded ? '候选已更新，请使用最新候选配方。' : '使用整套配方生成器件结构。'}</p>
    </form>`;
  }
  function structureObject(session) {
    const candidate = chosen(session);
    if (!candidate) return null;
    return { id: `${session.recipeSelection.id}-${candidate.id}`, title: candidate.title, scope: 'complete', layers: candidate.layers.map(layer => PVKLayerTypes.normalize(clone(layer))),
      source: { messageIndex: session.recipeSelection.confirmationMessageIndex, role: 'user', label: '配方确认' } };
  }
  function process(data, session) {
    if (!session.recipeSelection) return data;
    return { ...data, interfaces: pending(session) ? [] : [structureObject(session)] };
  }
  // Retain the legacy recipe IDs so saved confirmations and report links survive.
  function demoPayload() {
    const reference = window.PVKDemoCases.get('stability').workbench(1).interfaces.find((entry) => entry.scope === 'complete');
    return { recipes: [
      { id: 'demo-double-interlayer', title: '七层配方 · MeO-DPPACz', layerOrder: 'substrate_to_electrode', layers: clone(reference.layers) },
      { id: 'demo-no-interlayer', title: '七层配方 · 2PACz 对照', layerOrder: 'substrate_to_electrode',
        layers: reference.layers.map((layer) => /PACz|PADBC/i.test(layer.material) ? { ...clone(layer), material: '2PACz' } : clone(layer)) }
    ] };
  }
  const demoIntroduction = '**已整理两套七层配方。**\n\n两套均按基底到顶电极排列：FTO / NiOx / SAM / 钙钛矿 / C₆₀ / SnO₂ / Au。配方A使用 MeO-DPPACz，配方B使用 2PACz 作为 SAM 对照；当前结构不加入 Al₂O₃。各层厚度待实验确定，图中薄层与普通层按 1∶2 示意展示。Cs8 是待验证的案例候选。[D1–D3]\n\n使用配方后，可在“器件结构”中选中材料层，点击“分析组分”。';
  function prepareDemo(session, message) {
    if (session.caseStudy?.id !== 'stability' || session.caseStudy.cursor !== 1 || session.recipeSelection) return;
    session.recipeSelection = create(demoPayload(), session.messages.indexOf(message), { demo: true });
    session.recipeSelection.demoVersion = 2;
    message.text = demoIntroduction;
    message.workflow = clone(message.workflow);
    message.workflow.forEach((step) => {
      if (step.workbenchTab === 'interface' || /综合完整器件方案/.test(step.title)) {
        step.title = '主 Agent · 汇总候选配方'; step.workbenchTab = false;
        step.chips = ['整理两套七层配方，等待用户选择', '保留材料层序与待定厚度'];
      }
    });
  }
  function upgradeDemo(session) {
    if (session.caseStudy?.id !== 'stability') return;
    const selection = session.recipeSelection;
    if (selection && !selection.demo) return;
    if (selection && selection.demoVersion !== 2) {
      session.previousDemoRecipeSelection = clone(selection);
      const fresh = create(demoPayload(), selection.sourceMessageIndex, { demo: true });
      Object.assign(selection, { candidates: fresh.candidates, sourcePayload: fresh.sourcePayload, demoVersion: 2 });
      const reply = session.messages[selection.sourceMessageIndex];
      if (reply?.role === 'assistant') reply.text = demoIntroduction;
    }
    const candidate = chosen(session);
    if (candidate || !selection && session.layers?.length) {
      session.previousStructures = [...(session.previousStructures || []), clone(session.layers)];
      session.layers = clone(candidate?.layers || window.PVKCompleteCase.structure);
      session.selectedLayer = session.layers.find((layer) => /吸光/.test(layer.role))?.id;
      session.messages.forEach((message) => {
        if (message.role !== 'assistant' || !message.workflow?.some((step) => step.title === '根据已确认配方生成器件结构')) return;
        message.previousDemoText = message.text;
        message.text = `已按 **${candidate?.title || '七层基线'}** 生成器件结构。\n\n层序（基底到顶电极）：\n${session.layers.map((layer) => layer.material).join(' → ')}\n\n可在“器件结构”中选择材料层，继续查看或分析组分。`;
        message.workflow.forEach((step) => { if (step.title === '根据已确认配方生成器件结构') step.chips = ['采用整套配方的材料及层序', '生成材料层的交互入口']; });
      });
    }
  }
  function adaptFollowup(session, message) {
    const candidate = chosen(session);
    if (!session.recipeSelection?.demo || !candidate || candidate.id === 'demo-double-interlayer') return;
    const sequence = candidate.layers.map((layer) => layer.material).join(' / ');
    message.workflow = [{ title: '核对已确认配方与验证范围', workbenchTab: 'interface', chips: ['沿用用户确认的七层 SAM 对照配方', '核对对照设置与缺少的实验数据'] }];
    message.text = `已沿用你确认的 **${candidate.title}**。\n\n层序（基底到顶电极）：\n${sequence}\n\n` + (message.step === 2
      ? '保留 Cs4 / Cs8 / Cs12 和 SAM 的分阶段对照。Al₂O₃ 位置及循环数作为后续独立对照研究，当前配方保持七层基线；具体参数待确定。请记录同批次样品、实际组成、成膜与测试条件及原始曲线。'
      : '已记录本轮定性反馈。Cs8 与 MeO-DPPACz 仍为待验证方向；继续保留当前七层基线，Al₂O₃ 作为另行验证的变量。缺少原始曲线、重复样品和数值，暂不能作定量排名。');
    message.recipeSpecific = true;
  }
  window.PVKRecipeConfirmation = { fromLegacySnapshot, normalize, create, pending, chosen, choose, confirm, render, structureObject, process, prepareDemo, upgradeDemo, adaptFollowup };
})();
