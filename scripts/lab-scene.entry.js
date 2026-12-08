import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { robotRig, solveRobotJoints, createRobotTrajectory } from './lab-robot-rig.js';
import { createSpinnerDriveCover } from './lab-equipment-cover.js';
import { createGripperPlate, gripperPostCut } from './lab-gripper-plate.js';
import { glassSourceQuaternion, createGlassFilm } from './lab-glass-frame.js';
import { createLabMaterials, groupShellFinishes, shellFinish } from './lab-materials.js';
import interiorMetadata from '../assets/lab-model/expert-lab-interior.json';
export { createLabMaterials, groupShellFinishes, shellFinish } from './lab-materials.js';
export { glassFrame, glassSourceQuaternion, createGlassFilm } from './lab-glass-frame.js';
export { createGripperPlate, gripperPostCut } from './lab-gripper-plate.js';
export { createSpinnerDriveCover } from './lab-equipment-cover.js';
export { robotRig, solveRobotJoints, createRobotTrajectory, forwardRobot } from './lab-robot-rig.js';

const modelPromises=new Map();
export const modelVariants=Object.freeze(['full','interior']);
function expertModel(onProgress,variant='full') {
  const interior=variant==='interior',stem=interior?'expert-lab-interior':'expert-lab-hires',manifestKey=interior?'PVKExpertInteriorFile':'PVKExpertHiResFile',chunkKey=interior?'PVKExpertInteriorChunk':'PVKExpertHiResChunk';
  if (!modelPromises.has(variant)) modelPromises.set(variant,new Promise((resolve,reject)=>{
    const fail=e=>{modelPromises.delete(variant);reject(e);};
    const parse=async packed=>{
      try {
        onProgress?.(0,-1);
        if(typeof DecompressionStream==='undefined')throw Error('浏览器不支持无损模型解压，请使用当前版本 Chrome 或 Edge');
        const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
        const buffer=await new Response(stream).arrayBuffer();
        new GLTFLoader().parse(buffer,'',g=>resolve(g.scene),fail);
      }catch(e){fail(e);}
    };
    if(location.protocol!=='file:'){
      fetch(`./assets/lab-model/${stem}.glb.gz?v=interior1`).then(async response=>{
        if(!response.ok)throw Error('模型资源加载失败');
        const total=Number(response.headers.get('content-length'))||0,reader=response.body.getReader(),chunks=[];let loaded=0;
        while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);loaded+=value.length;onProgress?.(loaded,total);}
        const packed=new Uint8Array(loaded);let offset=0;for(const chunk of chunks){packed.set(chunk,offset);offset+=chunk.length;}
        parse(packed);
      }).catch(fail);
      return;
    }
    const fromScript=async()=>{
      try {
        const manifest=window[manifestKey],packed=new Uint8Array(manifest.bytes);let offset=0;
        for(let part=0;part<manifest.chunks;part++){
          await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=`./assets/lab-model/${stem}-chunk-${part}.js`;s.onload=()=>{s.remove();resolve();};s.onerror=()=>{s.remove();reject(Error('模型分片加载失败'));};document.body.append(s);});
          const raw=atob(window[chunkKey]);for(let i=0;i<raw.length;i++)packed[offset+i]=raw.charCodeAt(i);offset+=raw.length;delete window[chunkKey];onProgress?.(offset,manifest.bytes);
        }
        parse(packed);
      }
      catch(e){fail(e);}
    };
    if(window[manifestKey]){fromScript();return;}
    const script=document.createElement('script');script.src=`./assets/lab-model/${stem}-data.js`;script.onload=fromScript;script.onerror=()=>{script.remove();fail(Error('高保真模型加载失败'));};document.body.append(script);
  })); return modelPromises.get(variant);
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
export function mount(host,{showCAD=true,modelVariant='full',processLayout='legacy',onPick,onReady,onError}={}) {
  const interior=modelVariant==='interior';
  const finishes=createLabMaterials(),neutral=new THREE.MeshStandardMaterial({color:0x727b88,metalness:.15,roughness:.5,envMapIntensity:.35,side:THREE.DoubleSide});
  const invisible=neutral.clone();invisible.visible=false;
  const colourMaterials=[...finishes,invisible],neutralMaterials=[...finishes.map(()=>neutral),invisible];
  let showFinishes=interior;
  function applyFinishes(){
    if(!cad)return;
    cad.traverse(o=>{if(o.isMesh&&o.userData.finishGrouped)o.material=showFinishes?colourMaterials:neutralMaterials;
      else if(o.isMesh&&o.userData.finishIndex!==undefined)o.material=showFinishes?finishes[o.userData.finishIndex]:neutral;});
    renderer.domElement.dataset.materialMode=showFinishes?'interior-finishes':'neutral-cad';
  }
  host.setAttribute('aria-busy',String(showCAD));
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.max(devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.9;host.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','可旋转的实验设备三维场景；可用上方步骤按钮定位工位');
  renderer.domElement.dataset.modelVariant=modelVariant;
  // User-approved pale grey from the full-model preview; shared by CAD views.
  const cadBackground='#eef0f3';
  const scene=new THREE.Scene();scene.background=new THREE.Color(showCAD?cadBackground:'#eef0f3');
  const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(room,0.04);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  const camera=new THREE.PerspectiveCamera(38,1,0.01,100);camera.position.set(8,7,10);camera.zoom=interior?1.3:1;
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=!interior;controls.minDistance=0.25;controls.maxDistance=50;controls.maxPolarAngle=Math.PI*0.98;controls.target.set(0,0.4,0);
  scene.add(new THREE.HemisphereLight(0xffffff,0x747474,0.4));const sun=new THREE.DirectionalLight(0xffffff,1.8);sun.position.set(5,10,7);scene.add(sun);
  const light=new THREE.DirectionalLight(0xf5f5f5,0.35);light.position.set(-6,5,-4);scene.add(light);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({color:0xe8ebef}));ground.rotation.x=-Math.PI/2;ground.position.y=-0.06;scene.add(ground);
  const grid=new THREE.GridHelper(20,40,0xd1d6de,0xe0e4ea);grid.position.y=-0.055;scene.add(grid);
  const schematic=new THREE.Group();scene.add(schematic);
  const staticMat=new THREE.MeshStandardMaterial({color:0xd6dfdb,metalness:0.25,roughness:0.55});
  const whiteMat=new THREE.MeshStandardMaterial({color:0xfafcfb,roughness:0.6});
  const darkMat=new THREE.MeshStandardMaterial({color:0x495e55,metalness:0.3,roughness:0.4});
  const greenMat=new THREE.MeshStandardMaterial({color:0x1b9857,metalness:0.15,roughness:0.45});
  const glassMat=new THREE.MeshStandardMaterial({color:0x9fc9bb,transparent:true,opacity:0.35,roughness:0.2});
  function box(parent,w,h,d,x,y,z,mat=staticMat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
  function cylinder(parent,r,h,x,y,z,mat=staticMat){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,40),mat);m.position.set(x,y,z);parent.add(m);return m;}
  function label(text){const c=document.createElement('canvas');c.width=384;c.height=80;const ctx=c.getContext('2d');ctx.fillStyle='#31493d';ctx.font='500 30px "Segoe UI", sans-serif';ctx.textAlign='center';ctx.fillText(text,192,49);const t=new THREE.CanvasTexture(c),s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false}));s.scale.set(1.65,0.34,1);return s;}
  const stations=[],picks=[],targets=[[-3.3,0,-1.05],[0,0,-1.05],[3.3,0,-1.05],[-3.3,0,1.5],[0,0,1.5],[3.3,0,1.5]];
  const names=processLayout==='device'?['01 基底就位','02 母液配比','03 控温振荡','04 前驱液滴加','05 三段旋涂','06 光谱采集']:['01 基底准备','02 前驱液配制','03 上样滴液','04 旋涂成膜','05 退火结晶','06 薄膜表征'];
  let spinner,head;
  targets.forEach(([x,y,z],i)=>{
    const kind=processLayout==='device'?[0,1,4,2,3,5][i]:i;
    const g=new THREE.Group();g.position.set(x,y,z);schematic.add(g);
    const base=box(g,2.25,0.48,1.65,0,0.27,0,whiteMat);base.userData.step=i;picks.push(base);
    const top=box(g,2.1,0.06,1.5,0,0.55,0,darkMat);
    const rim=new THREE.Mesh(new THREE.BoxGeometry(2.35,0.05,1.75),greenMat);rim.position.y=0.03;rim.visible=false;g.add(rim);
    if(kind===0){box(g,1.2,0.1,0.9,0,0.65,0);for(let k=0;k<4;k++)box(g,0.28,0.025,0.4,-0.45+k*0.3,0.72,0,glassMat);}
    if(kind===1){for(let k=0;k<3;k++){cylinder(g,0.18,0.55,-0.55+k*0.55,0.87,0,glassMat);cylinder(g,0.19,0.08,-0.55+k*0.55,1.16,0,darkMat);}}
    if(kind===2){box(g,0.15,1.55,0.2,-0.9,1.25,-0.5);box(g,1.7,0.12,0.2,-0.15,2,-0.5);head=cylinder(g,0.06,0.6,0.1,1.5,0,darkMat);box(g,0.6,0.04,0.6,0.1,0.62,0,glassMat);}
    if(kind===3){cylinder(g,0.65,0.2,0,0.72,0);spinner=new THREE.Group();spinner.position.y=0.87;g.add(spinner);cylinder(spinner,0.45,0.06,0,0,0,darkMat);box(spinner,0.5,0.035,0.5,0,0.06,0,glassMat);box(spinner,0.38,0.015,0.03,0.1,0.09,0,greenMat);}
    if(kind===4){box(g,1.65,0.1,1.2,0,0.7,0,darkMat);for(let n=0;n<6;n++)box(g,0.35,0.025,0.35,-0.55+(n%3)*0.55,0.78,-0.3+Math.floor(n/3)*0.6,glassMat);}
    if(kind===5){box(g,0.5,1.1,0.5,0.55,1.15,-0.35);box(g,1.1,0.2,0.4,0.15,1.75,-0.35);cylinder(g,0.13,0.4,-0.25,1.5,-0.35,darkMat);}
    const tag=label(names[i]);tag.position.set(0,0.15,1.05);g.add(tag);stations.push({g,rim,top});
  });
  const sample=box(schematic,0.35,0.035,0.35,-3.3,0.85,-1.05,greenMat);
  const gripper=box(schematic,0.55,0.12,0.22,-3.3,1.6,-1.05,darkMat);
  const from=new THREE.Vector3(),to=new THREE.Vector3();let transferAt=-Infinity;
  let cad,cadSourceRoot,cadBounds,cadHeight=3,cadRadius=6,alive=true,playing=true,inView=true,frame=0,autoFrame=true,fittingCamera=false,currentView='iso',data={step:0,progress:0,elapsed:0,running:false,label:''};
  let hiddenShells=[],robotTrajectory,gripperPlate;const mechanismGroups={},movingShells=new Set([gripperPostCut.shell]);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  schematic.visible=!showCAD;grid.visible=!showCAD;
  const status=host.querySelector('#labSceneStatus');
  function statusText(text){if(status)status.textContent=text;}
  statusText(showCAD?'正在加载 STEP 高保真模型…':'六工位动作示意 · 非专家装配映射');
  expertModel((loaded,total)=>{if(alive&&showCAD)statusText(total===-1?'正在解压并准备高保真几何…':`正在加载高保真模型 · ${total?Math.round(loaded/total*100)+'%':Math.round(loaded/1048576)+' MB'}`);},modelVariant).then(model=>{
    if(!alive)return;
    cad=model.clone(true);cadSourceRoot=cad;
    cad.traverse(o=>{
      if(interior||!o.isMesh||Number(o.name.match(/(\d+)$/)?.[1])!==gripperPostCut.batch)return;
      gripperPlate=new THREE.Mesh(createGripperPlate(o.geometry),o.material.clone());
      gripperPlate.name='gripper_plate_without_center_post';gripperPlate.userData.mechanism=true;
      const original=o.geometry,geometry=original.clone(),start=gripperPostCut.firstTriangle*3,end=start+gripperPostCut.triangles*3;
      geometry.clearGroups();geometry.addGroup(0,start,0);geometry.addGroup(end,original.index.count-end,0);o.geometry=geometry;o.userData.postRemovedSource=true;
    });
    if(gripperPlate)cad.add(gripperPlate);
    const bounds=new THREE.Box3().setFromObject(cad),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    cadSourceRoot.add(createSpinnerDriveCover());
    cad.position.sub(center);const wrapper=new THREE.Group();wrapper.add(cad);const scale=9/Math.max(size.x,size.z);wrapper.scale.setScalar(scale);wrapper.position.y=size.y*scale/2;scene.add(wrapper);cad=wrapper;cadHeight=size.y*scale;cadRadius=size.length()*scale/2;
    cad.traverse(o=>{if(o.isMesh){if(!o.geometry.getAttribute('normal'))o.geometry.computeVertexNormals();o.material=o.userData.postRemovedSource?[neutral]:neutral;
      if(o.userData.supplemental||o===gripperPlate)o.userData.finishIndex=o.userData.supplemental?2:0;
      if(interior&&!o.userData.mechanism){const batch=Number(o.name.match(/(\d+)$/)?.[1]),parts=interiorMetadata.parts.filter(p=>p.batch===batch);
        if(parts.length){const geometry=new THREE.BufferGeometry();geometry.setIndex(o.geometry.index);for(const [name,attribute] of Object.entries(o.geometry.attributes))geometry.setAttribute(name,attribute);geometry.boundingBox=o.geometry.boundingBox;geometry.boundingSphere=o.geometry.boundingSphere;groupShellFinishes(geometry,parts);o.geometry=geometry;o.userData.finishGrouped=true;}}
    }});
    applyFinishes();
    cadBounds=new THREE.Box3().setFromObject(cad);
    setCAD(showCAD);draw();host.setAttribute('aria-busy','false');onReady?.();
  }).catch(e=>{if(!alive)return;host.setAttribute('aria-busy','false');statusText(showCAD?'STEP 高保真模型加载失败，请刷新重试':'工艺动作示意 · 专家模型暂不可用');onError?.(e);});
  function setCAD(value){showCAD=value;scene.background.set(value?cadBackground:'#eef0f3');if(cad)cad.visible=value;schematic.visible=!value;grid.visible=!value;ground.visible=!value;statusText(value?(cad?'STEP 高保真模型 · 原始设备几何 · 无减面':'正在加载 STEP 高保真模型…'):'六工位动作示意 · 非专家装配映射');reset();}
  function setView(view='iso'){
    currentView=view;fittingCamera=true;autoFrame=true;
    controls.target.set(0,showCAD&&cad?cadHeight/2:0.4,0);
    if(showCAD&&cad){
      const halfAngle=Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*Math.min(1,camera.aspect));
      const distance=cadRadius/Math.sin(halfAngle)*1.06;
      const directions={iso:interior?[-.55,.75,1.5]:[1,.65,1.2],front:[0,0,1],rear:[0,0,-1],left:[-1,0,0],right:[1,0,0],top:[0,1,.001]};
      camera.position.copy(new THREE.Vector3(...(directions[view]||directions.iso)).normalize().multiplyScalar(distance).add(controls.target));
      if(interior){const fit=fitModelBounds(cadBounds,camera.aspect,camera.fov,directions[view]||directions.iso);controls.target.copy(fit.target);camera.position.copy(fit.position);}
    }else camera.position.set(8,7,10);
    controls.update();camera.updateMatrixWorld();
    if(interior&&cad)centerModelProjection(camera,cadBounds,host.clientWidth||1,host.clientHeight||1);
    fittingCamera=false;draw();
  }
  function reset(){setView('iso');}
  function update(next){const changed=next.step!==data.step||next.label!==data.label;data=next;stations.forEach((s,i)=>s.rim.visible=i===data.step);const target=targets[data.step]||targets[0];to.set(target[0],0.85,target[2]);if(changed&&playing&&!reduced.matches){from.copy(sample.position);transferAt=performance.now();}else if(!Number.isFinite(transferAt)||reduced.matches||!playing)sample.position.copy(to);draw();}
  function draw(){if(alive&&inView&&!document.hidden)renderer.render(scene,camera);}
  function animate(){if(!alive)return;frame=requestAnimationFrame(animate);if(!inView||document.hidden||showCAD||!playing||reduced.matches)return;
    if(!data.running&&performance.now()-transferAt>=700)return;
    const progress=Math.min(1,(performance.now()-transferAt)/700);
    if(progress<1&&playing&&!reduced.matches){const eased=(1-Math.cos(Math.PI*progress))/2;sample.position.lerpVectors(from,to,eased);sample.position.y+=Math.sin(Math.PI*progress)*0.65;}else sample.position.copy(to);
    gripper.position.copy(sample.position);gripper.position.y+=0.45;gripper.visible=progress<1&&!showCAD;
    if(playing&&!reduced.matches&&data.running&&!showCAD){if(data.step===3)spinner.rotation.y=performance.now()*0.006;if(data.step===2)head.position.y=1.5-Math.sin(performance.now()*0.002)*0.18;}
    renderer.render(scene,camera);
  }
  let down;
  const pointerdown=e=>{down=[e.clientX,e.clientY];};
  const pointerup=e=>{if(showCAD&&cad||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const rect=host.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(picks)[0];if(hit)onPick?.(hit.object.userData.step);};
  // Inspection uses exact retained shell ranges; the source geometry is never edited.
  function setShellFilter(parts,hiddenNames=[]){
    if(!cad)return;
    hiddenShells=hiddenNames;
    showFinishes=interior||hiddenNames.length>0;
    const hidden=new Set([...hiddenNames,...movingShells]);
    cadSourceRoot.traverse(o=>{
      if(!o.isMesh||o.userData.mechanism)return;
      if(!o.userData.inspectionOriginal){
        o.userData.inspectionOriginal={geometry:o.geometry,material:Array.isArray(o.material)?o.material[0]:o.material};
        const g=new THREE.BufferGeometry();g.setIndex(o.geometry.index);
        for(const [name,attribute] of Object.entries(o.geometry.attributes))g.setAttribute(name,attribute);
        g.boundingBox=o.geometry.boundingBox;g.boundingSphere=o.geometry.boundingSphere;
        o.userData.inspectionGeometry=g;
        const invisible=o.userData.inspectionOriginal.material.clone();invisible.visible=false;o.userData.inspectionHidden=invisible;
      }
      const original=o.userData.inspectionOriginal;
      const batch=Number(o.name.match(/(\d+)$/)?.[1]);
      const geometry=o.userData.inspectionGeometry;geometry.clearGroups();
      groupShellFinishes(geometry,parts.filter(p=>p.batch===batch),hidden);
      o.geometry=geometry;o.userData.finishGrouped=true;
    });
    applyFinishes();
    draw();
  }
  function configureMechanisms(parts,specs){
    if(!cadSourceRoot||Object.keys(mechanismGroups).length)return;
    const known=new Set(parts.map(p=>p.name)),assigned=new Set();
    for(const spec of specs)for(const name of spec.shells){
      if(!known.has(name))throw Error('机构部件映射不完整: '+name);
      if(assigned.has(name)&&!spec.replica)throw Error('机构部件重复: '+name);assigned.add(name);
    }
    const batches=[];cadSourceRoot.traverse(o=>{if(o.isMesh&&!o.userData.mechanism)batches.push(o);});
    for(const spec of specs){
      const selected=parts.filter(p=>spec.shells.includes(p.name));
      if(selected.length!==spec.shells.length)throw Error('机构部件映射不完整');
      const group=new THREE.Group();group.position.fromArray(spec.pivot);group.userData.rest=group.position.clone();group.userData.replica=!!spec.replica;group.userData.levelQuaternion=new THREE.Quaternion();
      const localBounds=new THREE.Box3();for(const p of selected){localBounds.expandByPoint(new THREE.Vector3(...p.bounds_m[0]));localBounds.expandByPoint(new THREE.Vector3(...p.bounds_m[1]));}
      localBounds.translate(new THREE.Vector3(...spec.pivot).negate());group.userData.localBounds=localBounds;
      for(const source of batches){
        const subset=selected.filter(p=>p.name!==gripperPostCut.shell&&p.batch===Number(source.name.match(/(\d+)$/)?.[1]));if(!subset.length)continue;
        const original=source.userData.inspectionOriginal||source,geometry=new THREE.BufferGeometry();geometry.setIndex(original.geometry.index);
        for(const [name,attribute] of Object.entries(original.geometry.attributes))geometry.setAttribute(name,attribute);
        groupShellFinishes(geometry,subset);
        geometry.boundingBox=original.geometry.boundingBox;geometry.boundingSphere=original.geometry.boundingSphere;
        const mesh=new THREE.Mesh(geometry,showFinishes?colourMaterials:neutralMaterials);mesh.position.fromArray(spec.pivot).multiplyScalar(-1);mesh.userData.mechanism=true;mesh.userData.finishGrouped=true;group.add(mesh);
        if(spec.level&&spec.id==='glass')group.userData.levelQuaternion.copy(glassSourceQuaternion().invert());
        else if(spec.level){
          const pos=geometry.getAttribute('position'),index=geometry.index;let largest=0,normal=new THREE.Vector3(0,1,0);
          for(const part of subset)for(let i=part.first_triangle*3;i<(part.first_triangle+part.triangles)*3;i+=3){
            const a=new THREE.Vector3().fromBufferAttribute(pos,index.getX(i)),b=new THREE.Vector3().fromBufferAttribute(pos,index.getX(i+1)),c=new THREE.Vector3().fromBufferAttribute(pos,index.getX(i+2));
            const n=b.sub(a).cross(c.sub(a));if(n.lengthSq()>largest){largest=n.lengthSq();normal.copy(n).normalize();}
          }
          if(normal.y<0)normal.negate();group.userData.levelQuaternion.setFromUnitVectors(normal,new THREE.Vector3(0,1,0));
        }
      }
      if(spec.shells.includes(gripperPostCut.shell)&&gripperPlate){gripperPlate.position.fromArray(spec.pivot).multiplyScalar(-1);group.add(gripperPlate);}
      cadSourceRoot.add(group);mechanismGroups[spec.id]=group;
      for(const p of selected)movingShells.add(p.name);
    }
    setShellFilter(parts,hiddenShells);
  }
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
      protocolVisuals.traverse(o=>{if(o.isMesh)o.userData.mechanism=true;});
    }
    protocolVisuals.visible=!!v;filmMesh.visible=!!v&&v.film>0;if(!v)return;
    filmMesh.material.opacity=.25+Math.min(3,v.film)*.15;
    liquidMesh.visible=v.tipAttached&&v.fill>.001;liquidMesh.scale.y=v.fill;liquidMesh.position.fromArray(v.pipette).add(new THREE.Vector3(0,-v.tipLength+.025*v.fill,0));
    streamMesh.visible=!!v.stream;const tipBottom=v.pipette[1]-v.tipLength,surface=v.glass[1]+.0011,height=Math.max(.001,tipBottom-surface);streamMesh.scale.y=height;streamMesh.position.set(v.pipette[0],surface+height/2,v.pipette[2]);
    beamMesh.visible=!!v.scan;beamMesh.position.fromArray(v.observe).add(new THREE.Vector3(0,.03,0));
  }
  function focusMechanism(id){
    if(id==='overview'){reset();return;}
    const bounds=new THREE.Box3();
    const include=name=>{const group=mechanismGroups[name];if(!group?.visible)return;group.updateWorldMatrix(true,false);bounds.union(group.userData.localBounds.clone().applyMatrix4(group.matrixWorld));};
    const region=(min,max)=>{cadSourceRoot.updateWorldMatrix(true,false);bounds.union(new THREE.Box3(new THREE.Vector3(...min),new THREE.Vector3(...max)).applyMatrix4(cadSourceRoot.matrixWorld));};
    // Frame the receiving object as well as the moving mechanism.
    if(id==='robot') ['robotBase','robotUpper','robotFore','robotWrist1','robotWrist2','robotFlange','robotTool','glass'].forEach(include);
    else if(id==='capHead'||id==='capSlide') ['capHead','capSpindle','capSlide','capJawL','capJawR'].forEach(include);
    else if(id==='pipette'||id==='carriage') {include('pipette');include('pipetteHousing');region([2.60,1.79,1.74],[2.76,1.99,2.44]);}
    else if(id==='waste') {include('pipette');region([2.60,1.73,2.05],[2.76,1.94,2.21]);}
    else if(id==='rotor') {include('rotor');include('glass');region([2.59,1.75,1.78],[2.78,2.12,2.02]);}
    else if(id==='storage') {region([1.68,1.74,2.10],[1.92,1.90,2.33]);include('glass');}
    else if(id==='reagentRack') {include('reagentRack');['bottle0','bottle1','bottle2','lid0','lid1','lid2'].forEach(include);region([2.239,1.749,2.270],[2.465,1.860,2.496]);}
    else {include(id);if(id==='optics')include('glass');}
    if(bounds.isEmpty())return;
    const center=bounds.getCenter(new THREE.Vector3()),radius=bounds.getSize(new THREE.Vector3()).length()/2;
    const halfAngle=Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*Math.min(1,camera.aspect));
    const direction=id==='rotor'?[-1,1.7,-1.2]:id==='carriage'||id==='pipette'||id==='waste'?[-1,.65,1.2]:id==='capHead'||id==='capSlide'?[-.2,.65,-1.2]:[1,.65,1.2];
    controls.target.copy(center);camera.position.copy(new THREE.Vector3(...direction).normalize().multiplyScalar(Math.max(1.2,radius/Math.sin(halfAngle)*1.4)).add(center));controls.update();draw();
  }
  renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointerup',pointerup);
  const observer=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(interior&&autoFrame&&cad)setView(currentView);else draw();}});observer.observe(host);
  const visibility=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView)draw();});visibility.observe(host);controls.addEventListener('change',()=>{if(!fittingCamera)autoFrame=false;draw();});if(!interior)animate();
  const onVisibility=()=>{if(!document.hidden)draw();};document.addEventListener('visibilitychange',onVisibility);
  return {prepareRobotMotion(workflow){robotTrajectory=createRobotTrajectory(workflow);},update,setCAD,reset,setView,setShellFilter,configureMechanisms,poseMechanisms,focusMechanism,setResolution(value){renderer.setPixelRatio(value==='native'?devicePixelRatio||1:Number(value));renderer.setSize(host.clientWidth,host.clientHeight,false);draw();},setMotion(v){playing=v;},dispose(){alive=false;document.removeEventListener('visibilitychange',onVisibility);cancelAnimationFrame(frame);observer.disconnect();visibility.disconnect();controls.dispose();environment.dispose();renderer.dispose();renderer.domElement.remove();schematic.traverse(o=>{o.geometry?.dispose();if(o.isSprite)o.material.map?.dispose();});scene.traverse(o=>{if(o.userData.mechanism){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}else if(o.userData.inspectionOriginal){o.userData.inspectionOriginal.material.dispose();o.userData.inspectionHidden.dispose();o.userData.inspectionGeometry.dispose();}else if(o.material&&!Array.isArray(o.material))o.material.dispose();});[...finishes,neutral,invisible].forEach(m=>m.dispose());}};
}
