const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { products } = require('../assets/product-pages.json');
const base = process.env.PVK_TEST_URL || 'http://127.0.0.1:8843';
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base+'/landing.html#products');
    await page.evaluate(() => localStorage.setItem('product-page-preservation','unchanged'));
    const storage = await page.evaluate(() => ({...localStorage}));
    const homeLinks = await page.locator('.product-link').evaluateAll(links => links.map(link => link.href));
    assert.equal(homeLinks.length,6);
    for (let index = 0; index < products.length; index++) {
      const product = products[index];
      console.log('Checking '+product.id);
      await page.goto(base+'/landing.html#products');
      await page.locator(`.product-link[href="./products/${product.id}.html"]`).click();
      await page.waitForURL(`**/products/${product.id}.html`);
      assert.equal(await page.locator('h1').textContent(), product.title);
      assert.equal(await page.locator('.detail-feature').count(), product.features.length);
      assert.equal(await page.locator('.detail-summary').textContent(), product.summary);
      for (const [i, feature] of product.features.entries()) {
        assert.deepEqual(await page.locator('.detail-feature').nth(i).locator('.detail-feature-copy p').allTextContents(),feature.paragraphs);
      }
      const intro = product.memberShowcase ? product.featureDescription : product.mediaDescription;
      assert.deepEqual(await page.locator((product.memberShowcase ? '#capabilities' : '#workflow')+' > .section-title p').allTextContents(),Array.isArray(intro)?intro:[intro]);

      assert.equal(await page.locator('.detail-use').count(),product.available?1:0);
      assert.equal(await page.locator('.product-state').count(),product.available?0:1);
      assert.equal(await page.locator('.distant-star').count(),18);
      assert.equal(await page.locator('body').getAttribute('data-product'),product.id);
      assert.equal(await page.locator('.matrix-header .detail-back').getAttribute('href'),'../landing.html#matrix');
      if (product.memberShowcase) {
        assert.equal(await page.locator('.detail-member').count(),3);
        assert.equal(await page.locator('.detail-member .detail-image img').count(),3);
        assert.equal(await page.locator('#workflow, .detail-workflow').count(),0);
        for (const [i, feature] of product.features.entries()) {
          assert.equal(await page.locator('.detail-member h3').nth(i).textContent(),feature.title);
          assert.deepEqual(await page.locator('.detail-member').nth(i).locator('.detail-feature-copy p').allTextContents(),feature.paragraphs);
          assert.equal(await page.locator('.detail-member img').nth(i).getAttribute('src'),'../assets/product-media/'+feature.image);
        }
      } else if (product.image) {
        assert.equal(await page.locator('.detail-image img').count(),1);
        assert.equal(await page.locator('.detail-media a, .detail-image-action').count(),0);
      } else assert.equal(await page.locator('.detail-workflow').count(),1);
      assert.equal(await page.locator('.detail-media a, .detail-image-action, main .detail-back').count(),0);
      if (product.research) assert.equal(await page.locator('.detail-citation a').getAttribute('href'),'https://doi.org/'+product.research.doi);
      await page.evaluate(() => document.fonts.ready);
      await page.locator('img').evaluateAll(images => Promise.all(images.map(img => { img.loading='eager'; return img.decode(); })));
      for (const width of [1280,1366,1440,1441,1920,2560]) for (const height of [580,1000]) {
        await page.setViewportSize({width,height});
        const layout = await page.evaluate(() => {
          const bounds = el => el.getBoundingClientRect();
          const doc = document.documentElement;
          const brand = bounds(document.querySelector('.matrix-header .matrix-brand'));
          const nav = bounds(document.querySelector('.matrix-nav'));
          const back = bounds(document.querySelector('.matrix-header .detail-back'));
          const title = bounds(document.querySelector('.detail-title-row h1'));
          const state = document.querySelector('.detail-title-row .product-state');
          const art = bounds(document.querySelector('.detail-hero-art'));
          const footer = bounds(document.querySelector('.matrix-footer-brand'));
          return {
            tier:getComputedStyle(doc).getPropertyValue('--viewport-tier').trim(),
            overflow:doc.scrollWidth>doc.clientWidth,
            headerFits:brand.right<nav.left&&nav.right<back.left,
            titleFits:title.right<art.left&&(!state||title.right<bounds(state).left),
            centered:Math.abs((footer.left+footer.right)/2-doc.clientWidth/2)<1,
            elementsFit:[...document.querySelectorAll('.detail-feature,.detail-media,.detail-metrics>div')].every(el=>bounds(el).left>=0&&bounds(el).right<=doc.clientWidth+1),
            imageFits:[...document.querySelectorAll('.detail-image img')].every(img=>{
              const rect=bounds(img), figure=bounds(img.closest('figure'));
              const styles=getComputedStyle(img.closest('figure'));
              const left=figure.left+parseFloat(styles.borderLeftWidth)+parseFloat(styles.paddingLeft);
              const right=figure.right-parseFloat(styles.borderRightWidth)-parseFloat(styles.paddingRight);
              const top=figure.top+parseFloat(styles.borderTopWidth)+parseFloat(styles.paddingTop);
              const bottom=figure.bottom-parseFloat(styles.borderBottomWidth)-parseFloat(styles.paddingBottom);
              return rect.left>=left-1&&rect.right<=right+1&&rect.top>=top-1&&rect.bottom<=bottom+1&&Math.abs(rect.height-rect.width*img.naturalHeight/img.naturalWidth)<1;
            }),
            images:[...document.images].every(img=>img.complete&&img.naturalWidth>0)
          };
        });
        assert.equal(layout.tier,width<=1440?'small':'large');
        assert.equal(layout.overflow,false,JSON.stringify({product:product.id,width,height,layout}));
        assert.ok(layout.headerFits&&layout.titleFits&&layout.centered&&layout.elementsFit&&layout.images&&layout.imageFits,JSON.stringify({product:product.id,width,height,layout}));
      }
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.locator('.matrix-nav a[href="#capabilities"]').focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>location.hash==='#capabilities'&&document.querySelector('.matrix-nav [aria-current]')?.hash==='#capabilities');
      const position = await page.locator('#capabilities').boundingBox();
      // Short final sections stop at the page bottom before reaching the exact anchor offset.
      assert.ok(position.y>=60&&position.y<900,JSON.stringify({product:product.id,position}));
      await page.locator('.matrix-footer-top').click();
      await page.waitForFunction(()=>location.hash==='#overview'&&scrollY<1);
      await page.goBack();
      await page.waitForFunction(()=>location.hash==='#capabilities');
      assert.deepEqual(await page.evaluate(()=>({...localStorage})),storage);
      await page.locator('.matrix-header .detail-back').click();
      await page.waitForURL('**/landing.html#matrix');
      assert.equal(await page.locator('.product-link').count(),6);
      await page.emulateMedia({reducedMotion:'no-preference'});
    }
    fs.mkdirSync(path.join(__dirname,'../previews'),{recursive:true});
    for (const id of ['overall','literature','simulation','characterization']) {
      await page.setViewportSize({width:1920,height:1000});
      await page.goto(base+'/products/'+id+'.html');
      await page.waitForLoadState('networkidle');
      await page.evaluate(()=>document.fonts.ready);
      await page.locator('img').evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode();})));
      await page.screenshot({path:path.join(__dirname,'../previews/product-'+id+'.png'),fullPage:true});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: six pages, 72 viewport/height combinations, complete media, availability, local routes, return links, keyboard anchors, history, reduced motion and storage preservation');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
