(function () {
  'use strict';
  // Reviewed bibliographic display metadata. Original evidence and excerpts stay intact.
  const science = {
    title: 'AI-guided design of efficient perovskite solar cells operationally stable at 100°C',
    doi: '10.1126/science.aef1620', year: 2026, publishedDate: '2026-05-14', journal: 'Science'
  };
  const molecules = {
    title: 'ALD-Deposited Hydroxyl-Rich NiOx to Enhance SAM Anchoring for Stable and Efficient Perovskite Solar Cells',
    doi: '10.3390/molecules30061299', year: 2025, publishedDate: '2025-03-13', journal: 'Molecules'
  };
  const natureMaterials = {
    title: 'Engineering bonding sites enables uniform and robust self-assembled monolayer for stable perovskite solar cells',
    doi: '10.1038/s41563-025-02275-x', year: 2025, publishedDate: '2025-06-24', journal: 'Nature Materials'
  };
  const cesium = {
    title: 'Cesium-containing triple cation perovskite solar cells: improved stability, reproducibility and high efficiency',
    doi: '10.1039/C5EE03874J', year: 2016, publishedDate: '2016-03-29', journal: 'Energy & Environmental Science'
  };
  const isos = {
    title: 'Consensus statement for stability assessment and reporting for perovskite photovoltaics based on ISOS procedures',
    doi: '10.1038/s41560-019-0529-5', year: 2020, publishedDate: '2020-01-22', journal: 'Nature Energy'
  };
  const catalog = {
    'case-paper': science, 'interface-protocol': science, 'interface-factor': science,
    'qa-factor': science, 'qa-protocol': science,
    'interface-real-evidence-1': molecules,
    'interface-real-evidence-3': natureMaterials
  };
  const papers = [science, molecules, natureMaterials, cesium, isos];
  // Original website favicons stored locally for offline playback; provenance is beside the assets.
  const journalIcons = {
    Science: 'assets/icons/journals/science.png',
    Molecules: 'assets/icons/journals/mdpi.png',
    'Nature Materials': 'assets/icons/journals/nature.png',
    'Nature Energy': 'assets/icons/journals/nature.png',
    'Energy & Environmental Science': 'assets/icons/journals/rsc.png'
  };
  // Curated real literature for offline playback, separate from uploaded data and task evidence.
  // Bibliography and full dates checked on 2026-11-25: Crossref, with Europe PMC
  // firstPublicationDate for C5EE03874J (Crossref supplies only its year).
  const result = (id, paper, use, boundary) => ({
    id, ...paper, journalIcon: journalIcons[paper.journal], paperTitle: paper.title, type: '文献', url: `https://doi.org/${paper.doi}`,
    use, boundary, provenance: 'curated-real-literature', verifiedOn: '2026-11-25'
  });
  const demoResults = {
    stability: [
      result('case-paper', science, '直接对应 100 °C 运行、FA₀.₉₂Cs₀.₀₈PbI₃、定制空穴传输分子和双侧氧化物界面的器件设计。', '论文实验结果与 demo 的 GPR 运行、候选验证状态分别保留；不把论文性能当作当前模型预测。'),
      result('stability-cesium', cesium, '提供引入 Cs 改善组分稳定性与工艺重复性的背景依据。', '论文为含 MA 的三阳离子体系，不能据此证明当前 FA/Cs 体系中 Cs8 最优。'),
      result('stability-niox', molecules, '为 NiOx 表面羟基、SAM 锚定与埋底接触提供直接界面依据。', 'ALD NiOx / MeO-PhPACz 的结果不能直接当作 MeO-DPPACz 或所有 NiOx 工艺的实测结论。'),
      result('stability-isos', isos, '核对高温 MPPT、湿热应力、测试条件记录及跨论文比较口径。', 'ISOS 稳定性评估与报告建议不等于器件寿命保证或产品认证。')
    ],
    interface: [
      result('interface-niox', molecules, '直接支持检查 NiOx 羟基位点、SAM 吸附、能级匹配和缺陷钝化。', '该论文研究 MeO-PhPACz；不据此给 demo 的四个候选编造同条件性能排名。'),
      result('interface-bonding', natureMaterials, '为表面结合位点、SAM 覆盖均匀性与锚定稳健性提供机制参照。', '论文中的 ITO 表面处理机制迁移到 NiOx 仍需验证，不能照搬工艺参数。'),
      result('interface-ai-stability', science, '为高温条件下分子耐紫外性与界面协同设计提供背景，并关联上传的稳定性指标摘录。', '候选材料仍按上传 SAM.xlsx 的原名与记录核对；此文不提供四种 SAM 的同条件排名。')
    ],
    knowledge: [
      result('knowledge-factor', science, '核对上传补充材料 p.47 的 F₄ 定义及 p.3 的 100 °C MPPT / 85 °C、85% RH 测试条件。', '公式和单位以该文补充材料为准；F₄ 不是可直接用于室温一万小时外推的寿命模型。'),
      result('knowledge-isos', isos, '核对稳定性曲线、归一化基准、T80、测试应力与报告条件，支撑跨论文可比性的解释。', '仅有终点保持率不能重建全程曲线或确定实测 T80；教学数值计算无需新增文献。')
    ]
  };
  const webURL = (value) => {
    try { const url = new URL(value); return /^https?:$/.test(url.protocol) ? url.href : ''; }
    catch (_) { return ''; }
  };
  window.PVKRetrievalMetadata = {
    forDemo(id) { return (demoResults[id] || []).map((paper) => ({ ...paper })); },
    get(source) {
      const metadata = source.metadata || {};
      const doi = String(source.doi || metadata.doi || metadata.doi_norm || '').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '');
      const known = papers.find((paper) => paper.doi.toLowerCase() === doi.toLowerCase()) || catalog[source.id] || {};
      const resolvedDOI = doi || known.doi || '';
      const journal = source.journal || metadata.journal || known.journal || '';
      return {
        title: source.paperTitle || metadata.title || known.title || source.title || '论文标题未提供',
        doi: resolvedDOI,
        year: String(source.year || metadata.year || known.year || '').match(/^\d{4}$/)?.[0] || '',
        publishedDate: String(source.publishedDate || metadata.publishedDate || known.publishedDate || '').match(/^\d{4}-\d{2}-\d{2}$/)?.[0] || '',
        journal,
        journalIcon: journalIcons[journal] || '',
        url: webURL(source.url || source.sourceUrl || metadata.url) ||
          (/^10\.\d{4,9}\/\S+$/i.test(resolvedDOI) ? `https://doi.org/${resolvedDOI}` : '')
      };
    }
  };
})();
