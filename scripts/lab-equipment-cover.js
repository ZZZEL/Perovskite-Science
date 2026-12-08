import * as THREE from 'three';
import reference from '../assets/lab-model/spinner-drive-cover.json';

// Derived demo enclosure, not recovered source geometry. All coordinates use
// the original CAD metre frame; the four original fasteners remain untouched.
export function createSpinnerDriveCover() {
  const outline=reference.outline_xz_m;
  const cx=(Math.min(...outline.map(p=>p[0]))+Math.max(...outline.map(p=>p[0])))/2;
  const cz=(Math.min(...outline.map(p=>p[1]))+Math.max(...outline.map(p=>p[1])))/2;
  const top=reference.top_y_m,bottom=reference.bottom_y_m,plate=.002;
  const makeShape=cavity=>{
    const shape=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x-cx,cz-z)));
    shape.closePath();
    for(const [x,z] of reference.bolt_centers_xz_m){
      const hole=new THREE.Path();hole.absarc(x-cx,cz-z,reference.bolt_hole_radius_m,0,Math.PI*2,true);shape.holes.push(hole);
    }
    if(cavity){const hole=new THREE.Path();hole.absarc(0,0,.025,0,Math.PI*2,true);shape.holes.push(hole);}
    return shape;
  };
  const cover=new THREE.Group();cover.name='supplemental_spinner_drive_cover';
  cover.userData={supplemental:true,provenance:reference.provenance,sourceSha256:reference.source_sha256};
  for(const [name,y,depth,cavity] of [['skirt',bottom,top-bottom-plate,true],['lid',top-plate,plate,false]]){
    const geometry=new THREE.ExtrudeGeometry(makeShape(cavity),{depth,steps:1,bevelEnabled:false,curveSegments:48});
    geometry.rotateX(-Math.PI/2);geometry.translate(cx,y,cz);
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x727b88,metalness:.15,roughness:.5,side:THREE.DoubleSide}));
    mesh.name=`${cover.name}_${name}`;
    mesh.userData={mechanism:true,supplemental:true,provenance:reference.provenance};
    cover.add(mesh);
  }
  return cover;
}
