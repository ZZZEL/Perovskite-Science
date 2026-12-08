import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { robotRig, solveRobotJoints, createRobotTrajectory } from './lab-robot-rig.js';
import { createSpinnerDriveCover } from './lab-equipment-cover.js';
import { glassSourceQuaternion, createGlassFilm } from './lab-glass-frame.js';
import { createLabMaterials, finishNames } from './lab-materials.js';

// This entry only knows the physically separated experiment interior.
// The cached immutable geometries are shared across mounts; materials and GPU
// contexts belong to each mount. No full CAD, schematic, grid or picking tree.
export const modelVariants=Object.freeze(['interior']);
// Share immutable CPU arrays, but keep disposal listeners and GPU ownership
// local to each renderer. BufferGeometry.clone() would copy all CAD arrays.
export function geometryView(source){
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(source.index);
  for(const [name,attribute] of Object.entries(source.attributes))geometry.setAttribute(name,attribute);
  geometry.groups=source.groups.map(group=>({...group}));
  geometry.boundingBox=source.boundingBox?.clone()||null;
  geometry.boundingSphere=source.boundingSphere?.clone()||null;
  return geometry;
}
let assetPromise;
const trajectories=new WeakMap();
async function loadAsset(onProgress){
  if(!assetPromise)assetPromise=(async()=>{
    const response=await fetch('./assets/lab-model/experiment-interior.glb.gz?v=assemblies2');
    if(!response.ok)throw Error('设备模型资源加载失败');
    const total=Number(response.headers.get('content-length'))||0;let loaded=0;
    const progress=new TransformStream({transform(chunk,controller){loaded+=chunk.length;onProgress?.(loaded,total);controller.enqueue(chunk);}});
    const stream=response.body.pipeThrough(progress).pipeThrough(new DecompressionStream('gzip'));
    const buffer=await new Response(stream).arrayBuffer();
    return new Promise((resolve,reject)=>new GLTFLoader().parse(buffer,'',g=>resolve(g.scene),reject));
  })().catch(error=>{assetPromise=null;throw error;});
  return assetPromise;
}
export function fitModelBounds(bounds,aspect,fov=38,direction=[1,.65,1.2]) {
  const target=bounds.getCenter(new THREE.Vector3()),eye=new THREE.Vector3(...direction).normalize();
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),eye).normalize(),up=new THREE.Vector3().crossVectors(eye,right);
  const tangent=Math.tan(THREE.MathUtils.degToRad(fov/2));let distance=.25;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    const p=new THREE.Vector3(x,y,z).sub(target);
    distance=Math.max(distance,p.dot(eye)+1.12*Math.max(Math.abs(p.dot(right))/(tangent*aspect),Math.abs(p.dot(up))/tangent));
  }
  return {target,position:eye.multiplyScalar(distance).add(target)};
}
export function centerModelProjection(camera,bounds,width,height){
  camera.clearViewOffset();camera.updateMatrixWorld();
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    const p=new THREE.Vector3(x,y,z).project(camera);left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.max(top,p.y);bottom=Math.min(bottom,p.y);
  }
  camera.setViewOffset(width,height,(left+right)*width/4,-(top+bottom)*height/4,width,height);
}
export function mount(host,{onReady,onError}={}){
  let alive=true,inView=true,frame=0,fittingCamera=false,autoFrame=true,cad,cadSourceRoot,cadBounds,robotTrajectory,configured=false;
  const mechanismGroups={},ownedGeometries=new Set(),ownedMaterials=new Set(),finishes=createLabMaterials();
  finishes.forEach(m=>ownedMaterials.add(m));
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;
  host.append(renderer.domElement);host.setAttribute('aria-busy','true');
  renderer.domElement.dataset.modelVariant='interior';renderer.domElement.dataset.materialMode='interior-finishes';
  const scene=new THREE.Scene();scene.background=new THREE.Color('#eef0f3');
  const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.04);
  scene.environment=environment.texture;room.dispose();pmrem.dispose();
  const camera=new THREE.PerspectiveCamera(38,1,.01,100);camera.zoom=1.3;
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=false;
  controls.minDistance=.25;controls.maxDistance=50;controls.maxPolarAngle=Math.PI*.98;
  scene.add(new THREE.HemisphereLight(0xffffff,0x747474,.4));
  const sun=new THREE.DirectionalLight(0xffffff,1.8);sun.position.set(5,10,7);scene.add(sun);
  const light=new THREE.DirectionalLight(0xf5f5f5,.35);light.position.set(-6,5,-4);scene.add(light);
  // Coalesce pointer, resize and pose changes into one actual render per frame.
  function draw(){
    if(!alive||!inView||document.hidden||frame)return;
    frame=requestAnimationFrame(()=>{frame=0;if(!alive||!inView||document.hidden)return;renderer.render(scene,camera);
      Object.assign(renderer.domElement.dataset,{renderCalls:String(renderer.info.render.calls),renderTriangles:String(renderer.info.render.triangles),renderFrames:String(Number(renderer.domElement.dataset.renderFrames||0)+1),pixelRatio:String(renderer.getPixelRatio())});});
  }
  function reset(){
    if(!cadBounds)return;
    fittingCamera=true;autoFrame=true;
    const fit=fitModelBounds(cadBounds,camera.aspect,38,[-.55,.75,1.5]);
    controls.target.copy(fit.target);camera.position.copy(fit.position);controls.update();camera.updateMatrixWorld();
    centerModelProjection(camera,cadBounds,host.clientWidth||1,host.clientHeight||1);fittingCamera=false;draw();
  }
  function configureMechanisms(parts,specs){
    if(configured||!cadSourceRoot)return;
    for(const spec of specs){
      let group=cadSourceRoot.getObjectByName(spec.id);
      if(spec.replica){const source=specs.find(s=>!s.replica&&s.shells.join()===spec.shells.join());group=mechanismGroups[source?.id]?.clone(true);if(group){group.name=spec.id;cadSourceRoot.add(group);}}
      if(!group)throw Error('缺少设备机构: '+spec.id);
      group.position.fromArray(spec.pivot);group.userData.rest=group.position.clone();group.userData.replica=!!spec.replica;
      // Each assembly is exclusively owned; no hidden static copy remains.
      if(!spec.replica)for(const child of group.children)child.position.fromArray(spec.pivot).multiplyScalar(-1);
      group.userData.levelQuaternion=spec.level?glassSourceQuaternion().invert():new THREE.Quaternion();
      group.visible=!spec.replica;mechanismGroups[spec.id]=group;
    }
    configured=true;
  }
  const status=host.querySelector('#labSceneStatus')||host.querySelector('[data-lab-model-status]');
  loadAsset((loaded,total)=>{if(alive&&status)status.textContent='正在加载设备模型 · '+(total?Math.round(loaded/total*100)+'%':Math.round(loaded/1048576)+' MB');}).then(model=>{
    if(!alive)return;
    cadSourceRoot=model.clone(true);
    const geometryViews=new Map();
    cadSourceRoot.traverse(o=>{if(!o.isMesh)return;
      if(!geometryViews.has(o.geometry)){const geometry=geometryView(o.geometry);geometryViews.set(o.geometry,geometry);ownedGeometries.add(geometry);}
      o.geometry=geometryViews.get(o.geometry);
      const index=finishNames.indexOf(o.material.name);o.material=finishes[index]||finishes[0];
    });
    // GLTFLoader collapses single-primitive assembly nodes into a Mesh. Wrap
    // those nodes uniformly so the same source-coordinate pivot math applies.
    for(const node of [...cadSourceRoot.children])if(node.isMesh){const group=new THREE.Group();group.name=node.name;node.name+='-surface';cadSourceRoot.remove(node);group.add(node);cadSourceRoot.add(group);}
    const sourceBounds=new THREE.Box3().setFromObject(cadSourceRoot),size=sourceBounds.getSize(new THREE.Vector3()),center=sourceBounds.getCenter(new THREE.Vector3());
    const cover=createSpinnerDriveCover();cover.traverse(o=>{if(o.isMesh){ownedGeometries.add(o.geometry);ownedMaterials.add(o.material);o.material=finishes[2];}});cadSourceRoot.add(cover);
    cadSourceRoot.position.sub(center);cad=new THREE.Group();cad.add(cadSourceRoot);
    const scale=9/Math.max(size.x,size.z);cad.scale.setScalar(scale);cad.position.y=size.y*scale/2;scene.add(cad);
    cadBounds=new THREE.Box3().setFromObject(cad);reset();host.setAttribute('aria-busy','false');onReady?.();
  }).catch(error=>{if(alive){host.setAttribute('aria-busy','false');onError?.(error);}});
  function poseMechanisms(pose={}){
    for(const [id,group] of Object.entries(mechanismGroups)){
      const value=pose[id]||{};group.position.copy(group.userData.rest);group.visible=value.visible??!group.userData.replica;
      if(value.offset)group.position.add(new THREE.Vector3(...value.offset));
      if(value.position)group.position.fromArray(value.position);
      group.rotation.set(...(value.rotation||[0,0,0]));
      if(value.quaternion)group.quaternion.fromArray(value.quaternion);
      if(value.level)group.quaternion.multiply(group.userData.levelQuaternion);
    }
    if(pose.robotTarget)poseRobot(pose.robotTarget,pose.jaw??1,pose.robotTime??0,pose.jawWidth??.018);
    drawProtocolVisuals(pose.visual);
    draw();
  }
  function poseRobot(target,jaw,time,jawWidth){
    if(!mechanismGroups.robotBase)return;
    const solution=robotTrajectory?robotTrajectory.at(time,target):solveRobotJoints(target);
    robotRig.forEach((joint,i)=>joint.groups.forEach(id=>{const group=mechanismGroups[id];if(!group)return;const frame=solution.frames[i];group.quaternion.copy(frame.q);group.position.copy(group.userData.rest).applyQuaternion(frame.q).add(frame.offset);}));
    const opening=new THREE.Vector3((jawWidth/2-.011063)+jaw*.012,0,0).applyQuaternion(solution.q);
    mechanismGroups.robotJawL.position.sub(opening);mechanismGroups.robotJawR.position.add(opening);
  }
  const protocolVisuals=new THREE.Group();let filmMesh,liquidMesh,streamMesh,beamMesh;
  function drawProtocolVisuals(v){
    if(!cadSourceRoot)return;
    if(!protocolVisuals.parent){
      cadSourceRoot.add(protocolVisuals);
      filmMesh=new THREE.Mesh(createGlassFilm(),new THREE.MeshStandardMaterial({color:0xc79b42,transparent:true,opacity:.6,metalness:.25,roughness:.4,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
      filmMesh.position.copy(mechanismGroups.glass.userData.rest).multiplyScalar(-1);filmMesh.userData.mechanism=true;mechanismGroups.glass.add(filmMesh);
      liquidMesh=new THREE.Mesh(new THREE.CylinderGeometry(.0022,.0022,.05,12),new THREE.MeshBasicMaterial({color:0xd29131,transparent:true,opacity:.8}));protocolVisuals.add(liquidMesh);
      streamMesh=new THREE.Mesh(new THREE.CylinderGeometry(.0007,.0007,1,8),new THREE.MeshBasicMaterial({color:0xd29131,transparent:true,opacity:.7}));protocolVisuals.add(streamMesh);
      beamMesh=new THREE.Mesh(new THREE.ConeGeometry(.018,.05,20,1,true),new THREE.MeshBasicMaterial({color:0x40c7c1,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide}));protocolVisuals.add(beamMesh);
      [filmMesh,liquidMesh,streamMesh,beamMesh].forEach(o=>{ownedGeometries.add(o.geometry);ownedMaterials.add(o.material);});
    }
    protocolVisuals.visible=!!v;filmMesh.visible=!!v&&v.film>0;if(!v)return;
    filmMesh.material.opacity=.25+Math.min(3,v.film)*.15;
    liquidMesh.visible=v.tipAttached&&v.fill>.001;liquidMesh.scale.y=v.fill;liquidMesh.position.fromArray(v.pipette).add(new THREE.Vector3(0,-v.tipLength+.025*v.fill,0));
    streamMesh.visible=!!v.stream;const tipBottom=v.pipette[1]-v.tipLength,surface=v.glass[1]+.0011,height=Math.max(.001,tipBottom-surface);streamMesh.scale.y=height;streamMesh.position.set(v.pipette[0],surface+height/2,v.pipette[2]);
    beamMesh.visible=!!v.scan;beamMesh.position.fromArray(v.observe).add(new THREE.Vector3(0,.03,0));
  }
  const resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(autoFrame)reset();else draw();}});resize.observe(host);
  const visibility=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView)draw();});visibility.observe(host);
  const onChange=()=>{if(!fittingCamera)autoFrame=false;draw();},onVisibility=()=>{if(!document.hidden)draw();};
  controls.addEventListener('change',onChange);document.addEventListener('visibilitychange',onVisibility);
  return {
    configureMechanisms,poseMechanisms,reset,
    prepareRobotMotion(workflow){if(!trajectories.has(workflow))trajectories.set(workflow,createRobotTrajectory(workflow));robotTrajectory=trajectories.get(workflow);},
    setMotion(){},
    dispose(){alive=false;cancelAnimationFrame(frame);resize.disconnect();visibility.disconnect();document.removeEventListener('visibilitychange',onVisibility);controls.dispose();ownedGeometries.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());environment.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}
  };
}
