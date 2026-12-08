const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const spec=JSON.parse(fs.readFileSync(path.join(root,'assets/viewport-tokens.json'),'utf8'));
const {minimum,small,large}=spec.viewport;
assert.equal(minimum,small.min);assert.equal(small.max,large.min);
assert.equal(small.minInclusive,true);assert.equal(small.maxInclusive,true);assert.equal(large.minInclusive,false);
const smallQuery=`(width <= ${small.max}px)`,largeQuery=`(width > ${large.min}px)`;
const roles=t=>`  --layout-experiment-scene-height: ${t.experimentSceneHeight};
  --layout-experiment-rail-width: ${t.experimentRailWidth};
  --layout-experiment-rail-item-height: ${t.experimentRailItemHeight};
  --layout-experiment-rail-icon-size: ${t.experimentRailIconSize};
  --layout-experiment-rail-tool-icon-size: ${t.experimentRailToolIconSize};
  --layout-experiment-rail-item-gap: ${t.experimentRailItemGap};
  --layout-experiment-rail-group-gap: ${t.experimentRailGroupGap};
  --layout-experiment-rail-inset: ${t.experimentRailInset};
  --layout-experiment-rail-font: ${t.experimentRailFont};
  --layout-page-gutter: ${t.pageGutter};
  --layout-workbench-width-default: ${t.workbenchDefault};
  --layout-workbench-width-min: ${t.workbenchMin};
  --layout-matrix-title-size: ${t.matrixTitleSize};
  --layout-matrix-hero-copy-width: ${t.matrixHeroCopyWidth};
  --layout-matrix-header-height: ${t.matrixHeaderHeight};
  --layout-matrix-footer-height: ${t.matrixFooterHeight};
  --layout-matrix-footer-padding: ${t.matrixFooterPadding};
  --layout-matrix-page-gutter: ${t.matrixPageGutter};
  --layout-matrix-page-max-width: ${t.matrixPageMaxWidth};
  --layout-matrix-nav-size: ${t.matrixNavSize};
  --layout-matrix-brand-size: ${t.matrixBrandSize};
  --layout-matrix-nav-gap: ${t.matrixNavGap};
  --layout-matrix-product-columns: ${t.matrixProductColumns};
  --layout-matrix-product-padding: ${t.matrixProductPadding};
  --layout-matrix-product-section-gap: ${t.matrixProductSectionGap};
  --layout-matrix-product-content-gap: ${t.matrixProductContentGap};
  --layout-matrix-product-art-height: ${t.matrixProductArtHeight};
  --layout-matrix-product-title-size: ${t.matrixProductTitleSize};
  --layout-matrix-product-title-line: ${t.matrixProductTitleLine};
  --layout-matrix-story-title-size: ${t.matrixStoryTitleSize};
  --layout-matrix-story-title-line: ${t.matrixStoryTitleLine};
  --layout-matrix-body-size: ${t.matrixBodySize};
  --layout-matrix-body-line: ${t.matrixBodyLine};
  --layout-matrix-intro-size: ${t.matrixIntroSize};
  --layout-matrix-intro-line: ${t.matrixIntroLine};
  --layout-matrix-caption-size: ${t.matrixCaptionSize};
  --layout-matrix-caption-line: ${t.matrixCaptionLine};
  --layout-matrix-art-height: ${t.matrixArtHeight};
  --layout-matrix-hero-summary-size: ${t.matrixHeroSummarySize};
  --layout-matrix-section-space: ${t.matrixSectionSpace};
  --layout-matrix-page-edge-space: ${t.matrixPageEdgeSpace};
  --layout-matrix-heading-gap: ${t.matrixHeadingGap};
  --layout-matrix-content-gap: ${t.matrixContentGap};
  --layout-matrix-grid-gap: ${t.matrixGridGap};
  --layout-matrix-stage-height: ${t.matrixStageHeight};
  --layout-matrix-card-width: ${t.matrixCardWidth};
  --layout-matrix-group-width: ${t.matrixGroupWidth};
  --layout-matrix-card-height: ${t.matrixCardHeight};
  --layout-matrix-card-title-size: ${t.matrixCardTitleSize};
  --layout-matrix-card-title-line: ${t.matrixCardTitleLine};
  --layout-matrix-card-art-width: ${t.matrixCardArtWidth};
  --layout-matrix-card-row-height: ${t.matrixCardRowHeight};
  --layout-matrix-card-padding: ${t.matrixCardPadding};
  --layout-matrix-sun-size: ${t.matrixSunSize};
  --layout-matrix-sun-right: ${t.matrixSunRight};
  --layout-matrix-sun-top: ${t.matrixSunTop};`;
const css=`/* Generated from viewport-tokens.json by build-viewport-tokens.cjs. Do not edit.
   Only two supported viewport tiers; below ${minimum}px is outside the design baseline.
   Query thresholds are generated literals: CSS var() cannot be used in media queries. */
:root {
  --viewport-min-width: ${minimum}px;
  --viewport-small-max: ${small.max}px;
  --viewport-tier: small;
${roles(spec.layout.small)}
}
@media ${largeQuery} {
  :root {
    --viewport-tier: large;
${roles(spec.layout.large).split('\n').map(line=>'  '+line).join('\n')}
  }
}
`;
const js=`/* Generated from viewport-tokens.json by build-viewport-tokens.cjs. Do not edit. */
(function(){
  'use strict';
  const minimum=${minimum},boundary=${small.max};
  const queries=Object.freeze({small:'${smallQuery}',large:'${largeQuery}'});
  const classify=width=>Number.isFinite(width)&&width>=minimum?(width<=boundary?'small':'large'):null;
  window.PVKViewport=Object.freeze({minimum,boundary,queries,classify});
})();
`;
for(const [name,content] of [['assets/viewport-tokens.css',css],['assets/viewport-tokens.js',js]]){
 const file=path.join(root,name);
 if(process.argv.includes('--check'))assert.equal(fs.readFileSync(file,'utf8'),content,name+' is stale; run node scripts/build-viewport-tokens.cjs');
 else fs.writeFileSync(file,content);
}
console.log(process.argv.includes('--check')?'PASS: viewport token outputs match source':'Generated viewport CSS and JavaScript tokens');
