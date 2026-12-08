const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const base = process.env.PVK_TEST_URL || 'http://127.0.0.1:8843';
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const results=[];
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1000}}), errors=[];
    page.setDefaultTimeout(15000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/assets/vendor/lab-scene.js*',route=>route.abort());
    await page.goto(base+'/landing.html');
    await page.evaluate(()=>localStorage.setItem('matrix-preservation-check','keep'));
    const before=await page.evaluate(()=>({...localStorage}));
    await page.waitForFunction(()=>document.querySelectorAll('.orbit-node').length===4);
    assert.equal(await page.locator('.pair-link, #pairLinks, .card-index, .group-index, .product-number').count(),0);
    const cardCopy=await page.locator('.matrix-node, .product-card').allTextContents();
    assert.ok(cardCopy.every(text=>!/[A-Za-z0-9]/.test(text.replace(/GIWAXS|SEM|EL/g,''))));
    assert.equal(await page.locator('#motionToggle, .motion-toggle, .matrix-toolbar, .section-marker').count(),0);
    assert.equal(await page.locator('.header-actions, #accountToggle, #landingAccountMenu, .brand-divider').count(),0);
    await page.evaluate(()=>document.fonts.ready);
    const headerStyle=await page.locator('.matrix-nav').evaluate(el=>{
      const css=getComputedStyle(el),brand=getComputedStyle(document.querySelector('.matrix-brand .brand-name'));
      return {background:css.backgroundColor,border:css.borderTopWidth,font:brand.fontFamily,color:brand.color,loaded:document.fonts.check('700 26px "Xihe Header"','羲和')};
    });
    assert.equal(headerStyle.background,'rgba(0, 0, 0, 0)');
    assert.equal(headerStyle.border,'0px');
    assert.match(headerStyle.font,/Xihe Header/);
    assert.equal(headerStyle.loaded,true);
    assert.equal(headerStyle.color,'rgb(234, 195, 140)');
    const headerBackdrop=await page.locator('.matrix-header').evaluate(el=>{
      const css=getComputedStyle(el,'::before');
      return {blur:css.backdropFilter,mask:css.maskImage,background:css.backgroundImage,animation:css.animationName,transition:css.transitionProperty};
    });
    assert.equal(headerBackdrop.blur,'blur(10px)');
    assert.match(headerBackdrop.mask,/linear-gradient/);
    assert.match(headerBackdrop.background,/linear-gradient/);
    assert.equal(headerBackdrop.animation,'none');
    assert.deepEqual(await page.locator('.product-card h3').allTextContents(),['整体设计智能体','自动化实验智能体','多尺度仿真智能矩阵','文献智能体','生成式设计智能体','实验表征智能矩阵']);
    assert.equal(await page.locator('.product-state.is-available').count(),0);
    assert.doesNotMatch(await page.locator('#products').innerText(),/已上线/);
    assert.equal(await page.locator('.product-actions').count(),6);
    assert.deepEqual(await page.locator('.product-use').evaluateAll(links=>links.map(link=>link.getAttribute('href'))),['./index.html#home','./experiments.html#workbench']);
    assert.equal(await page.locator('.is-coming .product-use').count(),0);
    assert.equal(await page.locator('.product-state.is-planned').count(),4);
    assert.deepEqual(await page.locator('.product-state').allTextContents(),['即将呈现','即将呈现','即将呈现','即将呈现']);
    assert.equal(await page.locator('#productsTitle').textContent(),'产品矩阵');
    assert.equal(await page.locator('.eyebrow, .hero-heading br, .story-heading br, .section-title br').count(),0);
    const headingPairs='.hero-heading, .story-heading, .section-title';
    assert.ok(await page.locator(headingPairs).evaluateAll(groups=>groups.every(group=>group.children.length===2&&/^H[123]$/.test(group.children[0].tagName)&&group.children[1].tagName==='P')));
    assert.equal(await page.locator('.product-media[data-kind="illustration"] img').count(),6);
    assert.equal(await page.locator('.product-media[data-kind="interface"] img').count(),0);
    assert.deepEqual(await page.locator('.product-media img').evaluateAll(images=>images.slice(0,2).map(image=>image.getAttribute('src'))),['./assets/brand/agent-design.webp','./assets/brand/agent-lab.webp']);
    await page.locator('.product-media img').evaluateAll(images=>Promise.all(images.map(image=>{image.loading='eager';return image.decode();})));
    assert.deepEqual(await page.locator('.product-subtitle').allTextContents(),['多智能体科研平台','实验平台']);
    assert.equal(await page.locator('.product-intro > .product-positioning.product-members').count(),2);
    assert.equal(await page.locator('.product-body .product-members').count(),0);
    assert.deepEqual(await page.locator('.product-members span').allTextContents(),['原子仿真智能体','钙钛矿器件预测智能体','SEM测试智能体','EL测试智能体','GIWAXS测试智能体']);
    assert.equal(await page.locator('.product-intro > .product-positioning').count(),6);
    assert.equal(await page.locator('.product-body .product-positioning, .product-body .product-subtitle').count(),0);

    assert.equal(await page.locator('.product-media').count(),6);
    assert.equal(await page.locator('.product-preview, .product-art, .product-platform').count(),0);
    assert.ok(await page.locator('.product-card').evaluateAll(cards=>cards.every(card=>{
      const copy=card.querySelector('.product-copy');
      return card.children.length===2 && card.firstElementChild.classList.contains('product-media') &&
        [...copy.children].map(child=>child.className).join(',')==='product-content,product-actions' &&
        [...copy.querySelector('.product-content').children].map(child=>child.tagName).join(',')==='HEADER,DIV' &&
        copy.querySelector('.product-body').firstElementChild.classList.contains('product-description');
    })));

    assert.ok((await page.locator('.product-link').allTextContents()).every(text=>text.trim()==='查看介绍'));
    assert.deepEqual(await page.locator('.product-use').allTextContents(),['进入科研平台 →','进入实验平台 →']);
    assert.doesNotMatch(await page.locator('main').innerText(),/以光为引|两个产品已上线|六组协同能力|仅供参考|此为示例|下图展示/);

    const detailLinks=await page.locator('.product-link').evaluateAll(links=>links.map(link=>({url:link.href,target:link.target,rel:link.rel})));
    assert.equal(new Set(detailLinks.map(link=>new URL(link.url).pathname)).size,6);
    assert.ok(detailLinks.every(link=>/^\/products\/[a-z]+\.html$/.test(new URL(link.url).pathname)&&link.target===''));
    assert.equal(await page.locator('.layer-story, .research-bridge, .space-challenges, .vision-link, #design h3, #vision h3, #vision figcaption').count(),0);
    for (const section of ['#design']) {
      assert.equal(await page.locator(section+' h2').count(),1);
      assert.equal(await page.locator(section+' p').count(),1);
      assert.equal(await page.locator(section+' figure').count(),1);
    }
    assert.equal(await page.locator('#vision, .space-art').count(),0);
    assert.equal(await page.locator('.story-device-svg circle').count()>200,true);
    assert.equal(await page.locator('#designTitle').textContent(),'钙钛矿材料与器件');
    assert.match(await page.locator('#design .story-heading p').textContent(),/钙钛矿.*带隙.*组分.*协同设计/);
    assert.deepEqual(await page.locator('.device-layer-label').allTextContents(),['金属电极','电子传输层','钙钛矿吸光层','空穴传输层','透明电极']);
    assert.equal(await page.locator('.material-layers, .material-layer').count(),0);
    assert.equal(await page.locator('.device-layer-guide').count(),5);
    for (const figure of ['#storyDevice']) {
      assert.deepEqual(await page.locator(figure+' [data-device-layer]').evaluateAll(layers=>layers.map(layer=>layer.dataset.deviceLayer).reverse()),['金属电极','电子传输层','钙钛矿吸光层','空穴传输层','透明电极']);
    }
    assert.doesNotMatch(await page.locator('#design').innerText(),/玻璃基底/);
    assert.equal(await page.locator('#design button, #design a').count(),0);

    assert.deepEqual(await page.locator('main > section').evaluateAll(sections=>sections.map(section=>section.id)),['matrix','design','products']);
    assert.deepEqual(await page.locator('.matrix-nav a').evaluateAll(links=>links.map(link=>link.hash)),['#matrix','#design','#products']);
    assert.deepEqual(await page.locator('.matrix-nav a').allTextContents(),['概览','材料与器件','产品矩阵']);
    assert.equal(await page.locator('#agentDetail, #detailReset, [data-agent], .hero-card[aria-pressed], .hero-card button, .hero-card a, .hero-card[tabindex]').count(),0);
    assert.equal(await page.locator('.vision-note, .product-tags, .card-bottom, .research-label').count(),0);
    assert.equal(await page.title(),'曜灵 · 钙钛矿智能设计矩阵');
    assert.equal(await page.locator('#matrixTitle').textContent(),'钙钛矿智能设计矩阵');
    assert.equal(await page.locator('.hero-description').textContent(),'面向钙钛矿研发的智能产品系列，覆盖文献、设计、仿真与实验。');
    const theme = await page.evaluate(()=>{
      const css=getComputedStyle(document.body);
      return ['--matrix-bg','--matrix-accent','--matrix-blue','--matrix-muted'].map(name=>css.getPropertyValue(name).trim());
    });
    assert.deepEqual(theme,['#050d17','#eac38c','#7dc9d4','#9aafbd']);
    assert.equal(await page.locator('.solar-rays').count(),1);
    assert.equal(await page.locator('.solar-aura').evaluate(el=>getComputedStyle(el).animationName),'none');
    assert.equal(await page.locator('.hero-card').count(),6);
    assert.equal(await page.locator('.hero-card-art').count(),6);
    assert.equal(await page.locator('.hero-card-copy').count(),6);
    assert.equal(await page.locator('.hero-card-copy > .card-description').count(),6);
    assert.equal(await page.locator('.hero-card-footer, .card-arrow').count(),0);
    assert.equal(await page.locator('.card-accent').count(),0);
    await page.locator('.hero-card-art').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
    assert.equal(await page.locator('.agent-card').first().evaluate(el=>getComputedStyle(el).backdropFilter),'blur(12px) saturate(1.25)');
    assert.ok(await page.locator('.hero-card').evaluateAll(cards=>cards.every(card=>getComputedStyle(card).animationName==='none')));
    assert.equal(await page.locator('.solar-rays').evaluate(el=>getComputedStyle(el).filter),'none');
    assert.equal(await page.locator('article.hero-card').count(),6);
    assert.equal(await page.locator('.matrix-group button, .matrix-group a, .matrix-group [tabindex], .subagent-card, .subagent-list').count(),0);
    assert.equal(await page.locator('#matrix .matrix-members, #matrix .subagent-list').count(),0);
    assert.match(await page.locator('#products').innerText(),/原子仿真智能体 · 钙钛矿器件预测智能体/);
    assert.match(await page.locator('#products').innerText(),/SEM测试智能体 · EL测试智能体 · GIWAXS测试智能体/);
    assert.deepEqual(await page.locator('.hero-card-title').allTextContents(),['整体设计智能体','自动化实验智能体','多尺度仿真智能矩阵','生成式设计智能体','文献智能体','实验表征智能矩阵']);
    assert.equal(await page.locator('.matrix-node').count(),6);
    assert.equal(await page.locator('#deviceVisual, .device-caption, #matrix .device-svg').count(),0);
    assert.equal(await page.locator('#matrixStage > .hero-heading').count(),1);
    assert.equal(await page.locator('.distant-star').count(),18);
    await page.locator('.sun-image').evaluate(image=>image.decode());
    assert.ok(await page.locator('.sun-image').evaluate(image=>image.naturalWidth>1000));
    assert.equal(await page.locator('.cosmos').evaluate(el=>getComputedStyle(el).position),'fixed');
    assert.equal(await page.locator('.solar-rays').evaluate(el=>getComputedStyle(el).animationName),'none');
    for(const width of [1280,1366,1440,1441,1920,2560,1441,1440]) {
      for(const height of [580,1000]) {
        console.log(`Checking layout ${width}x${height}`);
        await page.setViewportSize({width,height});
        await page.waitForTimeout(50);
        const layout=await page.evaluate(()=>{
          const rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};};
          const nodes=[...document.querySelectorAll('.matrix-node')].map(rect);
          const overlaps=[];
          nodes.forEach((a,i)=>nodes.slice(i+1).forEach((b,j)=>{if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)overlaps.push([i,i+j+1]);}));
          const root=getComputedStyle(document.documentElement);
          return {width:innerWidth,tier:root.getPropertyValue('--viewport-tier').trim(),title:getComputedStyle(document.querySelector('h1')).fontSize,overflow:document.documentElement.scrollWidth>innerWidth,nodes,overlaps,clipped:[...document.querySelectorAll('.hero-card')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.textContent)};
        });
        assert.equal(layout.tier,width<=1440?'small':'large');
        assert.equal(layout.title,width<=1440?'48px':'56px');
        assert.equal(layout.overflow,false,JSON.stringify(layout));
        const frame=await page.evaluate(()=>({
          boxes:[...document.querySelectorAll('.page-width')].map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width};}),
          nav:getComputedStyle(document.querySelector('.matrix-nav')).fontSize,
          navGap:getComputedStyle(document.querySelector('.matrix-nav')).gap,
          brand:getComputedStyle(document.querySelector('.brand-name')).fontSize,
          paragraphLine:getComputedStyle(document.querySelector('.story-heading p')).lineHeight
        }));
        const gutter=width*.0625,frameWidth=Math.min(width<=1440?1260:1800,width*.875);
        assert.ok(frame.boxes.every(box=>Math.abs(box.width-frameWidth)<1&&Math.abs(box.left-(width-box.right))<1&&box.left>=gutter-1),JSON.stringify({width,frame}));
        assert.equal(frame.nav,'14px');
        assert.equal(frame.navGap,width<=1440?'24px':'32px');
        assert.equal(frame.brand,width<=1440?'24px':'26px');
        assert.equal(frame.paragraphLine,width<=1440?'32px':'36px');
        const spacing=await page.evaluate(()=>{
          const sections=[...document.querySelectorAll('main > section')],rects=sections.map(el=>el.getBoundingClientRect());
          const main=document.querySelector('main').getBoundingClientRect(),footer=document.querySelector('.matrix-footer'),footerRect=footer.getBoundingClientRect();
          const intro=document.querySelector('#products > .section-title').getBoundingClientRect(),grid=document.querySelector('.product-grid');
          return {
            gaps:rects.slice(1).map((r,i)=>r.top-rects[i].bottom),
            top:rects[0].top-main.top,
            visibleTop:Math.min(...[...document.querySelectorAll('.matrix-node')].map(el=>el.getBoundingClientRect().top))-main.top,
            visibleHeroGap:rects[1].top-Math.max(...[...document.querySelectorAll('.matrix-node')].map(el=>el.getBoundingClientRect().bottom)),
            visibleBottom:footerRect.top-rects.at(-1).bottom,
            footerHeight:footerRect.height,
            footerPosition:getComputedStyle(footer).position,
            footerAtPageEnd:document.documentElement.scrollHeight-(footerRect.bottom+scrollY),
            brandAligned:Math.abs((document.querySelector('.matrix-footer .matrix-brand').getBoundingClientRect().left+document.querySelector('.matrix-footer .matrix-brand').getBoundingClientRect().right)/2-document.documentElement.clientWidth/2)<1,
            footerRule:getComputedStyle(document.querySelector('.matrix-footer-inner')).borderTopWidth,
            footerGap:footerRect.top-rects.at(-1).bottom,
            bottom:parseFloat(getComputedStyle(footer).paddingBottom),
            sectionPadding:sections.map(el=>[getComputedStyle(el).paddingTop,getComputedStyle(el).paddingBottom]),
            contentGap:grid.getBoundingClientRect().top-intro.bottom,
            gridGap:parseFloat(getComputedStyle(grid).rowGap),
            artHeights:['#storyDevice'].map(selector=>document.querySelector(selector).getBoundingClientRect().height),
            headingGaps:[...document.querySelectorAll('.hero-heading,.story-heading,.section-title')].map(el=>el.lastElementChild.getBoundingClientRect().top-el.firstElementChild.getBoundingClientRect().bottom),
            rules:[...sections,footer].map(el=>getComputedStyle(el).borderTopWidth)
          };
        });
        const gap=width<=1440?144:192,edge=width<=1440?88:112;
        assert.ok(spacing.gaps.every(actual=>Math.abs(actual-gap)<1),JSON.stringify({width,spacing}));
        assert.ok(Math.abs(spacing.top-edge)<1&&Math.abs(spacing.footerGap-edge)<1&&spacing.bottom===0,JSON.stringify({width,spacing}));
        assert.ok(Math.abs(spacing.visibleTop-edge)<1&&Math.abs(spacing.visibleBottom-edge)<1&&Math.abs(spacing.visibleHeroGap-gap)<1,JSON.stringify({width,spacing}));
        assert.equal(spacing.footerHeight,width<=1440?144:160);
        assert.equal(spacing.footerPosition,'relative');
        assert.equal(spacing.footerRule,'1px');
        assert.equal(await page.locator('.matrix-footer nav').count(),0);
        assert.ok(Math.abs(spacing.footerAtPageEnd)<1&&spacing.brandAligned,JSON.stringify(spacing));
        assert.ok(spacing.sectionPadding.every(([top,bottom])=>top==='0px'&&bottom==='0px'),JSON.stringify(spacing));
        assert.ok(Math.abs(spacing.contentGap-(width<=1440?40:56))<1,JSON.stringify(spacing));
        assert.equal(spacing.gridGap,width<=1440?24:32);
        assert.ok(spacing.headingGaps.every(actual=>Math.abs(actual-(width<=1440?20:24))<1),JSON.stringify(spacing));
        assert.ok(spacing.artHeights.every(height=>height===(width<=1440?480:560)),JSON.stringify(spacing));
        assert.ok(spacing.rules.every(rule=>rule==='0px'));

        const headings=await page.locator('.hero-heading h1, .story-heading h2, .section-title h2').evaluateAll(elements=>elements.map(el=>{
          const range=document.createRange(); range.selectNodeContents(el);
          const lines=new Set([...range.getClientRects()].map(r=>Math.round(r.top)));
          return {text:el.textContent,lines:lines.size,fits:el.scrollWidth<=el.clientWidth+1};
        }));
        assert.ok(headings.every(heading=>heading.lines===1&&heading.fits),JSON.stringify({width,headings}));
        assert.deepEqual(layout.overlaps,[],JSON.stringify(layout));
        const center=await page.locator('.hero-heading').evaluate(el=>{const r=el.getBoundingClientRect(),stage=el.parentElement.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,centered:Math.abs((r.left+r.right-stage.left-stage.right)/2)<1};});
        assert.ok(center.centered&&layout.nodes.every(node=>center.right<=node.left||center.left>=node.right||center.bottom<=node.top||center.top>=node.bottom),'Central platform introduction must be centered and clear of all cards: '+JSON.stringify({width,center,nodes:layout.nodes}));

        assert.deepEqual(layout.clipped,[],JSON.stringify(layout));
        assert.ok(layout.nodes.every(rect=>rect.left>=0&&rect.right<=width),JSON.stringify(layout));
        const cards=await page.locator('.hero-card').evaluateAll(elements=>elements.map(el=>{
          const rect=el.getBoundingClientRect(),title=el.querySelector('.hero-card-title'),description=el.querySelector('.card-description');
          const art=el.querySelector('.hero-card-art').getBoundingClientRect(),titleRect=title.getBoundingClientRect(),summary=description.getBoundingClientRect(),style=getComputedStyle(el),row=parseFloat(style.getPropertyValue('--layout-matrix-card-row-height')),padding=parseFloat(style.paddingTop);
          const range=document.createRange();range.selectNodeContents(title);
          const titleStyle=getComputedStyle(title),descriptionStyle=getComputedStyle(description);
          return {width:Math.round(rect.width),height:Math.round(rect.height),titleLines:range.getClientRects().length,clipped:title.scrollWidth>title.clientWidth+1||description.scrollWidth>description.clientWidth+1,animated:getComputedStyle(el).animationName!=='none',titleSize:titleStyle.fontSize,descriptionSize:descriptionStyle.fontSize,row,artWidth:art.width,artRatio:art.width/(rect.width-padding*2-2),contentFits:Math.abs(art.height-row*3)<1&&Math.abs(art.top-rect.top-padding-1)<1&&art.right<rect.right&&art.bottom<=titleRect.top&&titleRect.left>rect.left&&summary.bottom<rect.bottom&&titleRect.bottom<=summary.top};
        }));
        assert.ok(cards.every(card=>card.width===(width<=1440?308:344)&&card.height===(width<=1440?198:208)&&card.titleLines===1&&!card.clipped&&!card.animated),JSON.stringify(cards));
        assert.ok(cards.every(card=>card.titleSize===(width<=1440?'20px':'22px')&&card.descriptionSize==='14px'&&card.row===(width<=1440?32:34)&&card.artRatio<=2/3+.001),JSON.stringify(cards));
        assert.ok(cards.every(card=>card.contentFits),'Upper-right art and lower-left text must fit without overlap: '+JSON.stringify({width,cards}));
        assert.equal(new Set(layout.nodes.map(rect=>Math.round(rect.left))).size,6,'Cards must be staggered rather than aligned columns');
        const products=await page.locator('.product-grid').evaluate(el=>{
          const cards=[...el.querySelectorAll('.product-card')],positions=cards.map(card=>{const r=card.getBoundingClientRect();return {x:r.x,y:r.y};});
          return {columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,paired:positions.every((p,i)=>i%2===0||Math.abs(p.y-positions[i-1].y)<1),clipped:cards.some(card=>[...card.querySelectorAll('h3,p,a')].some(text=>text.scrollWidth>text.clientWidth+1)),titleSize:getComputedStyle(cards[0].querySelector('h3')).fontSize};
        });
        assert.equal(products.columns,2);
        assert.equal(products.paired,true);
        assert.equal(products.clipped,false,JSON.stringify({width,...products}));
        assert.equal(products.titleSize,width<=1440?'24px':'28px');
        const anatomy=await page.locator('.product-card').evaluateAll(cards=>cards.map(card=>{
          const box=card.getBoundingClientRect(),media=card.querySelector('.product-media').getBoundingClientRect();
          const copy=card.querySelector('.product-copy'),heading=copy.querySelector('.product-intro').getBoundingClientRect();
          const body=copy.querySelector('.product-body').getBoundingClientRect(),actions=copy.querySelector('.product-actions').getBoundingClientRect(),style=getComputedStyle(copy);
          const img=card.querySelector('img').getBoundingClientRect(),copyBox=copy.getBoundingClientRect();
          return {height:box.height,mediaHeight:media.height,horizontal:media.right<copyBox.left&&Math.abs(media.top-copyBox.top)<1&&Math.abs(media.bottom-copyBox.bottom)<1,columnRatio:copyBox.width/media.width,heading:heading.top-box.top,body:body.top-box.top,footer:actions.top-box.top,
            contentHeight:body.height,sectionGaps:[body.top-heading.bottom,actions.top-body.bottom],gap:parseFloat(style.rowGap),
            contained:img.left>=media.left&&img.right<=media.right&&img.top>=media.top&&img.bottom<=media.bottom,
            margins:[...copy.querySelectorAll('.product-description')].map(el=>[getComputedStyle(el).marginTop,getComputedStyle(el).marginBottom])};
        }));
        assert.ok(anatomy.every(card=>card.horizontal&&Math.abs(card.columnRatio-2.6)<.01&&card.contained&&card.contentHeight>0),JSON.stringify({width,anatomy}));
        assert.ok(anatomy.every(card=>Math.abs(card.sectionGaps[0]-(width<=1440?16:20))<1&&card.sectionGaps[1]>=card.gap-1&&card.gap===(width<=1440?24:32)),JSON.stringify({width,anatomy}));
        for(let i=0;i<anatomy.length;i+=2)for(const key of ['height','heading','footer'])assert.ok(Math.abs(anatomy[i][key]-anatomy[i+1][key])<1,JSON.stringify({width,key,anatomy}));
        assert.ok(anatomy.every(card=>card.margins.every(margin=>margin.every(value=>value==='0px'))),JSON.stringify(anatomy));

        assert.ok(await page.locator('.product-media img').evaluateAll(images=>images.every(img=>{const r=img.getBoundingClientRect(),cell=img.parentElement.getBoundingClientRect();return r.height<=parseFloat(getComputedStyle(img).getPropertyValue('--product-art-height'))+.1&&Math.abs((r.top+r.bottom-cell.top-cell.bottom)/2)<1;})), 'Artwork stays within its centered optical frame');

        const sizing=await page.locator('.product-grid').evaluate(grid=>{
          const card=grid.querySelector('.product-card'),img=card.querySelector('img'),description=card.querySelector('.product-description');
          const height=()=>card.getBoundingClientRect().height,before=height(),oldHeight=img.getAttribute('height'),oldWidth=img.getAttribute('width');
          img.setAttribute('height','10000');img.setAttribute('width','1');const afterImage=height();
          img.setAttribute('height',oldHeight);img.setAttribute('width',oldWidth);
          const original=description.textContent;description.textContent=original.repeat(5);const afterText=height();description.textContent=original;
          return {before,afterImage,afterText};
        });
        assert.equal(sizing.afterImage,sizing.before,'Image dimensions must not determine card height');
        assert.ok(sizing.afterText>sizing.before,'Card must expand with its text: '+JSON.stringify(sizing));

        const actionRows=await page.locator('.product-actions').evaluateAll(rows=>rows.map(row=>{
          const links=[...row.querySelectorAll('a')].map(link=>link.getBoundingClientRect()),r=row.getBoundingClientRect();
          return {fits:links.every(link=>link.left>=r.left-1&&link.right<=r.right+1),height:r.height,separate:links.length<2||Math.abs(links[1].left-links[0].right-16)<1};
        }));
        assert.ok(actionRows.every(row=>row.fits&&row.height>=44&&row.separate),JSON.stringify({width,actionRows}));
        assert.equal(await page.locator('.product-link span, .product-link svg').count(),0,'Introduction links have no arrow');
        const positioning=await page.locator('.product-card').evaluateAll(cards=>cards.map(card=>{
          const heading=card.querySelector('.product-card-heading').getBoundingClientRect(),short=card.querySelector('.product-positioning').getBoundingClientRect(),body=card.querySelector('.product-body').getBoundingClientRect();
          return {tightGap:short.top-heading.bottom,descriptionGap:body.top-short.bottom};
        }));
        assert.ok(positioning.every(p=>Math.abs(p.tightGap-8)<1&&Math.abs(p.descriptionGap-(width<=1440?16:20))<1),JSON.stringify(positioning));
        const rhythm=await page.locator('.product-card').evaluateAll(cards=>cards.map(card=>{
          const css=selector=>getComputedStyle(card.querySelector(selector));
          return {titleLine:css('h3').lineHeight,bodyLine:css('.product-description').lineHeight,
            positionColor:css('.product-positioning').color,positionLine:css('.product-positioning').lineHeight,
            actions:[...card.querySelectorAll('.product-actions a')].map(a=>{const style=getComputedStyle(a),icon=a.querySelector('span')?.getBoundingClientRect();return {size:style.fontSize,line:style.lineHeight,height:a.getBoundingClientRect().height,iconWidth:icon?.width??0,iconHeight:icon?.height??0,gap:style.columnGap,radius:style.borderRadius};})};
        }));
        assert.ok(rhythm.every(card=>card.titleLine===(width<=1440?'32px':'36px')&&card.bodyLine===(width<=1440?'28px':'32px')&&card.positionColor==='rgb(234, 195, 140)'&&card.positionLine===(width<=1440?'28px':'32px')&&card.actions.every(a=>a.size==='16px'&&a.line==='24px'&&a.height===48&&((a.iconWidth===16&&a.iconHeight===16)||(a.iconWidth===0&&a.iconHeight===0))&&a.gap==='8px'&&a.radius==='999px')),JSON.stringify({width,rhythm}));
        const productHeadings=await page.locator('.product-card').evaluateAll(cards=>cards.map(card=>{
          const title=card.querySelector('h3').getBoundingClientRect(),tagElement=card.querySelector('.product-state'),copy=card.querySelector('.product-copy'),bounds=copy.getBoundingClientRect(),style=getComputedStyle(copy);
          if(!tagElement)return {aligned:true,separated:true,rightInset:true};
          const tag=tagElement.getBoundingClientRect();
          return {aligned:Math.abs((title.top+title.bottom-tag.top-tag.bottom)/2)<1,separated:tag.left>=title.right+11,rightInset:Math.abs(bounds.right-tag.right-parseFloat(style.paddingRight)-parseFloat(style.borderRightWidth))<1};
        }));
        assert.ok(productHeadings.every(heading=>heading.aligned&&heading.separated&&heading.rightInset),JSON.stringify({width,productHeadings}));
        assert.equal(await page.locator('#designTitle').evaluate(el=>getComputedStyle(el).fontSize),width<=1440?'44px':'56px');
        const layerLabels=await page.locator('.device-layer-label').evaluateAll(labels=>labels.map(label=>{
          const box=label.getBoundingClientRect(),svg=label.closest('svg').getBoundingClientRect();
          return {fits:box.left>=svg.left&&box.right<=svg.right&&box.top>=svg.top&&box.bottom<=svg.bottom};
        }));
        assert.ok(layerLabels.every(label=>label.fits),JSON.stringify({width,layerLabels}));

        await page.locator('#design').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
        await page.waitForFunction(()=>document.querySelector('.matrix-nav [aria-current="location"]')?.hash==='#design');
        const header=await page.locator('.matrix-header').evaluate(el=>{
          const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,position:getComputedStyle(el).position};
        });
        assert.equal(header.position,'sticky');
        assert.ok(Math.abs(header.top)<1,JSON.stringify(header));
        assert.equal(header.height,width<=1440?56:60);
        const headerLayout=await page.locator('.matrix-header-inner').evaluate(el=>{
          const brand=el.querySelector('.matrix-brand').getBoundingClientRect(),nav=el.querySelector('.matrix-nav').getBoundingClientRect();
          return {overlap:brand.right>nav.left,clipped:[...el.querySelectorAll('a,span')].some(item=>item.scrollWidth>item.clientWidth+1),centered:Math.abs((nav.left+nav.right)/2-document.documentElement.clientWidth/2)<1};
        });
        assert.deepEqual(headerLayout,{overlap:false,clipped:false,centered:true});
        assert.ok(await page.locator('#design').evaluate((el,bottom)=>el.getBoundingClientRect().top>=bottom,header.bottom));
        await page.locator('#products').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
        await page.waitForFunction(()=>document.querySelector('.matrix-nav [aria-current="location"]')?.hash==='#products');
        await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
        await page.waitForFunction(()=>document.querySelector('.matrix-nav [aria-current="location"]')?.hash==='#products');
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        await page.waitForFunction(()=>document.querySelector('.matrix-nav [aria-current="location"]')?.hash==='#matrix');
        results.push({width,height,tier:layout.tier});
      }
    }
    await page.setViewportSize({width:1440,height:1000});
    await page.locator('.node-simulation .hero-card-title').click();
    const staticPage=await page.locator('main').innerHTML();
    const positionBefore=await page.evaluate(()=>scrollY);
    await page.locator('.node-literature .hero-card').click();
    assert.equal(await page.locator('main').innerHTML(),staticPage);
    assert.equal(await page.evaluate(()=>scrollY),positionBefore);
    await page.locator('.node-literature .hero-card').hover();
    assert.equal(await page.locator('.matrix-orbits path').count(),0);
    assert.equal(await page.locator('#agentDetail, [aria-pressed], #matrix button, #matrix a, #matrix [tabindex]').count(),0);
    assert.deepEqual(await page.evaluate(()=>({...localStorage})),before,'Landing must not mutate product storage');
    await page.locator('.node-overall .agent-card').hover();
    await page.waitForTimeout(220);
    assert.equal(await page.locator('.node-overall .agent-card').evaluate(el=>getComputedStyle(el).transform),'none');
    for (const selector of ['.hero-card','.product-card']) {
      for (const card of await page.locator(selector).all()) {
        await card.hover();
        await page.waitForTimeout(220);
        const feedback=await card.evaluate(el=>({glow:getComputedStyle(el,'::before').opacity,transform:getComputedStyle(el).transform,animation:getComputedStyle(el).animationName}));
        assert.equal(feedback.glow,'1');assert.equal(feedback.transform,'none');assert.equal(feedback.animation,'none');
      }
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.locator('.node-overall .agent-card').evaluate(el=>getComputedStyle(el).transform),'none');
    assert.equal(await page.locator('.agent-card').first().evaluate(el=>getComputedStyle(el).animationName),'none');
    assert.equal(await page.locator('.solar-rays').first().evaluate(el=>getComputedStyle(el).animationName),'none');
    await page.locator('.matrix-nav a[href="#design"]').focus();await page.keyboard.press('Enter');
    await page.waitForFunction(()=>location.hash==='#design'&&document.querySelector('.matrix-nav [aria-current="location"]')?.hash==='#design');
    assert.equal(await page.locator('.matrix-nav [aria-current="location"]').count(),1);
    await page.locator('.matrix-nav a[href="#products"]').click();
    await page.waitForFunction(()=>location.hash==='#products'&&document.querySelector('.matrix-nav [aria-current="location"]')?.hash==='#products');
    await page.goBack();
    await page.waitForFunction(()=>location.hash==='#design'&&document.querySelector('.matrix-nav [aria-current="location"]')?.hash==='#design');
    await page.locator('.matrix-nav a[href="#matrix"]').click();
    await page.waitForFunction(()=>scrollY<1);
    console.log('Checking product navigation and account entries');
    await page.locator('.product-use').first().focus();
    await page.keyboard.press('Enter');
    await page.waitForURL('**/index.html#home');
    await page.goBack();
    await page.locator('.product-use').nth(1).click();
    await page.waitForURL('**/experiments.html#workbench');
    await page.goBack();
    await page.goto(base+'/index.html#home');
    await page.locator('#accountAvatar').click();
    await page.locator('[data-account-action="product-matrix"]').click();
    await page.waitForURL('**/landing.html');
    await page.goto(base+'/experiments.html#workbench');
    await page.locator('#accountAvatar').click();
    await page.keyboard.press('End');
    assert.match(await page.evaluate(()=>document.activeElement.textContent),/返回科研平台/);
    await page.keyboard.press('Home');
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'产品矩阵 V1');
    await page.locator('#accountMenu a[href="./landing.html"]').click();
    await page.waitForURL('**/landing.html');
    await page.goto(base+'/landing.html');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('img').evaluateAll(images=>Promise.all(images.map(image=>{image.loading='eager';return image.decode();})));
    fs.mkdirSync(path.join(__dirname,'../previews'),{recursive:true});
    for(const width of [1280,1440,1920,2560]) {
      await page.setViewportSize({width,height:width===1280?800:1080});
      await page.screenshot({path:path.join(__dirname,`../previews/landing-${width}.png`),fullPage:true});
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({status:'PASS',viewports:results,heroCards:6,interactiveCards:0,heroMembers:0,productMembers:5,products:6,available:2,planned:4,pairLinks:0,cardCopy:'Chinese, no numbering; scientific abbreviations preserved',staticStars:18,solarImage:'loaded',solarMotion:'static; no motion controls',navigation:'plain section links; research/experiment entry to landing; no landing account',storage:'preserved',keyboard:'passed',reducedMotion:'passed'}));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
