/* Shared semantic icons and data graphics; classic script for file://. */
(function () {
  'use strict';
  var ICONS = {
    brand: '<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(-30 12 12)"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    'more-horizontal': '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2-3.2A8 8 0 1 1 21 12z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    warn: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v4M12 17.5v.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-up-right': '<path d="M6 18 18 6M6 6h12v12"/>',
    'source-logo': '<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/>',
    'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 14h9"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/><path d="M14 2v6h6"/>',
    'file-format': '<path class="file-paper" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path class="file-fold" d="M14 2v6h6"/><path d="M8 11h8M8 14h5"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5-9 9"/>',
    loop: '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    beaker: '<path d="M5 3h14M6 3v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V3M6 12h12M14 7h4M14 16h4"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    upload: '<path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 20h16"/>',
    dl: '<path d="M12 4v12M6 10l6 6 6-6"/><path d="M4 20h16"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    /* 实验中心·环节卡设备小图标（v3.7-r5，与设备图示 SVG 呼应的 16px 版） */
    'eq-scale': '<path d="M12 4v13M9 20h6"/><path d="M5 7h14"/><path d="M7 7l-2 5a2.5 2.5 0 0 0 5 0L8 7zM17 7l-2 5a2.5 2.5 0 0 0 5 0l-2-5z"/>',
    'eq-furnace-v': '<rect x="8" y="3" width="8" height="15" rx="2"/><path d="M10 7q2 2 4 0M10 10.5q2 2 4 0"/><path d="M10 18v3M14 18v3"/>',
    'eq-roller': '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 6V3M18 12h3"/>',
    'eq-tank': '<rect x="3" y="8" width="18" height="9" rx="4.5"/><circle cx="8" cy="12.5" r="2.5"/>',
    'eq-mill': '<path d="M8 21l2-11h4l2 11z"/><circle cx="12" cy="5" r="2"/><path d="M16 9h4"/>',
    'eq-press': '<path d="M5 3v18M19 3v18M5 3h14M5 21h14"/><rect x="9" y="7" width="6" height="4" rx="1"/><path d="M12 11v4"/><rect x="8" y="15" width="8" height="3" rx="1"/>',
    'eq-furnace-h': '<rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="7" cy="12" r="2.5"/><path d="M12 10h7M12 14h7"/>',
    'eq-furnace-h2': '<rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="7" cy="12" r="2.5"/><path d="M12 10h7M12 14h7"/><line x1="15.5" y1="7" x2="15.5" y2="17"/>'
  };

  Object.assign(ICONS, {
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.1"/>',
    research: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h4M8 16h2m3-2 4 4m-4 0 4-4"/>',
    formula: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 14h9"/><path d="M10 17h.1M14 18h.1"/>',
    workflow: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M9 6h6a3 3 0 0 1 3 3v6M15 12l3 3 3-3"/>',
    microscope: '<path d="m10 3 5 3-5 9-5-3zM7 17h7M4 21h16M12 21v-4M15 8a6 6 0 0 1 1 12"/><path d="m9 13 2 1"/>',
    atom: '<circle cx="12" cy="12" r="1"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(35 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-35 12 12)"/>',
    magnet: '<path d="M5 3v10a7 7 0 0 0 14 0V3h-5v10a2 2 0 0 1-4 0V3zM5 8h5M14 8h5"/>',
    report: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h4M8 15h2m3 1 2 2 3-4"/>',
    history: '<path d="M3 11a9 9 0 1 1 2.6 7.3M3 4v7h7M12 7v5l3 2"/>',
    tools: '<path d="M14 6a5 5 0 0 0-6 6l-5 5a3 3 0 0 0 4 4l5-5a5 5 0 0 0 6-6l-3 3-4-4z"/>',
    service: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.1M7 17.5h.1M11 6.5h6M11 17.5h6"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
    pending: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    'chevron-down': '<path d="m5 9 7 7 7-7"/>',
    'chevron-left': '<path d="m15 5-7 7 7 7"/>',
    'chevron-right': '<path d="m9 5 7 7-7 7"/>'
  });
  ICONS.skill = ICONS.workflow;
  ICONS.smp = ICONS.research; // Legacy saved sessions.
  function icon(id, size) {
    var role = size || 'default';
    if (['compact', 'default', 'prominent'].indexOf(role) < 0) { throw new Error('Use an icon size role: ' + role); }
    if (!ICONS[id]) { console.warn('Unregistered icon:', id); id = 'info'; }
    return '<svg class="ui-icon icon-' + role + '" data-icon="' + id + '" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
      + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICONS[id] + '</svg>';
  }
  /* Original Microsoft file-type assets; see icons/file-types/README.md for sources. */
  function fileTypeIcon(format, assetRoot) {
    var types = { DOC: 'docx', DOCX: 'docx', PPT: 'pptx', PPTX: 'pptx', XLS: 'xlsx', XLSX: 'xlsx', CSV: 'xlsx', PDF: 'pdf' };
    var type = types[String(format || '').toUpperCase()];
    if (!type) { return icon('file-format', 'prominent'); }
    return '<img class="file-type-icon" src="' + (assetRoot || '../assets/') + 'icons/file-types/' + type + '.svg" width="48" height="48" alt="" aria-hidden="true" draggable="false">';
  }
  var ELEMENTS = ['Nd', 'Pr', 'Dy', 'Tb', 'B', 'Co', 'Cu', 'Al', 'Ga', 'Zr', 'Nb', 'Ti', 'Fe'];
  function elementToken(name) { return '--element-' + (ELEMENTS.indexOf(name) >= 0 ? name : 'other'); }
  function composition(rows) {
    var totals = Object.create(null), balanced = false, invalid = false;
    (rows || []).forEach(function (r) {
      var name = String(r[0]);
      if (name === 'Fe' && r[1] === 'bal.') { balanced = true; return; }
      var n = Number(r[1]);
      if (r[1] === '' || r[1] == null || !Number.isFinite(n) || n < 0) { invalid = true; return; }
      totals[name] = (totals[name] || 0) + n;
    });
    var sum = Object.keys(totals).reduce(function (n, k) { return n + totals[k]; }, 0);
    if (sum > 100.0001 || (balanced && totals.Fe != null)) { invalid = true; }
    if (!Object.keys(totals).length || invalid) { return { valid: false, parts: [] }; }
    if (totals.Fe == null) { totals.Fe = Math.max(0, 100 - sum); }
    else if (Math.abs(sum - 100) > .01) { return { valid: false, parts: [] }; }
    return { valid: true, parts: Object.keys(totals).map(function (name) {
      return { name: name, value: Number(totals[name].toFixed(4)), token: elementToken(name) };
    }) };
  }
  function themeFor(cv) {
    var style = getComputedStyle(cv);
    return function (key) { return style.getPropertyValue('--' + key).trim(); };
  }
  // Procedural image intensity is data, independent of the application palette.
  function grayscale(value) {
    var gray = Math.max(0, Math.min(255, Math.round(value)));
    return 'rgb(' + gray + ',' + gray + ',' + gray + ')';
  }
  function canvas(cv, width, height) {
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.round(width * dpr); cv.height = Math.round(height * dpr);
    cv.style.width = '100%'; cv.style.height = 'auto';
    cv.style.aspectRatio = width + ' / ' + height;
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = themeFor(cv)('font-code');
    return ctx;
  }
  function histogram(grains) {
    var values = (grains || []).map(function (p) { return p.dEA; }).filter(function (v) { return Number.isFinite(v) && v >= 0; });
    if (!values.length) { return { bins: [], count: 0 }; }
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    if (min === max) { min = Math.max(0, min - .5); max += .5; }
    var step = (max - min) / 9;
    var bins = Array.from({ length: 9 }, function (_, i) { return { min: min + i * step, max: min + (i + 1) * step, count: 0 }; });
    values.forEach(function (v) { bins[Math.min(8, Math.floor((v - min) / step))].count++; });
    return { bins: bins, count: values.length, min: min, max: max };
  }
  function drawHist(cv, grains) {
    var w = Math.max(240, cv.parentNode.clientWidth || 300), h = 190;
    var ctx = canvas(cv, w, h), ink = themeFor(cv), data = histogram(grains);
    ctx.fillStyle = ink('chart-label');
    if (!data.count) { ctx.fillText('暂无晶粒尺寸数据', 16, 36); return; }
    var L = 36, R = 16, T = 30, B = 44, iw = w - L - R, ih = h - T - B;
    var top = Math.max.apply(null, data.bins.map(function (b) { return b.count; }));
    var tick = Math.max(1, Math.ceil(top / 3)), yMax = tick * 3;
    ctx.lineWidth = Number(ink('chart-grid-width'));
    for (var i = 0; i <= 3; i++) {
      var y = T + ih - i / 3 * ih;
      ctx.strokeStyle = ink(i ? 'chart-grid' : 'chart-axis');
      ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(w - R, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(String(i * tick), L - 8, y + 4);
    }
    var bw = iw / 9;
    data.bins.forEach(function (b, i) {
      var bh = b.count / yMax * ih;
      ctx.fillStyle = ink('chart-sim'); ctx.fillRect(L + i * bw + 2, T + ih - bh, bw - 4, bh);
    });
    ctx.fillStyle = ink('chart-label'); ctx.textAlign = 'left'; ctx.fillText('晶粒数（个） · n=' + data.count, L, 16);
    ctx.fillText(data.min.toFixed(2), L, h - 26);
    ctx.textAlign = 'right'; ctx.fillText(data.max.toFixed(2), w - R, h - 26);
    ctx.fillText('dEA（μm）', w - R, h - 8);
  }
  function series(task) {
    var chart = task.chart || {}, output = (task.outputs || []).find(function (o) { return o.name === chart.simFrom; });
    var sim = output ? String(output.content || '').split('\n').filter(function (l) { return l.trim() && !/^\s*#/.test(l); }).map(function (l) {
      var cols = l.trim().split(/\s+/); return [Number(cols[0]), Number(cols[4])];
    }) : [];
    function valid(p) { return Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite); }
    return { sim: (chart.sim || sim).filter(valid), meas: (chart.meas || []).filter(valid) };
  }
  function zeroCrossing(pts) {
    for (var i = 0; i < pts.length; i++) {
      if (pts[i][1] === 0) { return pts[i][0]; }
      if (i && pts[i - 1][1] * pts[i][1] < 0) {
        var a = pts[i - 1], b = pts[i];
        return a[0] - a[1] * (b[0] - a[0]) / (b[1] - a[1]);
      }
    }
    return null;
  }
  function drawDemag(cv, task) {
    var w = cv.parentNode && cv.parentNode.clientWidth;
    if (!w || w < 180) { return; }
    var h = 270, ctx = canvas(cv, w, h), ink = themeFor(cv), s = series(task), pts = s.sim.concat(s.meas);
    ctx.fillStyle = ink('chart-label');
    if (!pts.length) { ctx.fillText('暂无曲线数据', 16, 36); return; }
    var L = 56, R = 18, T = 30, B = 46, iw = w - L - R, ih = h - T - B;
    var xMin = Math.min(0, ...pts.map(function (p) { return p[0]; })), xMax = Math.max(0, ...pts.map(function (p) { return p[0]; }));
    var yMin = Math.min(-1, ...pts.map(function (p) { return p[1]; })), yMax = Math.max(1, ...pts.map(function (p) { return p[1]; }));
    if (xMin === xMax) { xMin -= 1; xMax += 1; }
    var xp = (xMax - xMin) * .04, yp = (yMax - yMin) * .08;
    xMin -= xp; xMax += xp; yMin -= yp; yMax += yp;
    function X(v) { return L + (v - xMin) / (xMax - xMin) * iw; }
    function Y(v) { return T + (yMax - v) / (yMax - yMin) * ih; }
    function label(v) { return Math.abs(v) < .00001 ? '0' : Number(v.toPrecision(3)).toString(); }
    var ticks = w < 380 ? 3 : 4;
    ctx.lineWidth = Number(ink('chart-grid-width')); ctx.strokeStyle = ink('chart-grid');
    for (var i = 0; i <= ticks; i++) {
      var x = L + iw * i / ticks;
      ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ih); ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillText(label(xMin + (xMax - xMin) * i / ticks), x, h - 27);
    }
    for (var j = 0; j <= 4; j++) {
      var y = T + ih * j / 4;
      ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(w - R, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(label(yMax - (yMax - yMin) * j / 4), L - 8, y + 4);
    }
    ctx.strokeStyle = ink('chart-axis'); ctx.beginPath(); ctx.moveTo(L, Y(0)); ctx.lineTo(w - R, Y(0)); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillText(task.chart.yLabel || 'M/Ms', L, 16);
    ctx.textAlign = 'right'; ctx.fillText(task.chart.xLabel || 'B_ext（T）', w - R, h - 8);
    ctx.save(); ctx.beginPath(); ctx.rect(L, T, iw, ih); ctx.clip();
    ['sim', 'meas'].forEach(function (kind) {
      ctx.strokeStyle = ink('chart-' + kind); ctx.fillStyle = ink('chart-' + kind);
      ctx.lineWidth = Number(ink('chart-line-width'));
      ctx.setLineDash(kind === 'meas' ? [6, 4] : []); ctx.beginPath();
      s[kind].forEach(function (p, i) { if (!i) { ctx.moveTo(X(p[0]), Y(p[1])); } else { ctx.lineTo(X(p[0]), Y(p[1])); } });
      ctx.stroke(); ctx.setLineDash([]);
      var r = Number(ink('chart-marker-radius'));
      s[kind].forEach(function (p) {
        if (kind === 'meas') { ctx.fillRect(X(p[0]) - r, Y(p[1]) - r, r * 2, r * 2); }
        else { ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), r, 0, Math.PI * 2); ctx.fill(); }
      });
    });
    ctx.restore();
    ['sim', 'meas'].forEach(function (kind, i) {
      var value = zeroCrossing(s[kind]);
      if (value == null) { return; }
      var txt = (kind === 'sim' ? task.chart.simLabel || '仿真' : task.chart.measLabel || '实测') + ' μ₀Hc≈' + Math.abs(value).toFixed(2) + ' ' + (task.chart.fieldUnit || 'T');
      var tw = ctx.measureText(txt).width, x = Math.max(L, Math.min(w - R - tw, X(value) + 6));
      ctx.fillStyle = ink('chart-' + kind); ctx.textAlign = 'left'; ctx.fillText(txt, x, Y(0) + (i ? -12 : 22));
    });
    var tip = cv.parentNode.querySelector && cv.parentNode.querySelector('.sc-tooltip');
    if (!tip) { return; }
    var samples = [];
    ['sim', 'meas'].forEach(function(kind) { s[kind].forEach(function(p) { samples.push({kind:kind, point:p}); }); });
    var selected = 0;
    function hide() { tip.hidden = true; }
    function show(index) {
      selected = index;
      var sample = samples[index], p = sample.point, bounds = cv.getBoundingClientRect();
      function value(n) { return String(Number(n.toPrecision(9))); }
      tip.textContent = (sample.kind === 'sim' ? task.chart.simLabel || '仿真' : task.chart.measLabel || '实测')
        + '\n' + (task.chart.xLabel || 'B_ext（T）') + '：' + value(p[0])
        + '\n' + (task.chart.yLabel || 'M/Ms') + '：' + value(p[1]);
      tip.hidden = false;
      var x = X(p[0]) / w * bounds.width, y = Y(p[1]) / h * bounds.height;
      tip.style.left = Math.max(8, Math.min(bounds.width - tip.offsetWidth - 8, x + 12)) + 'px';
      tip.style.top = Math.max(8, Math.min(bounds.height - tip.offsetHeight - 8, y + 12)) + 'px';
    }
    function inspect(e) {
      var bounds = cv.getBoundingClientRect(), x = (e.clientX - bounds.left) / bounds.width * w, y = (e.clientY - bounds.top) / bounds.height * h;
      if (x < L || x > w - R || y < T || y > T + ih) { hide(); return; }
      var nearest = 0, distance = Infinity;
      samples.forEach(function(sample, i) {
        var dx = X(sample.point[0]) - x, dy = Y(sample.point[1]) - y, d = dx * dx + dy * dy;
        if (d < distance) { distance = d; nearest = i; }
      });
      show(nearest);
    }
    cv.onpointermove = inspect;
    cv.onpointerdown = inspect;
    cv.onpointerleave = function(e) { if (e.pointerType !== 'touch') { hide(); } };
    cv.onpointercancel = hide;
    cv.onfocus = function() { show(selected); };
    cv.onblur = hide;
    cv.onkeydown = function(e) {
      if (e.key === 'Escape') { hide(); return; }
      var next = e.key === 'Home' ? 0 : e.key === 'End' ? samples.length - 1
        : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? Math.min(selected + 1, samples.length - 1)
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? Math.max(selected - 1, 0) : null;
      if (next != null) { e.preventDefault(); show(next); }
    };
  }
  function drawMagnetization(cv, slice) {
    var w=cv.parentNode.clientWidth;if(!w||w<120||!slice){return;}
    var h=w,ctx=canvas(cv,w,h),ink=themeFor(cv),left=32,top=12,size=w-48,cell=size/slice.nx;
    ctx.fillStyle=ink('card');ctx.fillRect(0,0,w,h);
    slice.vectors.forEach(function(v,i){var x=i%slice.nx,y=slice.ny-1-Math.floor(i/slice.nx),x0=Math.round(left+x*cell),y0=Math.round(top+y*cell);ctx.globalAlpha=Math.abs(v[2]);ctx.fillStyle=ink(v[2]<0?'chart-sim':'chart-target');ctx.fillRect(x0,y0,Math.round(left+(x+1)*cell)-x0,Math.round(top+(y+1)*cell)-y0);});
    ctx.globalAlpha=1;ctx.fillStyle=ink('chart-label');ctx.textAlign='left';ctx.fillText('0',left,h-10);
    ctx.textAlign='right';ctx.fillText(Number((slice.nx*slice.dx*1e9).toPrecision(4))+' nm',left+size,h-10);
    ctx.save();ctx.translate(12,top+size/2);ctx.rotate(-Math.PI/2);ctx.textAlign='center';ctx.fillText('y（nm）',0,0);ctx.restore();
  }
  window.REEVisuals = Object.freeze({ icon: icon, fileTypeIcon: fileTypeIcon, icons: Object.freeze(ICONS), elementToken: elementToken,
    composition: composition, canvas: canvas, theme: themeFor, grayscale: grayscale, histogram: histogram, drawHist: drawHist,
    series: series, zeroCrossing: zeroCrossing, drawDemag: drawDemag, drawMagnetization:drawMagnetization });
})();
