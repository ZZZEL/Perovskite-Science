(function () {
  'use strict';
  // Function determines category and color; thickness and material identity do not.
  const types = Object.freeze([
    { id: 'metal', label: '金属电极' },
    { id: 'electron', label: '电子传输层' },
    { id: 'perovskite', label: '钙钛矿吸光层' },
    { id: 'hole', label: '空穴传输层' },
    { id: 'transparent', label: '透明电极' },
    { id: 'other', label: '其他' }
  ].map(Object.freeze));
  const aliases = [
    ['金属电极', 'Metal Electrode'], ['电子传输层', 'ETL'],
    ['钙钛矿吸光层', '吸光层', '钙钛矿层', 'Perovskite', 'PVK'],
    ['空穴传输层', 'HTL'], ['透明电极', '透明导电电极', 'TCO'], ['其他']
  ];
  const byRole = new Map(aliases.flatMap((names, index) => names.map(name => [name.toLowerCase(), types[index]])));
  function category(role, material = '') {
    const name = String(role || '').trim();
    if (name) return byRole.get(name.toLowerCase()) || types[5];
    // Infer only missing roles for established materials. Explicit unfamiliar
    // functions (including historical interface treatments) belong to Other.
    const formula = String(material).trim();
    if (/^(Au|Ag|Cu|Al)$/i.test(formula)) return types[0];
    if (/^(C[₆6][₀0]|PCBM|SnO[₂2]|TiO[₂2]|ZnO)$/i.test(formula)) return types[1];
    if (/^(Perovskite|钙钛矿|PVK)$|^(?:FA|MA|Cs).*Pb/i.test(formula)) return types[2];
    if (/^(NiO[xₓ]?|PTAA|Spiro[-‐‑]OMeTAD|PEDOT:PSS)$/i.test(formula)) return types[3];
    if (/^(FTO|ITO)$/i.test(formula)) return types[4];
    return types[5];
  }
  function normalize(layer) {
    const role = category(layer.role, layer.material).label;
    return { ...layer, ...(layer.role && layer.role !== role && !layer.sourceRole ? { sourceRole: layer.role } : {}), role };
  }
  window.PVKLayerTypes = Object.freeze({ types, category, normalize });
})();
