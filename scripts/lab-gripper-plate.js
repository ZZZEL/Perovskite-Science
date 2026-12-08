import * as THREE from 'three';

// Display-only cut of shell 811. Analytic STEP cylinder: R4 mm, with its
// mounting plate's underside 34 mm above the cylinder end, along this axis.
export const gripperPostCut={shell:'cad_shell_0811',batch:19,firstTriangle:29984,triangles:2516,
  origin:[2.293789679,2.013410973,2.143125395],axis:[-.04298527,.963516,.26417643],height:.034,radius:.004};
export function createGripperPlate(source,range=gripperPostCut){
  const ref={...gripperPostCut,...range},origin=new THREE.Vector3(...ref.origin),axis=new THREE.Vector3(...ref.axis).normalize();
  const positions=[],normals=[],position=source.getAttribute('position'),normal=source.getAttribute('normal'),index=source.index;
  const height=p=>p.clone().sub(origin).dot(axis)-ref.height;
  const emit=(a,b,c)=>{for(const v of [a,b,c]){positions.push(...v.p.toArray());normals.push(...v.n.toArray());}};
  for(let triangle=ref.firstTriangle;triangle<ref.firstTriangle+ref.triangles;triangle++){
    const input=[0,1,2].map(j=>{const i=index.getX(triangle*3+j);return{p:new THREE.Vector3().fromBufferAttribute(position,i),n:new THREE.Vector3().fromBufferAttribute(normal,i)};});
    const output=[];
    for(let j=0;j<3;j++){
      const a=input[j],b=input[(j+1)%3],ha=height(a.p),hb=height(b.p),insideA=ha>=-1e-7,insideB=hb>=-1e-7;
      if(insideA)output.push(a);
      if(insideA!==insideB){const t=ha/(ha-hb);output.push({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize()});}
    }
    for(let j=1;j<output.length-1;j++)emit(output[0],output[j],output[j+1]);
  }
  // Close the old post opening flush with the underside of the retained plate.
  const center=origin.clone().addScaledVector(axis,ref.height),u=new THREE.Vector3(1,0,0).cross(axis).normalize(),v=axis.clone().cross(u),n=axis.clone().negate();
  for(let i=0;i<64;i++){
    const point=t=>center.clone().addScaledVector(u,Math.cos(t)*ref.radius).addScaledVector(v,Math.sin(t)*ref.radius);
    emit({p:center,n},{p:point((i+1)*Math.PI/32),n},{p:point(i*Math.PI/32),n});
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.computeBoundingBox();geometry.computeBoundingSphere();return geometry;
}
