import * as THREE from 'three';

// Display finishes assigned by retained CAD shell id, not source-authored colours.
// Keep this small palette shared by static parts and animated replicas.
const copperCaps=Array.from({length:9},(_,i)=>615+i);
const mixedIds=[646,798,800,801,803,805,807,...copperCaps];
const baseFinishNames=['silver','white','black','glass','blue','worktop','copper','support'];
export const finishNames=Object.freeze([...baseFinishNames,...mixedIds.map(id=>'surface-'+id)]);
// Photo reference: front magazine white, rear magazine blue; both contain
// clear tips. The spinner bowl is white, its adjacent motor is black, and
// the reagent-rack enclosure is bare stainless steel.
const white=new Set([663,798,799,800,801,803,804,805,807,1036,1128,1129]);
const black=new Set([
  // Rack top sheet is black; the outer enclosure and deep bore insert stay silver.
  485,508,602,604,609,646,
  // Optical carriage, probe barrel, cable guide and rail motor (photo 9).
  670,675,676,677,692,696,703,705,721,790,1718,1719,
  // Robot gripper actuator and its enclosing front/rear panels (photos 3–4).
  793,832,833,
  // Capping drive, linear gripper and motor housing.
  895,966,967,968,1007,1008,1009,1023,1024,1037,1054,1055,1056,1059,1771,1795,
  // Pipette rail end plates, energy chain, motor and both vertical enclosures.
  1452,1453,1491,1518,1519,1560,1561,1562,1564,1565,1566,
  1801,1802,1932,1997,2003
]);
for(let id=1460;id<=1473;id++)black.add(id);
const blue=new Set([1287,1288]);
// All linear stages and cable chains share black, including moving carriages.
// This overrides the structural finish only for the rail assemblies themselves.
const rails=new Set([
  673,674,675,676,677,678,679,
  964,965,966,967,968,969,970,1008,
  1052,1053,1054,1055,1056,1057,1059,
  1446,1448,1452,1453,1454,1455,1486,1487,1488,1489,1490,1491
]);
for(let id=868;id<=894;id++)rails.add(id);
for(let id=1460;id<=1473;id++)rails.add(id);
// Static mounting frames, posts, foot collars and load-bearing plates share
// a darker metal finish. Jaws and fasteners stay bright silver.
const supports=new Set([
  426,443,444,445,446,447,449,451,453,
  472,473,474,475,476,477,478,479,480,509,510,511,512,
  610,611,612,613,614,642,643,644,645,647,649,651,653,655,656,657,658,
  664,665,666,668,679,797,847,855,856,
  1026,1030,1046,1047,1048,1049,
  1446,1448,1449,1450,1454,1456,1457,1474,1477,1480,1483
]);
const glass=new Set([460,608,659,846,1022,1567,1568]);
// Two magazines: eight long clear bodies and five small metal contacts per
// repeated 13-shell column. Keep the contacts and the magazine housing opaque.
for(const start of [1130,1289]){
  for(let column=0;column<12;column++)for(const offset of [0,1,3,5,7,9,11,12])glass.add(start+column*13+offset);
  glass.add(start+156);
}
export function shellFinish(name){
  const id=Number(String(name).match(/(\d+)$/)?.[1]);
  return id===84?5:copperCaps.includes(id)?6:rails.has(id)?2:supports.has(id)?7:glass.has(id)?3:blue.has(id)?4:black.has(id)?2:white.has(id)?1:0;
}
// Some source shells combine multiple physical finishes in one CAD solid.
// Use its unchanged source-coordinate frame to colour their surfaces; no new
// geometry or transforms are introduced, so articulated parts keep the finish.
export function shellMaterialIndex(name){const detail=mixedIds.indexOf(Number(String(name).slice(-4)));return detail<0?shellFinish(name):baseFinishNames.length+detail;}
export function surfaceFinish(name,x,y,z){
  const id=Number(String(name).match(/(\d+)$/)?.[1]);
  if(copperCaps.includes(id))return y>=1.8682?6:0; // thin copper contact cap, silver support stem
  if(id===646)return y>1.8025&&z<2.311?1:2; // white hotplate body, black console
  if(id===798)return y>1.927||y<1.806?0:1; // robot base caps
  const axial=x*.98691130+z*.16126404;
  if(id===800||id===801)return axial>2.689?0:1;
  if(id===803)return axial<2.451?0:1;
  if(id===805)return axial>2.631?0:1;
  // Wrist end rings use the same silver grey as the other joint caps.
  // Measure along the source flange axis so the finish follows articulation.
  if(id===807){const wrist=(x-2.28749412)*-.04298527+(y-2.21638467)*.96351600+(z-2.14752010)*.26417643;return wrist<.004||wrist>.127?0:1;}
  return shellFinish(name);
}
export function createLabMaterials(){
  const silver=new THREE.MeshStandardMaterial({name:'拉丝银色金属',color:0xc8cdd2,metalness:.86,roughness:.3,envMapIntensity:.85,side:THREE.DoubleSide});
  const white=new THREE.MeshStandardMaterial({name:'白色喷涂外壳',color:0xf0f1ef,metalness:.05,roughness:.34,envMapIntensity:.65,side:THREE.DoubleSide});
  const black=new THREE.MeshStandardMaterial({name:'黑色哑光组件',color:0x22272d,metalness:.12,roughness:.4,envMapIntensity:.7,side:THREE.DoubleSide});
  const glass=new THREE.MeshPhysicalMaterial({name:'透明玻璃与吸头',color:0xedf7f8,metalness:0,roughness:.07,transmission:.9,ior:1.46,thickness:.0022,transparent:true,opacity:1,depthWrite:false,envMapIntensity:1,side:THREE.DoubleSide});
  const blue=new THREE.MeshStandardMaterial({name:'蓝色吸头储存盒',color:0x2468bb,metalness:0,roughness:.36,envMapIntensity:.65,side:THREE.DoubleSide});
  const worktop=new THREE.MeshStandardMaterial({name:'中性灰哑光台面',color:0x808080,metalness:0,roughness:.78,envMapIntensity:.3,side:THREE.DoubleSide});
  const copper=new THREE.MeshStandardMaterial({name:'低饱和铜色接触片',color:0xb7825b,metalness:.88,roughness:.34,envMapIntensity:.8,side:THREE.DoubleSide});
  const support=new THREE.MeshStandardMaterial({name:'中性深灰金属支架',color:0x787878,metalness:.82,roughness:.38,envMapIntensity:.8,side:THREE.DoubleSide});
  // Evaluate source coordinates per fragment, so a colour boundary remains
  // smooth even across large CAD triangles and follows the animated part.
  const predicates={646:'step(1.8025,p.y)*(1.0-step(2.311,p.z))',798:'step(1.806,p.y)*(1.0-step(1.927,p.y))',800:'1.0-step(2.689,a)',801:'1.0-step(2.689,a)',803:'step(2.451,a)',805:'1.0-step(2.631,a)',807:'step(0.004,dot(p-vec3(2.28749412,2.21638467,2.14752010),vec3(-.04298527,.96351600,.26417643)))*(1.0-step(0.127,dot(p-vec3(2.28749412,2.21638467,2.14752010),vec3(-.04298527,.96351600,.26417643))))'};
  for(const id of copperCaps)predicates[id]='step(1.8682,p.y)';
  const mixed=mixedIds.map(id=>{
    const material=(copperCaps.includes(id)?copper:white).clone(),other=id===646?black:silver;
    material.name='实物分色 '+id;
    material.onBeforeCompile=shader=>{
      shader.uniforms.labOtherColor={value:other.color};shader.uniforms.labOtherMetalness={value:other.metalness};shader.uniforms.labOtherRoughness={value:other.roughness};
      shader.vertexShader='varying vec3 vLabSource;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLabSource = position;');
      shader.fragmentShader='varying vec3 vLabSource;\nuniform vec3 labOtherColor;\nuniform float labOtherMetalness;\nuniform float labOtherRoughness;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nvec3 p=vLabSource; float a=p.x*.98691130+p.z*.16126404; float labWhite=${predicates[id]}; diffuseColor.rgb=mix(labOtherColor,diffuseColor.rgb,labWhite);`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(labOtherMetalness,metalnessFactor,labWhite);');
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(labOtherRoughness,roughnessFactor,labWhite);');
    };
    material.customProgramCacheKey=()=>`lab-source-finish-${copperCaps.includes(id)?'copper-cap':id}`;
    return material;
  });
  return [silver,white,black,glass,blue,worktop,copper,support,...mixed];
}
export function groupShellFinishes(geometry,parts,hidden=new Set(),hiddenIndex=finishNames.length){
  geometry.clearGroups();
  const append=(start,count,materialIndex)=>{const last=geometry.groups.at(-1);if(last&&last.materialIndex===materialIndex&&last.start+last.count===start)last.count+=count;else geometry.addGroup(start,count,materialIndex);};
  for(const p of parts){
    const materialIndex=hidden.has(p.name)?hiddenIndex:shellMaterialIndex(p.name),start=p.first_triangle*3,count=p.triangles*3;
    append(start,count,materialIndex);
  }
}
