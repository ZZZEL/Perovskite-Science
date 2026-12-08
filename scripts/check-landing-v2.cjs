const {createRequire}=require('node:module');
const req=createRequire(process.cwd()+'/scripts/check-product-pages.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=req('playwright-core');
(async()=>{
 const v2Only=process.argv.includes('--v2-only');
 if(!v2Only){
  const baseline=JSON.parse(fs.readFileSync('assets/v2/v1-baseline.json'));
  for(const [p,h] of Object.entries(baseline))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),h,'V1 modified: '+p);
 }else console.log('V2-only validation: historical V1 hash snapshot is excluded.');
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const errors=[],reports=[]; const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.PVK_TEST_URL || 'http://127.0.0.1:8843';
 fs.mkdirSync('artifacts/v2',{recursive:true});
 for(const width of [1280,1366,1440,1441,1920,2560]){
  await page.setViewportSize({width,height:width===1366?768:1066});
  await page.goto(base+'/landing-v2.html');await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{i.loading='eager';await i.decode().catch(()=>{});}));});
  const r=await page.evaluate(()=>{
   const all=s=>[...document.querySelectorAll(s)], rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
   return {width:innerWidth,content:rect(document.querySelector('#products')),overflow:document.documentElement.scrollWidth>innerWidth,cardOverflows:all('#products h3,.product-row-heading,.product-row-actions,.product-description,.research-flow h2,.research-flow li > p,.research-flow .flow-role').filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim()),cards:all('.research-flow li').map(rect),sections:all('main>section').map(e=>({id:e.id,...rect(e)})),products:all('#products .product-row').map(rect),images:all('img').filter(e=>!e.complete||!e.naturalWidth).map(e=>e.src),tier:getComputedStyle(document.documentElement).getPropertyValue('--viewport-tier').trim(),layers:all('[data-device-layer]').length,stars:all('.distant-star').length};
  });
  assert.equal(await page.locator('#research,.matrix-nav a[href="#research"]').count(),0,'Homepage only introduces products');assert.equal(r.sections.length,3);reports.push(r);
  assert.equal(await page.locator('#heroDevice,#matrixOrbits,.matrix-node').count(),0,'Excluded brief must not dictate the design');assert.equal(await page.locator('#products > .product-list > .product-row').count(),6);assert.equal(await page.locator('#products .knowledge-facts,#products .scale-flow,#products .characterization-list').count(),0);assert.equal(await page.locator('#products .product-link').count(),6);const anatomy=await page.locator('.product-row').evaluateAll(rows=>rows.map(row=>[...row.children].map(child=>child.className).join('|')));assert.equal(new Set(anatomy).size,1,'All six products share the same structure');assert.equal(await page.locator('#products .product-state').count(),4);assert.equal(await page.locator('#products .product-use').count(),2);assert.equal(r.overflow,false,'Page overflow '+width);assert.deepEqual(r.cardOverflows,[],'Text overflow '+width);assert.equal(r.layers,5);assert.equal(r.stars,18);assert.equal(r.tier,width<=1440?'small':'large');assert.deepEqual(r.images,[],'Loaded images');
  for(const product of r.products){assert(product.x>=r.content.x-1&&product.right<=r.content.right+1,'product outside content');}for(let i=1;i<r.products.length;i++)assert(r.products[i].y>=r.products[i-1].bottom-1,'overlapping product rows');
  for(let i=0;i<r.cards.length;i++){assert(r.cards[i].x>=r.content.x-1&&r.cards[i].right<=r.content.right+1,'hero outside content');for(let j=i+1;j<r.cards.length;j++){const a=r.cards[i],b=r.cards[j];assert(!(a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y),'overlapping cards '+width);}}
  if([1280,1441,1920].includes(width))await page.screenshot({path:'artifacts/v2/home-'+width+'.png',fullPage:true});
 }
 for(const size of [{width:1280,height:580},{width:1920,height:720}]){await page.setViewportSize(size);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Short window overflow');}
 const products=JSON.parse(fs.readFileSync('assets/product-pages.json')).products;
 for(const p of products){const sourceCopy=await page.locator('#products').textContent();assert(sourceCopy.includes(p.summary),p.id+' source summary');}
 for(const p of products){
  await page.setViewportSize({width:1280,height:900});await page.goto(base+'/products-v2/'+p.id+'.html');await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{i.loading='eager';await i.decode().catch(()=>{});}));});
  const data=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,text:document.body.textContent,back:[...document.querySelectorAll('a')].filter(a=>a.textContent==='返回首页').map(a=>a.getAttribute('href')),images:[...document.querySelectorAll('main img')].map(e=>({src:e.src,loaded:!!e.naturalWidth,fit:getComputedStyle(e).objectFit,displayRatio:e.width/e.height,naturalRatio:e.naturalWidth/e.naturalHeight}))}));
  assert.equal(await page.locator('.detail-feature.matrix-glass-card,.detail-workflow.matrix-glass-card,.detail-image.matrix-glass-card').count(),0,p.id+' open presentation');assert.equal(data.overflow,false,p.id+' overflow');
  const original=require('../assets/v2/product-content.json').products.find(entry=>entry.id===p.id);
  const displayed=(original.heroSummary?'':original.lead+(original.intro||[]).join(''))+(original.status||[]).join('')+(original.mapSourceText?original.map.map(g=>g.description).join(''):'')+original.chapters.flatMap(c=>c.paragraphs).join('')+(original.research?original.research.paragraphs.join('')+original.research.citation:'')+(original.citation?.text||'');
  assert.equal(await page.locator('[data-source-text]').evaluateAll(nodes=>nodes.map(node=>node.textContent).join('')),displayed,p.id+' complete source-derived text with documented deduplication');
  assert.equal(await page.locator('.capability-node').count(),original.workflow?.inputOutput||original.workflow?.cards||original.workflow?.process?0:3,p.id+' capability overview');
  if(original.workflow?.process)assert.equal(await page.locator('.sam-stage').count(),original.workflow.process.length,p.id+' process stages');
  if(original.workflow?.cards)assert.equal(await page.locator('.workflow-card').count(),2,p.id+' directed workflow');
  if(original.workflow?.inputOutput)assert.equal(await page.locator('.workflow-io').count(),1,p.id+' concise input/output workflow');
  for(const img of data.images){assert(img.loaded,img.src);assert.equal(img.fit,'contain');}
  for(const width of [1366,1440,1441,1920,2560]){await page.setViewportSize({width,height:768});const geometry=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,heads:[...document.querySelectorAll('h1,h2,h3,.matrix-header-inner')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)}));assert.equal(geometry.overflow,false,p.id+' page overflow '+width);assert.deepEqual(geometry.heads,[],p.id+' headings '+width);}await page.setViewportSize({width:1280,height:900});
  if(p.id==='overall')await page.screenshot({path:'artifacts/v2/overall-1280.png',fullPage:true});
 }
 await page.goto(base+'/landing-v2.html');
 const storageBefore=await page.evaluate(()=>JSON.stringify({...localStorage}));
 await page.keyboard.press('Tab');
 assert.equal(await page.locator('.skip-link').evaluate(e=>e===document.activeElement),true,'Keyboard skip link');
 await page.keyboard.press('Enter');
 await page.getByRole('link',{name:'探索产品矩阵',exact:true}).click();await page.waitForURL(/landing-v2\.html#products$/);
 await page.getByRole('link',{name:'查看整体设计智能体介绍',exact:true}).click();await page.waitForURL('**/products-v2/overall.html');
 await page.getByRole('link',{name:'返回首页',exact:true}).click();await page.waitForURL('**/landing-v2.html#matrix');
 await page.emulateMedia({reducedMotion:'reduce'});await page.getByRole('link',{name:'产品矩阵',exact:true}).focus();await page.keyboard.press('Enter');
 assert.equal(await page.locator('.matrix-nav .is-current').textContent(),'产品矩阵');
 assert.equal(await page.locator('.v2-button').first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s','Reduced motion');
 assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),storageBefore,'Browsing must preserve storage');
 assert.deepEqual(errors,[],'JavaScript errors');
 fs.writeFileSync('artifacts/v2/report.json',JSON.stringify(reports,null,2));console.log('PASS: '+(v2Only?'V2 scope; ':'V1 unchanged; ')+'six viewport widths; uniform product rows; migrated detail diagrams; full source prose; image loading; navigation and reduced motion.');
 console.log(reports.map(r=>({width:r.width,content:r.content.w,tier:r.tier,products:r.products.map(p=>p.h)})));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
