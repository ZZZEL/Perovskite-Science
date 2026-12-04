/* Generated from viewport-tokens.json by build-viewport-tokens.cjs. Do not edit. */
(function(){
  'use strict';
  const minimum=1280,boundary=1440;
  const queries=Object.freeze({small:'(width <= 1440px)',large:'(width > 1440px)'});
  const classify=width=>Number.isFinite(width)&&width>=minimum?(width<=boundary?'small':'large'):null;
  window.PVKViewport=Object.freeze({minimum,boundary,queries,classify});
})();
