const path=require('node:path');
const root=path.resolve(__dirname,'..');
require('esbuild').buildSync({entryPoints:[path.join(__dirname,'experiment-scene.entry.js')],outfile:path.join(root,'assets/vendor/experiment-scene.js'),bundle:true,minify:true,format:'iife',globalName:'PVKExperimentScene',target:'es2020',nodePaths:(process.env.NODE_PATH||'').split(path.delimiter),legalComments:'external'});
console.log('Built isolated experiment interior renderer.');
