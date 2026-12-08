const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const dir=path.resolve(__dirname,'../assets/lab-model');
const meta=JSON.parse(fs.readFileSync(path.join(dir,'experiment-interior.json'))),original=JSON.parse(fs.readFileSync(path.join(dir,'expert-lab-interior.json')));
const read=file=>{const b=zlib.gunzipSync(fs.readFileSync(path.join(dir,file))),len=b.readUInt32LE(12);return {g:JSON.parse(b.subarray(20,20+len)),bin:b.subarray(28+len)};};
const a=read('expert-lab-interior.glb.gz'),b=read('experiment-interior.glb.gz');
const bytes=(model,index)=>{const acc=model.g.accessors[index],view=model.g.bufferViews[acc.bufferView];return model.bin.subarray((view.byteOffset||0)+(acc.byteOffset||0));};
assert.equal(meta.source_triangles,original.triangles);assert.equal(meta.source_sha256,original.source_sha256);
assert.deepEqual(meta.omitted_shells,original.omitted_shells,'Preserve all approved exterior exclusions');
assert.deepEqual(meta.geometry_adjustments.map(x=>x.shell),['cad_shell_0811'],'Only the approved gripper post is changed');
const adjustment=meta.geometry_adjustments[0];
assert.equal(meta.triangles,original.triangles-adjustment.sourceTriangles+adjustment.renderedTriangles);
assert.equal(meta.partRanges.length,original.parts.length);
assert.equal(b.g.meshes.reduce((n,m)=>n+m.primitives.reduce((n,p)=>n+b.g.accessors[p.indices].count/3,0),0),meta.triangles);
assert.deepEqual(new Set(meta.partRanges.map(p=>p.name)),new Set(original.parts.map(p=>p.name)));
for(const p of original.parts){
  const range=meta.partRanges.find(r=>r.name===p.name),mesh=b.g.meshes.find(m=>m.name===range.owner),bp=mesh.primitives.find(p=>p.material===range.finish),ap=a.g.meshes.find(m=>m.name==='cad_batch_'+String(p.batch).padStart(3,'0')).primitives[0];
  if(p.name===adjustment.shell)continue;
  assert.equal(range.triangles,p.triangles);
  for(const tri of new Set([0,Math.floor(p.triangles/2),p.triangles-1]))for(let v=0;v<3;v++){
    const ai=bytes(a,ap.indices).readUInt32LE(((p.first_triangle+tri)*3+v)*4),bi=bytes(b,bp.indices).readUInt32LE(((range.first+tri)*3+v)*4);
    for(const attr of ['POSITION','NORMAL'])assert.ok(bytes(a,ap.attributes[attr]).subarray(ai*12,ai*12+12).equals(bytes(b,bp.attributes[attr]).subarray(bi*12,bi*12+12)),p.name+' '+attr);
  }
}
// All material ranges are contiguous and exhaustive; a moving source shell
// appears once, owned by the mapped assembly, with no static duplicate.
const specs=require('../assets/lab-mechanisms.js').mapping(original),owners=new Map();
for(const spec of specs.filter(s=>!s.replica))for(const name of spec.shells){assert(!owners.has(name));owners.set(name,spec.id);}
assert.equal(new Set(meta.partRanges.map(p=>p.name)).size,original.parts.length);
for(const p of meta.partRanges)assert.equal(p.owner,owners.get(p.name)||'static',p.name+' owner');
for(const mesh of b.g.meshes)for(const primitive of mesh.primitives){
 const ranges=meta.partRanges.filter(p=>p.owner===mesh.name&&p.finish===primitive.material).sort((a,b)=>a.first-b.first);
 let count=0;for(const range of ranges){assert.equal(range.first,count);count+=range.triangles;}
 assert.equal(count,b.g.accessors[primitive.indices].count/3,'No extra or duplicated triangles');
}
const esbuild=require('esbuild'),THREE=require('three');
const helper=esbuild.buildSync({entryPoints:[path.join(__dirname,'lab-gripper-plate.js')],bundle:true,platform:'node',format:'cjs',write:false,nodePaths:(process.env.NODE_PATH||'').split(path.delimiter)}).outputFiles[0].text;
const moduleRef={exports:{}};new Function('module','exports','require',helper)(moduleRef,moduleRef.exports,require);
const sourcePart=original.parts.find(p=>p.name===adjustment.shell),ap=a.g.meshes.find(m=>m.name==='cad_batch_'+String(sourcePart.batch).padStart(3,'0')).primitives[0];
const geometry=new THREE.BufferGeometry();
for(const [attribute,key] of [['position','POSITION'],['normal','NORMAL']]){const array=bytes(a,ap.attributes[key]),count=a.g.accessors[ap.attributes[key]].count;geometry.setAttribute(attribute,new THREE.BufferAttribute(new Float32Array(array.buffer,array.byteOffset,count*3),3));}
const ai=bytes(a,ap.indices);geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(ai.buffer,ai.byteOffset,a.g.accessors[ap.indices].count),1));
const expected=moduleRef.exports.createGripperPlate(geometry,{firstTriangle:sourcePart.first_triangle,triangles:sourcePart.triangles});
const range=meta.partRanges.find(p=>p.name===adjustment.shell),mesh=b.g.meshes.find(m=>m.name===range.owner),bp=mesh.primitives.find(p=>p.material===range.finish),bi=bytes(b,bp.indices);
assert.equal(range.triangles*3,expected.attributes.position.count);
const axis=new THREE.Vector3(...adjustment.axis).normalize(),origin=new THREE.Vector3(...adjustment.origin);
for(let i=0;i<range.triangles*3;i++){
 const index=bi.readUInt32LE((range.first*3+i)*4);
 for(const [attribute,key] of [['position','POSITION'],['normal','NORMAL']]){
  const output=bytes(b,bp.attributes[key]).subarray(index*12,index*12+12),array=expected.attributes[attribute].array;
  assert.ok(output.equals(Buffer.from(array.buffer,array.byteOffset+i*12,12)),'Baked plate matches the approved geometry');
 }
 const point=new THREE.Vector3().fromBufferAttribute(expected.attributes.position,i);
 assert.ok(point.sub(origin).dot(axis)>=adjustment.height-1e-6,'No center-post geometry below the retained plate');
}
const pose=require('../assets/lab-mechanisms.js').build({recipes:3}).pose(0);
for(const id of ['fixtureNeedle','fixtureGlass','fixtureRackGlass','fixtureCap','fixtureStockBottle'])assert.equal(pose[id].visible,false,'Source fixture is excluded from active workflow: '+id);
const code=fs.readFileSync(path.resolve(__dirname,'experiment-scene.entry.js'),'utf8');
assert.doesNotMatch(code,/expert-lab-hires|new THREE.GridHelper|new THREE.Raycaster|PlaneGeometry\(40/,'No unrelated scene construction');
console.log(`PASS: ${meta.partRanges.length} CAD shells (one approved baked plate correction); ${meta.triangles} rendered triangles; ${meta.assemblies} exclusive assemblies and ${meta.primitives} merged material meshes.`);
