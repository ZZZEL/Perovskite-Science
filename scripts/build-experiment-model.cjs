// CAD partitioned offline by moving assembly/finish, with approved display corrections baked in.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'assets/lab-model');
const esbuild=require('esbuild');
const code=esbuild.buildSync({stdin:{contents: "export {shellMaterialIndex,finishNames} from './lab-materials.js'; export {createGripperPlate,gripperPostCut} from './lab-gripper-plate.js'; export {BufferGeometry,BufferAttribute} from 'three';",resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,nodePaths:(process.env.NODE_PATH||'').split(path.delimiter)}).outputFiles[0].text;
const mod={exports:{}};new Function('module','exports','require',code)(mod,mod.exports,require);
const {shellMaterialIndex,finishNames,createGripperPlate,gripperPostCut,BufferGeometry,BufferAttribute}=mod.exports;
const meta=JSON.parse(fs.readFileSync(path.join(dir,'expert-lab-interior.json')));
const specs=require('../assets/lab-mechanisms.js').mapping(meta),owners=new Map();
for(const spec of specs.filter(s=>!s.replica))for(const name of spec.shells){if(owners.has(name))throw Error('Duplicate moving shell: '+name);owners.set(name,spec.id);}
const buffer=zlib.gunzipSync(fs.readFileSync(path.join(dir,'expert-lab-interior.glb.gz'))),len=buffer.readUInt32LE(12),g=JSON.parse(buffer.subarray(20,20+len)),bin=buffer.subarray(28+len);
const source=new Map(g.nodes.map(n=>[Number(n.name.match(/\d+$/)[0]),g.meshes[n.mesh].primitives[0]]));
const read=index=>{const a=g.accessors[index],v=g.bufferViews[a.bufferView];return bin.subarray((v.byteOffset||0)+(a.byteOffset||0));};
// Reuse the approved plate cut, addressing the retained interior's own index range.
// The omitted post never enters the output GLB or a hidden renderer mesh.
const platePart=meta.parts.find(p=>p.name===gripperPostCut.shell);
if(!platePart)throw Error('Missing gripper plate source');
const platePrimitive=source.get(platePart.batch),plateSource=new BufferGeometry();
for(const name of ['POSITION','NORMAL']){const a=g.accessors[platePrimitive.attributes[name]],bytes=read(platePrimitive.attributes[name]);plateSource.setAttribute(name.toLowerCase(),new BufferAttribute(new Float32Array(bytes.buffer,bytes.byteOffset,a.count*3),3));}
const plateIndices=read(platePrimitive.indices),plateIndexCount=g.accessors[platePrimitive.indices].count;
plateSource.setIndex(new BufferAttribute(new Uint32Array(plateIndices.buffer,plateIndices.byteOffset,plateIndexCount),1));
const plate=createGripperPlate(plateSource,{firstTriangle:platePart.first_triangle,triangles:platePart.triangles});
const plateCount=plate.attributes.position.count,plateIndex=Buffer.alloc(plateCount*4);
for(let i=0;i<plateCount;i++)plateIndex.writeUInt32LE(i,i*4);
const geometryFor=p=>p.name===gripperPostCut.shell?{key:p.name,count:plateCount,first:0,triangles:plateCount/3,indices:plateIndex,attributes:{POSITION:Buffer.from(plate.attributes.position.array.buffer),NORMAL:Buffer.from(plate.attributes.normal.array.buffer)}}:{key:p.batch,count:g.accessors[source.get(p.batch).attributes.POSITION].count,first:p.first_triangle,triangles:p.triangles,indices:read(source.get(p.batch).indices),attributes:{POSITION:read(source.get(p.batch).attributes.POSITION),NORMAL:read(source.get(p.batch).attributes.NORMAL)}};
const geometryAdjustments=[{shell:platePart.name,type:'gripper-center-post-cut',sourceTriangles:platePart.triangles,renderedTriangles:plateCount/3,origin:gripperPostCut.origin,axis:gripperPostCut.axis,height:gripperPostCut.height,radius:gripperPostCut.radius}];
const out={asset:{version:'2.0',generator:'PVK experiment-only exact assemblies'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:finishNames.map(name=>({name})),accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
const blocks=[],buckets=new Map(),partRanges=[];let offset=0,vertices=0,primitives=0;
function accessor(data,definition){const view=out.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length})-1;blocks.push(data);offset+=data.length;const pad=(4-offset%4)%4;if(pad){blocks.push(Buffer.alloc(pad));offset+=pad;}return out.accessors.push({...definition,bufferView:view,byteOffset:0})-1;}
for(const p of meta.parts){const owner=owners.get(p.name)||'static';if(!buckets.has(owner))buckets.set(owner,[]);buckets.get(owner).push(p);}
for(const [owner,parts] of buckets){
  const byFinish=new Map();for(const p of parts){const f=shellMaterialIndex(p.name);if(!byFinish.has(f))byFinish.set(f,[]);byFinish.get(f).push(p);}
  const meshPrimitives=[];
  for(const [finish,list] of byFinish){
    const count=list.reduce((n,p)=>n+geometryFor(p).triangles*3,0),indices=Buffer.alloc(count*4),remaps=new Map(),used=[];let cursor=0;
    for(const p of list){const data=geometryFor(p);
      if(!remaps.has(data.key))remaps.set(data.key,new Int32Array(data.count).fill(-1));const remap=remaps.get(data.key),start=cursor;
      for(let i=data.first*3;i<(data.first+data.triangles)*3;i++){const old=data.indices.readUInt32LE(i*4);if(remap[old]<0){remap[old]=used.length;used.push([data,old]);}indices.writeUInt32LE(remap[old],cursor++*4);}
      partRanges.push({name:p.name,owner,finish,first:start/3,triangles:data.triangles});
    }
    const attributes={};
    for(const name of ['POSITION','NORMAL']){const data=Buffer.alloc(used.length*12),cache=new Map(),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      used.forEach(([part,old],i)=>{if(!cache.has(part.key))cache.set(part.key,part.attributes[name]);cache.get(part.key).copy(data,i*12,old*12,old*12+12);for(let axis=0;axis<3;axis++){const v=data.readFloatLE(i*12+axis*4);min[axis]=Math.min(min[axis],v);max[axis]=Math.max(max[axis],v);}});
      attributes[name]=accessor(data,{componentType:5126,type:'VEC3',count:used.length,...(name==='POSITION'?{min,max}:{})});
    }
    meshPrimitives.push({attributes,indices:accessor(indices,{componentType:5125,type:'SCALAR',count,min:[0],max:[used.length-1]}),material:finish});vertices+=used.length;primitives++;
  }
  const mesh=out.meshes.push({name:owner,primitives:meshPrimitives})-1,node=out.nodes.push({name:owner,mesh,extras:{assembly:owner}})-1;out.scenes[0].nodes.push(node);
}
out.buffers[0].byteLength=offset;let json=Buffer.from(JSON.stringify(out));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const head=Buffer.alloc(20),bh=Buffer.alloc(8);head.writeUInt32LE(0x46546c67);head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+offset,8);head.writeUInt32LE(json.length,12);head.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(offset);bh.writeUInt32LE(0x004e4942,4);
const glb=Buffer.concat([head,json,bh,...blocks]),packed=zlib.gzipSync(glb,{level:6});
fs.writeFileSync(path.join(dir,'experiment-interior.glb.gz'),packed);
const summary={...meta,profile:'experiment-assemblies-v2',source_triangles:meta.triangles,triangles:partRanges.reduce((n,p)=>n+p.triangles,0),geometry_adjustments:geometryAdjustments,primitives,assemblies:buckets.size,vertices,glb_bytes:glb.length,gzip_bytes:packed.length,specs,partRanges};
fs.writeFileSync(path.join(dir,'experiment-interior.json'),JSON.stringify(summary));
console.log(JSON.stringify({triangles:summary.triangles,adjustments:geometryAdjustments,primitives,assemblies:buckets.size,sourceBytes:meta.gzip_bytes,bytes:packed.length}));
