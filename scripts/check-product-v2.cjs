const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {products}=require('../assets/v2/product-content.json');
const base=process.env.PVK_TEST_URL||'http://127.0.0.1:8843';
const normalize=s=>s.replace(/\\([\[\]._*\-])/g,'$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'$1').replace(/\*/g,'').replace(/\s+/g,'');
(async()=>{
 const source=normalize(fs.readFileSync('assets/v2/source-document.md','utf8'));
 for(const p of products)for(const text of p.sourceParagraphs)assert(source.includes(normalize(text)),p.id+' source paragraph must exist in supplied export');
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const page=await browser.newPage();const errors=[],report=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/landing-v2.html');
 const order=await page.locator('#products .product-row').evaluateAll(rows=>rows.map(row=>row.dataset.product));
 fs.mkdirSync('artifacts/v2/details',{recursive:true});
 for(const p of products){
  for(const width of [1280,1366,1440,1441,1920,2560]){
   await page.setViewportSize({width,height:width===1366?580:900});
   await page.goto(`${base}/products-v2/${p.id}.html`);
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{i.loading='eager';await i.decode().catch(()=>{});}));});
   const state=await page.evaluate(()=>({
    overflow:document.documentElement.scrollWidth>innerWidth,
    text:[...document.querySelectorAll('[data-source-text]')].map(e=>e.textContent).join(''),
    tier:getComputedStyle(document.documentElement).getPropertyValue('--viewport-tier').trim(),
    clipped:[...document.querySelectorAll('h1,h2,h3,h4,.source-prose,.source-citation,.matrix-header-inner,.capability-node,.product-pagination a,.pagination-copy,.member-flow > li,.member-metrics dt,.member-metrics dd')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),
    images:[...document.images].filter(e=>!e.complete||!e.naturalWidth).map(e=>e.src),
    sourceImages:[...document.querySelectorAll('.source-figure img')].map(e=>({fit:getComputedStyle(e).objectFit,ratio:e.width/e.height,natural:e.naturalWidth/e.naturalHeight})),
    template:document.body.dataset.template,
    headers:[...document.querySelectorAll('h1')].length,
    columns:[...document.querySelectorAll('.capability-node')].map(e=>({x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,w:e.getBoundingClientRect().width})),
    height:document.documentElement.scrollHeight
   }));
   const expectedText=(p.heroSummary?(p.heroSummaryIsSource?p.heroSummary:''):p.lead+(p.intro||[]).join(''))+(p.status||[]).join('')+(p.mapSourceText?p.map.map(g=>g.description).join(''):'')+p.chapters.flatMap(c=>c.paragraphs).join('')+(p.research?p.research.paragraphs.join('')+p.research.citation:'')+(p.citation?.text||'');
   assert.equal(state.text,expectedText,p.id+' complete source-derived prose in the intended reading order');
   assert.equal(state.overflow,false,p.id+' page overflow '+width);assert.deepEqual(state.clipped,[],p.id+' clipped text '+width);assert.deepEqual(state.images,[],p.id+' image loading');
   assert.equal(state.tier,width<=1440?'small':'large');assert.equal(state.template,p.kind);assert.equal(state.headers,1);
   const points=page.locator('.capability-node');
   if(p.workflow?.cards){
    assert.equal(await points.count(),0,'Directed workflow replaces the overview cards');
    const cards=page.locator('.workflow-card');
    assert.equal(await cards.count(),2,'Two connected workflow stages');
    assert.deepEqual(await cards.locator('li').allTextContents(),p.workflow.cards.flatMap(c=>c.items),'Workflow uses concrete source-derived items');
    assert.equal(await cards.locator('p,dl').count(),0,'Workflow cards avoid duplicate descriptions');
    assert.equal(await cards.locator('li > svg[aria-hidden="true"]').count(),6,'Each workflow item has a decorative V1-style icon');
    for(const icon of await cards.locator('li > svg').all()){
     assert.equal(await icon.getAttribute('width'),'22','Icons have safe intrinsic width before styles load');
     assert.equal(await icon.getAttribute('height'),'22','Icons have safe intrinsic height before styles load');
     const size=await icon.boundingBox();assert.equal(size.width,22);assert.equal(size.height,22);
    }
    assert.deepEqual(await cards.locator('h3').evaluateAll(nodes=>nodes.map(e=>getComputedStyle(e,'::before').content)),['none','none'],'No title accent strips');
    const flow=await page.locator('.workflow-cards').evaluate(el=>{
     const [left,arrow,right]=[...el.children].map(e=>e.getBoundingClientRect());
     const line=el.querySelector('.workflow-card-arrow').getBoundingClientRect();
     const secondItems=[...el.querySelectorAll('.workflow-card li:nth-child(2) span')].map(e=>e.getBoundingClientRect());
     const panel=el.getBoundingClientRect();
     return {sameRow:Math.abs(left.y-right.y)<1,separate:left.right<arrow.x&&arrow.right<right.x,centered:secondItems.every(r=>Math.abs(line.y+line.height/2-(r.y+r.height/2))<1),compact:panel.height<290&&panel.width<=1120,clipped:[...el.querySelectorAll('h3,li,.workflow-bridge p')].some(e=>e.scrollWidth>e.clientWidth+1)};
    });
    assert(flow.sameRow&&flow.separate&&flow.centered,'Workflow connector aligns with both second items');
    assert(flow.compact,'Workflow panel stays compact');
    assert.equal(flow.clipped,false,'Workflow labels and prose fit');
    assert.equal(await page.locator('.workflow-bridge p').textContent(),p.workflow.connection,'Connection caption comes from original source');
    assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(e=>getComputedStyle(e).borderTopWidth)),['0px','0px'],'Stages share one container instead of separate cards');
    const figure=await page.locator('#workflow .source-figure').boundingBox();
    assert(figure.width<=920&&figure.y>=(await cards.last().boundingBox()).y+(await cards.last().boundingBox()).height,'Original figure is compact and follows both stages');
   }else if(p.workflow?.stages){
    assert.equal(await points.count(),3,'Three source-backed workflow stages');
    assert.deepEqual(await points.locator('h3').allTextContents(),p.workflow.stages.map(s=>s.title));
    assert.deepEqual(await points.locator('li').allTextContents(),p.workflow.stages.flatMap(s=>s.items));
    assert.deepEqual(await points.locator('.workflow-stage-status').allTextContents(),['正在开发','规划引入'],'Keep development and planned prediction states visible');
    assert(state.columns.every(column=>Math.abs(column.y-state.columns[0].y)<1),'Workflow stays left to right');
    assert.equal(await page.locator('#overview .capability-map').count(),0,'Overview remains continuous');
    assert.equal(await page.locator('#capabilities .source-chapter').count(),3,'Three complete capability sections');
    assert.equal(await page.locator('.source-figure,.hero-actions').count(),0,'No invented image or live platform entry');
   }else if(p.overviewMap===false){
    assert.equal(await points.count(),0,'No forced summary cards');
    if(p.workflow?.process){
      assert.equal(await page.locator('#workflow .sam-process').count(),1,'One process diagram inside workflow');
      assert.equal(await page.locator('#overview .design-brief').count(),0,'Decision brief moves out of hero');
      assert.equal(await page.locator('#workflow .design-brief').count(),1,'Process and decision criteria share the workflow section');
      assert.deepEqual(await page.locator('.sam-stage h3').allTextContents(),p.workflow.process.map(step=>step.title));
      assert.equal(await page.locator('.sam-stage-status').count(),0,'No status label row in the process diagram');
      assert.equal(await page.locator('.sam-question').textContent(),'“'+p.workflow.quote.text+'”','The original design question stays as a lightweight quote');
      assert.equal((await page.locator('#workflow').textContent()).split(p.workflow.quote.text).length-1,1,'The design question is displayed once');
      assert.equal(await page.locator('.sam-stage:last-child .sam-stage-detail').count(),0,'The final stage avoids repeating the candidate criteria');
      const process=await page.locator('.sam-process').evaluate(el=>{const r=el.getBoundingClientRect();return {height:r.height,rows:[...el.querySelectorAll('.sam-stage')].map(e=>e.getBoundingClientRect().top),overflow:[...el.querySelectorAll('h3,p')].some(e=>e.scrollWidth>e.clientWidth+1)};});
      assert(process.height<320&&!process.overflow&&process.rows.every(y=>Math.abs(y-process.rows[0])<1),'Process fits one compact left-to-right row');
      assert.equal(await page.locator('.sam-connector').count(),3,'Four stages connect with three directional lines');
    }else assert.equal(await page.locator('#workflow,.matrix-nav a[href="#workflow"]').count(),0,'No forced workflow section or navigation');
    assert.equal(await page.locator('#capabilities .source-chapter').count(),3,'Three coherent capability sections');
    assert.equal(await page.locator('.source-figure,.hero-actions').count(),0,'No invented image or platform entry');
    assert(p.heroSummary.includes('SAM Design')&&p.heroSummary.includes('候选'),'Overview explains the agent and its intended value');
    if(p.brief){
      assert.equal(await page.locator('#designBriefTitle').textContent(),p.brief.title);
      assert.deepEqual(await page.locator('.design-brief dd').allTextContents(),p.brief.items.map(item=>item.description));
      const geometry=await page.locator('.design-brief').evaluate(el=>{const r=el.getBoundingClientRect();return {bottom:r.bottom,height:r.height,items:[...el.querySelectorAll('dl > div')].map(item=>item.getBoundingClientRect().top),overflow:[...el.querySelectorAll('h2,h3,dt,dd')].some(item=>item.scrollWidth>item.clientWidth+1)};});
      assert(geometry.height<220&&!geometry.overflow,'Decision brief stays compact and readable');
      assert(geometry.items.every(y=>Math.abs(y-geometry.items[0])<1),'Decision criteria remain parallel');
      assert(geometry.bottom<(await page.locator('#capabilities').boundingBox()).y,'Decision brief precedes capabilities');
    }
    assert(state.text.includes('正在开发')&&state.text.includes('规划引入'),'Preserve development boundaries in the detailed copy');
   }else if(!p.workflow?.inputOutput){
   assert.equal(await points.count(),3,'Three distinct key points');
   assert.equal(await points.locator('ul,li').count(),0,'No nested keyword lists inside key points');
   assert.deepEqual(await points.locator(':scope > p').allTextContents(),p.map.map(point=>point.description),'Key points preserve their exact source excerpts');
   assert(state.columns.every(column=>Math.abs(column.y-state.columns[0].y)<1),'Key points remain in one left-to-right row');
   for(let i=1;i<state.columns.length;i++)assert(state.columns[i].x>state.columns[i-1].x+state.columns[i-1].w,'Key points remain separate');
   const connectors=await points.evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node,'::before').content));
   assert.equal(connectors.filter(value=>value==='"→"').length,p.parallel?0:2,'Only ordered relationships receive left-to-right arrows');
   }else{
    assert.equal(await points.count(),0,'Input/output workflow replaces the three overview cards');
    assert.deepEqual(await page.locator('.workflow-io h3').allTextContents(),['输入','输出']);
    assert.equal(await page.locator('.workflow-io-arrow').textContent(),'→');
   }
   for(const img of state.sourceImages){assert.equal(img.fit,'contain');assert(Math.abs(img.ratio-img.natural)<.02,'Preserved source image proportions');}
   assert.equal(await page.locator('.chapter-index,.chapter-number,.editorial-hero-art,[aria-label="内容目录"]').count(),0,'No local directory, chapter number or product icon');
   assert.equal(await page.locator('#source-figure,#figureTitle,.source-visual,figcaption').count(),0,'Figures have no standalone chapter or title');
   assert.equal(await page.locator('#capabilitiesTitle').textContent(),p.sectionTitle);
   assert.equal(await page.locator('#overview > .matrix-introduction,.editorial-status,#statusTitle').count(),0,'No interrupted introduction or standalone status section');
   assert.equal(await page.locator(p.typography==='landing'?'#overview .hero-description':'#overview .source-lead').textContent(),p.heroSummary||p.lead+(p.intro||[]).join(''),'Introductory text stays together before the diagram');
   if(p.heroSummary){
    if(p.workflow)assert.equal(await page.locator('#workflowTitle').textContent(),p.workflow.title);
    if(p.contentLayout!=='illustrated-prose')assert.deepEqual(await page.locator('.source-chapter > header h3').allTextContents(),p.chapters.map(c=>c.title));
    if(p.id==='overall'){
     assert.deepEqual(await page.locator('.research-facts dd').allTextContents(),['连续运行温度','连续运行时长','初始效率保持率']);
     assert((await page.locator('#research [data-source-text]').allTextContents()).join('').includes('在100℃下连续运行1000小时后保持97%的初始效率'),'Research keeps measurement conditions');
    }
    assert.equal(await page.locator('.platform-note,.detail-release').count(),0,'Requested version copy stays removed');
   }
   if(p.id==='literature'){
    assert.equal(await page.locator('#overview .product-state').textContent(),'即将呈现');
    assert.equal(await page.locator('#overview .hero-actions').count(),0,'Unavailable product has no platform entry');
    assert.equal(await page.locator('#workflow .source-figure').count(),1,'Original figure belongs to the workflow');
    assert.equal(await page.locator('#capabilities .source-figure').count(),0,'No duplicate source figure');
    assert.equal(await page.locator('#workflow [data-source-text]').count(),0,'Workflow stays concise; complete source belongs to capabilities');
    assert.equal(await page.locator('#capabilities .source-chapter').count(),3,'Three substantive core capabilities');
   }
   if(p.status){
    assert.equal(await page.locator('.platform-entry .platform-note [data-source-text]').allTextContents().then(t=>t.join('')),p.status.join(''),'Release information stays with the platform link');
    assert.equal(await page.locator('.platform-entry h2,.platform-entry h3').count(),0,'Release note has no separate heading');
   }
   if(p.kind==='agent'&&!['prose','illustrated-prose'].includes(p.contentLayout)){
    assert(p.chapters.length>=2,p.id+' core capabilities contain multiple genuine capabilities');
    assert(!p.chapters.some(c=>/内测|版本/.test(c.title)),p.id+' release status is not a capability');
   }
   if(p.image){
    assert.equal(await page.locator('#overview > .source-figure img').count(),1,'Product figure belongs to its overview');
   }
   if(p.kind==='matrix'){
    assert.equal(await page.locator('.matrix-member').count(),p.chapters.length,'Every matrix member has its own internal structure');
    for(let i=0;i<p.chapters.length;i++){
     const member=page.locator('#chapter-'+(i+1));
     assert.equal(await member.locator('[data-source-text]').allTextContents().then(t=>t.join('')),p.chapters[i].paragraphs.join(''),'Member paragraphs remain complete and in order');
     assert.equal(await member.locator('h4').count(),p.chapters[i].presentation.blocks.filter(b=>b.title).length,'Only essential member headings remain');
     assert(await member.locator('h4').count()<=2,'Avoid excessive member heading levels');
     const layout=await member.evaluate(el=>({border:getComputedStyle(el).borderTopWidth,background:getComputedStyle(el).backgroundColor,reading:el.querySelector('.member-reading').getBoundingClientRect().width,width:el.getBoundingClientRect().width,gap:parseFloat(getComputedStyle(el.parentElement).rowGap)}));
     if(i>0)assert(parseFloat(layout.border)>=1,'Member separator remains visible');
     assert.equal(layout.background,'rgba(0, 0, 0, 0)','Members are not enclosed in cards');
     assert(layout.gap>=80,'Separate members with generous section spacing');
     assert(Math.abs(layout.reading-layout.width)<1,'Related detail panels share the member content width');
     const panels=await member.locator('.member-block').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,border:parseFloat(getComputedStyle(el).borderTopWidth)};}));
     assert.equal(panels.length,2,'Each member has two meaningful detail groups');
     assert(panels.every(panel=>panel.border>=1),'Detail groups have visible boundaries');
     assert(Math.abs(panels[0].y-panels[1].y)<1&&panels[1].x>panels[0].right,'Related details form one clear reading row');
     if(p.chapters[i].image){
      const intro=await member.locator('.member-intro').evaluate(el=>{
       const copy=el.querySelector('.member-intro-copy').getBoundingClientRect(),img=el.querySelector('figure').getBoundingClientRect(),detail=el.nextElementSibling.getBoundingClientRect();
       return {imageWidth:img.width,beside:img.left>=copy.right,detailsBelow:detail.top>=Math.max(copy.bottom,img.bottom)};
      });
      assert(intro.imageWidth<=460,'Image remains compact');assert(intro.beside&&intro.detailsBelow,'Introduction and image precede details');
     }
    }
    assert.equal(await page.locator('.member-flow,.member-metrics,.member-sections').count(),0,'No fragmented flow, metric or multicolumn modules');
    if(p.id==='simulation'){
     assert.equal(await page.locator('#research').count(),1,'One shared research section');
     assert.equal(await page.locator('#research [data-source-text]').evaluateAll(nodes=>nodes.map(n=>n.textContent).join('').match(/成果发表于/g)?.length||0),1,'Publication statement appears once');
     assert.equal(await page.locator('.matrix-member').evaluateAll(nodes=>nodes.filter(n=>n.textContent.includes('成果发表于')).length),0,'No repeated publication details inside members');
    }
   }
   const current=order.indexOf(p.id);
   assert.equal(await page.locator('footer .product-pagination').count(),1,'Product navigation is integrated into the footer');
   assert.equal(await page.locator('body > .product-pagination,.matrix-footer-top').count(),0,'No separate navigation strip or back-to-top control');
   for(const [rel,offset] of [['prev',-1],['next',1]]){
    const adjacent=order[(current+offset+order.length)%order.length];
    assert.equal(await page.locator(`.product-pagination a[rel="${rel}"]`).getAttribute('href'),`./${adjacent}.html`,'Homepage order and circular neighbors');
   }
   if([1280,1920].includes(width))await page.screenshot({path:`artifacts/v2/details/${p.id}-${width}.png`,fullPage:true});
   report.push({id:p.id,width,tier:state.tier,height:state.height});
  }
  // Links and short-window keyboard interaction use the same shared template.
  await page.setViewportSize({width:1280,height:580});await page.goto(`${base}/products-v2/${p.id}.html`);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.keyboard.press('Tab');assert(await page.locator('.skip-link').evaluate(e=>e===document.activeElement),'Keyboard skip link');
  await page.keyboard.press('Enter');
  if(p.workflow){
   await page.locator('.matrix-nav a[href="#workflow"]').focus();await page.keyboard.press('Enter');
   await page.waitForFunction(()=>document.querySelector('.matrix-nav [aria-current]')?.textContent==='工作方式');
  }
  await page.locator('.matrix-nav a[href="#capabilities"]').focus();await page.keyboard.press('Enter');
  await page.waitForFunction(label=>document.querySelector('.matrix-nav [aria-current]')?.textContent===label,p.sectionTitle);
  assert.equal(await page.locator('.matrix-nav [aria-current]').textContent(),p.sectionTitle,p.id+' section navigation');
  const top=await page.locator('#capabilities').evaluate(e=>e.getBoundingClientRect().top);
  const headerBottom=await page.locator('.matrix-header').evaluate(e=>e.getBoundingClientRect().bottom);
  assert(top>=headerBottom-1,p.id+' anchor hidden behind header');
  await page.getByRole('link',{name:'返回首页',exact:true}).click();await page.waitForURL('**/landing-v2.html#matrix');
 }
 // Traverse both directions around the complete ring, including both boundaries.
 for(const rel of ['next','prev']){
  await page.goto(base+'/products-v2/'+order[0]+'.html');
  for(let step=1;step<=order.length;step++){
   await page.locator(`.product-pagination a[rel="${rel}"]`).focus();await page.keyboard.press('Enter');
   const index=((rel==='next'?step:-step)+order.length)%order.length;
   await page.waitForURL(`**/products-v2/${order[index]}.html`);
  }
 }
 assert.deepEqual(errors,[],'Runtime errors');fs.writeFileSync('artifacts/v2/details/report.json',JSON.stringify(report,null,2));
 await browser.close();console.log('PASS: 6 pages × 6 viewport widths; source-derived prose and documented deduplication; clear member boundaries; source images; keyboard and short-window navigation.');
})().catch(e=>{console.error(e);process.exit(1)});
