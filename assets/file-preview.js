(function () {
  'use strict';
  const decoder = new TextDecoder();
  const xml = (text) => {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('文件内容无法读取');
    return doc;
  };
  const nodes = (element, name) => [...element.getElementsByTagNameNS('*', name)];
  const text = (element) => nodes(element, 't').map((node) => node.textContent).join('');
  async function archive(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer()), view = new DataView(bytes.buffer);
    let end = bytes.length - 22;
    while (end >= Math.max(0, bytes.length - 65557) && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new Error('文件格式无法读取');
    const entries = new Map();
    let offset = view.getUint32(end + 16, true);
    for (let index = 0; index < view.getUint16(end + 10, true); index++) {
      if (view.getUint32(offset, true) !== 0x02014b50) throw new Error('文件格式无法读取');
      const length = view.getUint16(offset + 28, true);
      const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + length));
      entries.set(name, { method: view.getUint16(offset + 10, true), compressed: view.getUint32(offset + 20, true), size: view.getUint32(offset + 24, true), offset: view.getUint32(offset + 42, true) });
      offset += 46 + length + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
    }
    return { has: (name) => entries.has(name), async read(name) {
      const entry = entries.get(name);
      if (!entry || entry.size > 16 * 1024 * 1024) throw new Error('文件内容过大或缺失');
      const start = entry.offset + 30 + view.getUint16(entry.offset + 26, true) + view.getUint16(entry.offset + 28, true);
      const payload = bytes.slice(start, start + entry.compressed);
      if (entry.method === 0) return decoder.decode(payload);
      if (entry.method !== 8) throw new Error('暂不支持此文件的压缩格式');
      const reader = new Blob([payload]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      let total = 0; const chunks = [];
      while (true) {
        const { value, done } = await reader.read(); if (done) break;
        total += value.byteLength;
        if (total > 16 * 1024 * 1024) { await reader.cancel(); throw new Error('文件内容过大'); }
        chunks.push(value);
      }
      return new Blob(chunks).text();
    } };
  }
  async function renderOffice(blob, name) {
    const zip = await archive(blob), root = document.createElement('div'); root.className = 'ui-stack';
    if (/\.docx$/i.test(name)) {
      const doc = xml(await zip.read('word/document.xml'));
      const pre = document.createElement('pre'); pre.className = 'kb-preview-text';
      pre.textContent = nodes(doc, 'p').map(text).join('\n'); root.append(pre);
    } else {
      const strings = zip.has('xl/sharedStrings.xml') ? nodes(xml(await zip.read('xl/sharedStrings.xml')), 'si').map(text) : [];
      const workbook = xml(await zip.read('xl/workbook.xml'));
      const relations = nodes(xml(await zip.read('xl/_rels/workbook.xml.rels')), 'Relationship');
      for (const sheet of nodes(workbook, 'sheet')) {
        const id = sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        const target = relations.find((entry) => entry.getAttribute('Id') === id)?.getAttribute('Target');
        if (!target) continue;
        const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target;
        const sheetXML = xml(await zip.read(path));
        const region = document.createElement('div'); region.className = 'table-region'; region.tabIndex = 0;
        const table = document.createElement('table'); table.className = 'tbl tbl-compact';
        const caption = document.createElement('caption'); caption.textContent = sheet.getAttribute('name'); table.append(caption);
        const body = document.createElement('tbody');
        for (const row of nodes(sheetXML, 'row').slice(0, 500)) {
          const values = [];
          for (const cell of nodes(row, 'c')) {
            const letters = (cell.getAttribute('r') || '').match(/^[A-Z]+/)?.[0] || 'A';
            const index = [...letters].reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1;
            if (index >= 64) continue;
            const value = nodes(cell, 'v')[0]?.textContent || '';
            values[index] = cell.getAttribute('t') === 's' ? strings[Number(value)] || '' : cell.getAttribute('t') === 'inlineStr' ? text(cell) : value;
          }
          const tr = document.createElement('tr');
          for (let index = 0; index < values.length; index++) { const td = document.createElement('td'); td.textContent = values[index] || ''; tr.append(td); }
          body.append(tr);
        }
        table.append(body); region.append(table); root.append(region);
      }
    }
    return root;
  }
  window.PVKFilePreview = { renderOffice };
})();
