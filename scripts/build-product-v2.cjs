// V2 is generated independently of V1; all prose comes from the supplied export.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const versionPageAssets = require('./version-page-assets.cjs');
const root = path.resolve(__dirname, '..');
const data = require('../assets/v2/product-content.json');
// Use the homepage's actual product order, including the last-to-first wrap.
const homepage = fs.readFileSync(path.join(root,'landing-v2.html'),'utf8');
const productOrder = [...homepage.matchAll(/<article class="product-row" data-product="([^"]+)"/g)].map(match=>match[1]);
assert.deepEqual([...productOrder].sort(),data.products.map(p=>p.id).sort(),'Homepage and detail products must match');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sizes = {};
const normalize = s => s.replace(/\\([\[\]._*\-])/g,'$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'$1').replace(/\*/g,'').replace(/\s+/g,'');
const source = text => `<p data-source-text>${esc(text).replace(/(1,304|0\.665|47张|93\.6%|97\.9%|150像素|61\.6%|65\.6%|127张|79%|55项|24组|60个|96\.7%|100℃|1000小时|97%)/g,'<strong>$1</strong>')}</p>`;
const chapterId = i => `chapter-${i+1}`;
function figure(img) {
  const size = sizes[img.file];
  return `<figure class="source-figure"><img src="../assets/v2/media/${esc(img.file)}" alt="${esc(img.alt)}" width="${size.width}" height="${size.height}" loading="lazy" decoding="async"></figure>`;
}
function relation(p) {
  if(p.workflow?.process){
    return `<div class="sam-workflow">${p.workflow.quote?`<blockquote class="sam-question">“${esc(p.workflow.quote.text)}”</blockquote>`:''}<ol class="sam-process" aria-label="${esc(p.workflow.label)}">${p.workflow.process.map((step,i)=>`<li class="sam-stage"><span class="sam-node" aria-hidden="true"></span>${i<p.workflow.process.length-1?'<span class="sam-connector" aria-hidden="true"></span>':''}<h3>${esc(step.title)}</h3>${step.detail?`<p class="sam-stage-detail">${esc(step.detail)}</p>`:''}</li>`).join('')}</ol>${brief(p,'h3')}</div>`;
  }
  if(p.workflow?.stages){
    return `<div class="capability-map workflow-stages" aria-label="${esc(p.workflow.label)}">${p.workflow.stages.map(stage=>`<article class="capability-node"><div class="workflow-stage-heading"><h3>${esc(stage.title)}</h3>${stage.status?`<span class="workflow-stage-status">${esc(stage.status)}</span>`:''}</div><ul>${stage.items.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></article>`).join('')}</div>`;
  }
  if(p.workflow?.cards){
    const icons=[
      'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Z M14 3v5h5 M9 12h6 M9 16h4',
      'M4 7h6m-6 5h6m-6 5h6m4-5 2 2 4-5'
    ].map(d=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="${d}" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
    return `<div class="workflow-composition"><div class="workflow-cards" aria-label="从文献知识到研究依据">${p.workflow.cards.map((card,i)=>`${i?`<div class="workflow-bridge"><p>${esc(p.workflow.connection)}</p><span class="workflow-card-arrow" aria-hidden="true"></span></div>`:''}<article class="workflow-card"><h3>${esc(card.title)}</h3><ul>${card.items.map(item=>`<li>${icons[i]}<span>${esc(item)}</span></li>`).join('')}</ul></article>`).join('')}</div>${p.workflow.image?figure(p.workflow.image):''}</div>`;
  }
  if(p.workflow?.inputOutput){
    const io=p.workflow.inputOutput;
    return `<div class="workflow-io" aria-label="输入与输出"><div><h3>输入</h3><p>${esc(io.input)}</p></div><span class="workflow-io-arrow" aria-hidden="true">→</span><div><h3>输出</h3><p>${esc(io.output)}</p><p class="workflow-io-support">${esc(io.support)}</p></div></div>`;
  }
  return `<div class="capability-map${p.parallel?' is-parallel':''}" aria-label="${esc(p.title)}能力概览">${p.map.map(g=>`<div class="capability-node"><${p.workflow?'h3':'h2'}>${g.anchor!==undefined?`<a href="#${chapterId(g.anchor)}">${esc(g.title)}</a>`:esc(g.title)}</${p.workflow?'h3':'h2'}><p${p.mapSourceText?' data-source-text':''} data-source-paragraph="${g.sourceParagraph}">${esc(g.description)}</p></div>`).join('')}</div>`;
}
function brief(p,heading='h2'){
  return `<section class="design-brief" aria-labelledby="designBriefTitle"><${heading} id="designBriefTitle">${esc(p.brief.title)}</${heading}><dl>${p.brief.items.map(item=>`<div><dt>${esc(item.title)}</dt><dd>${esc(item.description)}</dd></div>`).join('')}</dl></section>`;
}
function pagination(p) {
  const index=productOrder.indexOf(p.id);
  const adjacent=offset=>data.products.find(item=>item.id===productOrder[(index+offset+productOrder.length)%productOrder.length]);
  const previous=adjacent(-1),next=adjacent(1);
  const arrow=direction=>`<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="${direction==='prev'?'M20 12H4m6-6-6 6 6 6':'M4 12h16m-6-6 6 6-6 6'}" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `<nav class="matrix-footer-inner product-pagination page-width" aria-label="浏览其他产品"><a class="product-previous" rel="prev" href="./${previous.id}.html" aria-label="上一个产品：${esc(previous.title)}">${arrow('prev')}<span class="pagination-copy">${esc(previous.title)}</span></a><a class="matrix-brand matrix-footer-brand" href="../landing-v2.html#matrix" aria-label="曜灵，返回首页"><span class="brand-name">曜灵</span><span class="matrix-footer-description">钙钛矿智能设计矩阵</span></a><a class="product-next" rel="next" href="./${next.id}.html" aria-label="下一个产品：${esc(next.title)}"><span class="pagination-copy">${esc(next.title)}</span>${arrow('next')}</a></nav>`;
}
function member(c,i) {
  return `<article class="source-chapter matrix-member" id="${chapterId(i)}" aria-labelledby="heading-${i+1}">
<header class="member-intro${c.image?' has-media':''}"><div class="member-intro-copy"><div class="chapter-heading"><h3 id="heading-${i+1}">${esc(c.title)}</h3></div>
<div class="source-prose member-summary">${source(c.paragraphs[0])}</div></div>${c.image?figure(c.image):''}</header>
<div class="member-reading"><div class="member-panels">${c.presentation.blocks.map(block=>`<div class="member-block">${block.title?`<h4>${esc(block.title)}</h4>`:''}<div class="source-prose">${block.paragraphs.map(index=>source(c.paragraphs[index])).join('')}</div></div>`).join('')}</div>${c.presentation.note?`<div class="member-note source-prose">${c.presentation.note.map(index=>source(c.paragraphs[index])).join('')}</div>`:''}</div></article>`;
}
function template(p) {
  const hasResearch=!!p.research;
  const landing=p.typography==='landing';
  const intro=p.heroSummary?`<p>${esc(p.heroSummary)}</p>`:source(p.lead)+(p.intro||[]).map(source).join('');
  const map=p.workflow?`<section class="editorial-workflow page-width" id="workflow" aria-labelledby="workflowTitle"><div class="${landing?'section-title':'capabilities-heading'}"><h2 id="workflowTitle">${esc(p.workflow.title)}</h2>${p.workflow.description?`<p${landing?'':' class="workflow-description"'}>${esc(p.workflow.description)}</p>`:''}</div>${relation(p)}</section>`:p.overviewMap===false?'':relation(p);
  const sectionTitle=p.sectionTitle || (p.kind==='matrix'?'核心产品':'核心能力');
  const research=p.research;
  return versionPageAssets(`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><meta name="theme-color" content="#050d17"><meta name="description" content="${esc(p.heroSummary||p.lead)}"><title>${esc(p.title)} · 曜灵</title>
<link rel="stylesheet" href="../assets/design-tokens.css"><link rel="stylesheet" href="../assets/viewport-tokens.css"><link rel="stylesheet" href="../assets/codex-typography.css"><link rel="stylesheet" href="../assets/v2/landing-base.css"><link rel="stylesheet" href="../assets/v2/space.css"><link rel="stylesheet" href="../assets/v2/detail-base.css"><link rel="stylesheet" href="../assets/v2/tokens.css"><link rel="stylesheet" href="../assets/v2/design.css"><link rel="stylesheet" href="../assets/v2/detail-layout.css"><script src="../assets/viewport-tokens.js"></script><script defer src="../assets/v2/detail.js"></script><link rel="stylesheet" href="../assets/scrollbars.css?v=20261207-idle"><script defer src="../assets/scrollbars.js?v=20261207-idle"></script></head>
<body class="matrix-page product-detail-page matrix-v2 detail-editorial${landing?' detail-landing':''}" data-product="${p.id}" data-template="${p.kind}">
<a class="skip-link" href="#overview">跳至主要内容</a>
<div class="cosmos" aria-hidden="true"><div class="space-gradient"></div><div class="distant-stars"></div><div class="solar-aura"></div><div class="solar-rays"></div><div class="sun-position"><img class="sun-image" src="../assets/brand/xihe-sun.png" width="1254" height="1254" alt="" decoding="async"></div></div>
<header class="matrix-header"><div class="matrix-header-inner page-width"><a class="matrix-brand" href="../landing-v2.html#matrix" aria-label="曜灵首页"><span class="brand-name">曜灵</span></a><nav class="matrix-nav" aria-label="页面导航"><a href="#overview" class="is-current" aria-current="location">概览</a>${p.workflow?'<a href="#workflow">工作方式</a>':''}<a href="#capabilities">${esc(sectionTitle)}</a>${hasResearch?'<a href="#research">研究成果</a>':''}</nav><a class="detail-back" href="../landing-v2.html#matrix">返回首页</a></div></header>
<main>
<section class="product-introduction page-width" id="overview" aria-labelledby="productTitle">
${landing?`<div class="hero-heading"><p class="product-family">钙钛矿智能设计矩阵</p><div class="detail-title-row"><h1 id="productTitle">${esc(p.title)}</h1>${p.available?'':'<span class="product-state is-planned">即将呈现</span>'}</div><p class="hero-description"${p.heroSummaryIsSource?' data-source-text':''}>${esc(p.heroSummary)}</p>${p.available?`<div class="hero-actions"><a class="v2-button primary" href="${esc(p.useUrl)}">${esc(p.useLabel)}</a></div>`:''}</div>`:`<div class="editorial-hero"><div class="editorial-hero-copy"><p class="product-family">钙钛矿智能设计矩阵</p><div class="detail-title-row"><h1 id="productTitle">${esc(p.title)}</h1>${p.available?'':'<span class="product-state is-planned">即将呈现</span>'}</div><div class="source-lead source-prose">${intro}</div>${p.available?`<div class="platform-entry"><div class="detail-actions"><a class="detail-use" href="${esc(p.useUrl)}">${esc(p.useLabel)}</a>${p.status||p.releaseLabel===false?'':'<span class="detail-release">内测版本</span>'}</div>${p.status?`<div class="platform-note source-prose">${p.status.map(source).join('')}</div>`:''}</div>`:''}</div></div>`}
${p.workflow?'':map}
${p.image?figure(p.image):''}
${p.brief&&!p.workflow?brief(p):''}
</section>${p.workflow?'\n'+map:''}
<section class="editorial-capabilities page-width${p.contentLayout==='prose'?' is-prose':''}" id="capabilities" aria-labelledby="capabilitiesTitle">
<div class="${landing?'section-title':'capabilities-heading'}"><h2 id="capabilitiesTitle">${esc(sectionTitle)}</h2></div>
<div class="chapter-content">${p.chapters.map((c,i)=>c.presentation?member(c,i):p.contentLayout==='illustrated-prose'?`<div class="knowledge-layout" id="${chapterId(i)}"><div class="source-prose">${c.paragraphs.map(source).join('')}</div>${c.image?figure(c.image):''}</div>`:p.contentLayout==='prose'?`<div class="source-prose" id="${chapterId(i)}">${c.paragraphs.map(source).join('')}${c.image?figure(c.image):''}</div>`:`<article class="source-chapter" id="${chapterId(i)}" aria-labelledby="heading-${i+1}"><header class="${landing?'product-row-heading':'chapter-heading'}"><h3 id="heading-${i+1}">${esc(c.title)}</h3></header><div class="source-prose${landing?' product-description':''}">${c.paragraphs.map(source).join('')}</div>${c.image?figure(c.image):''}</article>`).join('')}
${p.citation?`<div class="source-citation">${source(p.citation.text)}<a href="https://doi.org/${esc(p.citation.doi)}" target="_blank" rel="noopener">DOI：${esc(p.citation.doi)} <span aria-hidden="true">↗</span></a></div>`:''}
</div></section>
${hasResearch?`<section class="editorial-research page-width" id="research" aria-labelledby="researchTitle"><div class="${landing?'section-title':'research-heading'}">${landing?'':`<p class="product-family">${esc(research.doi==='10.1126/science.aef1620'?'Science':'Advanced Energy Materials')}</p>`}<h2 id="researchTitle">研究成果</h2></div><div class="research-content">${research.facts?`<dl class="research-facts">${research.facts.map(([v,l])=>`<div><dt>${esc(v)}</dt><dd>${esc(l)}</dd></div>`).join('')}</dl>`:''}<div class="source-prose">${research.paragraphs.map(source).join('')}</div><div class="source-citation">${source(research.citation)}<a href="https://doi.org/${esc(research.doi)}" target="_blank" rel="noopener">DOI：${esc(research.doi)} <span aria-hidden="true">↗</span></a></div></div></section>`:''}
</main>
<footer class="matrix-footer">${pagination(p)}</footer>
</body></html>
`,path.join(root,'products-v2',p.id+'.html'));
}
(async()=>{
  const media=path.join(root,'assets/v2/media');fs.mkdirSync(media,{recursive:true});
  const images=data.products.flatMap(p=>[p.image,p.workflow?.image,...p.chapters.map(c=>c.image)]).filter(Boolean);
  for(const img of images){
    const dest=path.join(media,img.file);
    const original=path.join(process.env.PVK_SOURCE_DIR||path.dirname(data.source.origin),'图片和附件',img.source);
    if(!process.argv.includes('--check') && fs.existsSync(original))await sharp(original).webp({quality:95,effort:6}).toFile(dest);
    sizes[img.file]=await sharp(dest).metadata();
  }
  for(const p of data.products){
    const snapshot=normalize(fs.readFileSync(path.join(root,'assets/v2',data.source.file),'utf8'));
    for(const paragraph of p.sourceParagraphs)assert(snapshot.includes(normalize(paragraph)),p.id+' paragraph not in source export');
    const prose=p.lead+(p.intro||[]).join('')+p.chapters.flatMap(c=>c.paragraphs).join('')+(p.status||[]).join('')+(p.research?p.research.paragraphs.join('')+p.research.citation:'')+(p.citation?.text||'');
    let original=p.sourceParagraphs.join('');
    for(const edit of p.sourceEdits||[]){
      assert(original.includes(edit.original),'Deduplication must reference exact original text');
      if(edit.type==='punctuation')assert(edit.reason && edit.original.replace(/[，。]/g,'')===edit.replacement.replace(/[，。]/g,''),'Paragraph splitting may only change sentence punctuation');
      else if(edit.type==='omission')assert(edit.replacement==='' && edit.reason,'An omission must record the user request');
      else assert(edit.replacement.endsWith('。') && edit.original.startsWith(edit.replacement.slice(0,-1)),'Only a recorded repeated suffix may be removed');
      original=original.replace(edit.original,edit.replacement);
    }
    let remainder=normalize(original);
    const displayed=[...p.heroSummary?(p.heroSummaryIsSource?[p.heroSummary]:[]):[p.lead,...p.intro||[]],...p.mapSourceText?p.map.map(g=>g.description):[],...p.chapters.flatMap(c=>c.paragraphs),...p.status||[],...p.research?.paragraphs||[],...p.research?[p.research.citation]:[],...p.citation?[p.citation.text]:[]];
    if(p.contentMode==='source-summary'){
      assert.deepEqual(p.summaryEvidence.map(item=>item.text),[p.heroSummary,...p.chapters.flatMap(c=>c.paragraphs)],p.id+' every edited paragraph has a source mapping');
      for(const item of p.summaryEvidence){
        assert(item.sourceParagraphs.length>0,p.id+' summary requires source evidence');
        for(const index of item.sourceParagraphs)assert(p.sourceParagraphs[index],p.id+' source paragraph must exist');
      }
      if(p.brief){
        assert(p.sourceParagraphs[p.brief.sourceParagraph].includes(p.brief.evidence||p.brief.title),p.id+' brief heading has source evidence');
        for(const item of p.brief.items)assert(p.sourceParagraphs[item.sourceParagraph].includes(item.description),p.id+' decision criteria come from source');
      }
      if(p.workflow?.process){
        if(p.workflow.quote)assert(p.sourceParagraphs[p.workflow.quote.sourceParagraph].includes(p.workflow.quote.text),p.id+' workflow question quotes the original source');
        for(const step of p.workflow.process)assert(p.sourceParagraphs[step.sourceParagraph].includes(step.evidence),p.id+' process stage requires original evidence');
      }
    }else{
    for(const text of displayed){
      const fragment=normalize(text);
      assert(remainder.includes(fragment),p.id+' source fragment missing or duplicated');
      remainder=remainder.replace(fragment,'');
    }
    assert.equal(remainder,'',p.id+' must preserve all source content except documented duplicate text');
    }
    const corpus=p.sourceParagraphs.join('')+p.chapters.map(c=>c.title).join('');
    assert.equal(p.map.length,3,p.id+' must present three distinct key points');
    for(const g of p.map){
      assert(corpus.includes(g.title),p.id+' unsupported map title: '+g.title);
      assert(p.sourceParagraphs[g.sourceParagraph]?.includes(g.description),p.id+' key point must quote its recorded source paragraph');
    }
    if(p.workflow?.description)assert(p.sourceParagraphs[p.workflow.sourceParagraph]?.includes(p.workflow.description),p.id+' workflow description must quote its recorded source paragraph');
    if(p.workflow?.inputOutput){const io=p.workflow.inputOutput;for(const evidence of [io.inputEvidence,io.outputEvidence,io.support])assert(corpus.includes(evidence),p.id+' input/output requires original evidence');}
    if(p.workflow?.stages){
      assert.equal(p.workflow.stages.length,3,p.id+' workflow has three stages');
      for(const stage of p.workflow.stages){
        for(const label of [stage.title,stage.status,...stage.items].filter(Boolean))assert(p.sourceParagraphs[stage.sourceParagraph]?.includes(label),p.id+' workflow label requires exact source evidence: '+label);
      }
    }
    if(p.workflow?.cards){
      assert.equal(p.workflow.cards.length,2,p.id+' workflow has two directed stages');
      const details=p.chapters.flatMap(c=>c.paragraphs).join('');
      assert(corpus.includes(p.workflow.connection)&&details.includes(p.workflow.connection),p.id+' workflow connection is supported by source and details');
      for(const card of p.workflow.cards)for(const item of card.items){
        assert(p.sourceParagraphs[card.sourceParagraph]?.includes(item),p.id+' workflow item must quote its recorded source paragraph');
        assert(details.includes(item),p.id+' workflow item must be explained in the detailed capabilities');
      }
    }
    for(const c of p.chapters.filter(c=>c.presentation)){
      assert.deepEqual([0,...c.presentation.blocks.flatMap(g=>g.paragraphs),...(c.presentation.note||[])],c.paragraphs.map((_,i)=>i),c.title+' complete original member prose in order');
      for(const block of c.presentation.blocks)if(block.title)assert(c.paragraphs.join('').includes(block.title),c.title+' unsupported heading: '+block.title);
    }
    const file=path.join(root,'products-v2',p.id+'.html');
    if(process.argv.includes('--check'))assert.equal(fs.readFileSync(file,'utf8'),template(p),p.id+' stale template');
    else fs.writeFileSync(file,template(p));
  }
  console.log('PASS: 6 independent V2 pages; source wording or explicitly mapped summaries; source-derived visual labels.');
})().catch(e=>{console.error(e);process.exitCode=1;});
