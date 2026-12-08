import * as THREE from 'three';

// Analytic source planes of shell 846: the 25 mm square is 2.2 mm thick.
// Preserve its source mesh (including the underside feature), but map all
// three local axes, not only its normal, onto each receiving fixture.
export const glassFrame={
  center:[2.293828365,2.0125438085,2.142887636],
  x:[.736818,.209149,-.642928],up:[-.04298527,.963516,.26417643],
  width:.025,thickness:.0022,filmLift:.000015
};
export function glassSourceQuaternion(){
  const y=new THREE.Vector3(...glassFrame.up).normalize(),x=new THREE.Vector3(...glassFrame.x);
  x.addScaledVector(y,-x.dot(y)).normalize();const z=x.clone().cross(y).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
}
export function createGlassFilm(){
  const geometry=new THREE.PlaneGeometry(glassFrame.width,glassFrame.width);
  geometry.rotateX(-Math.PI/2);
  geometry.translate(0,glassFrame.thickness/2+glassFrame.filmLift,0);
  geometry.applyQuaternion(glassSourceQuaternion());
  geometry.translate(...glassFrame.center);
  return geometry;
}
