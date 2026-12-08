import * as THREE from 'three';

// Analytic cylinder axes extracted from the source STEP (metres, Y-up).
// A shell's bounding-box centre is NOT its hinge centre. In particular shell
// 801 is the moving shoulder housing, downstream of joint 2, not the base.
// Child transforms accumulate rotations about these source axes.
const V=a=>new THREE.Vector3(...a);
export const robotRig=[
  {pivot:V([2.19702122,1.78638912,1.98807461]),axis:V([0,1,0]),groups:['robotBase']},
  {pivot:V([2.26709192,1.86853909,1.99952437]),axis:V([.98691130,0,.16126404]).normalize(),groups:['robotShoulder','robotUpper']},
  {pivot:V([2.30177377,2.15723983,1.78727675]),axis:V([.98691130,0,.16126404]).normalize(),groups:['robotFore']},
  {pivot:V([2.25168177,2.30553750,2.04740207]),axis:V([.98691130,0,.16126404]).normalize(),groups:['robotWrist1']},
  {pivot:V([2.29302949,2.28921081,2.11371235]),axis:V([-.15538048,-.26765069,.95090484]).normalize(),groups:['robotWrist2']},
  {pivot:V([2.28779501,2.20964006,2.14567086]),axis:V([-.04298527,.96351600,.26417643]).normalize(),groups:['robotFlange','robotTool','robotJawL','robotJawR']}
];
export const toolRest=V([2.291,2.018,2.154]);
export function forwardRobot(angles){
  const q=new THREE.Quaternion(),offset=new THREE.Vector3(),frames=[],axes=[],pivots=[];
  for(let i=0;i<robotRig.length;i++){
    const joint=robotRig[i],pivot=joint.pivot.clone().applyQuaternion(q).add(offset),axis=joint.axis.clone().applyQuaternion(q);
    const turn=new THREE.Quaternion().setFromAxisAngle(axis,angles[i]);
    offset.sub(pivot).applyQuaternion(turn).add(pivot);q.premultiply(turn);
    pivots.push(pivot);axes.push(axis);frames.push({q:q.clone(),offset:offset.clone()});
  }
  return {tip:toolRest.clone().applyQuaternion(q).add(offset),q:q.clone(),frames,axes,pivots,angles:[...angles]};
}
function solveLinear(matrix,rhs){
  const a=matrix.map((row,i)=>[...row,rhs[i]]),n=rhs.length;
  for(let col=0;col<n;col++){
    let pivot=col;for(let row=col+1;row<n;row++)if(Math.abs(a[row][col])>Math.abs(a[pivot][col]))pivot=row;
    [a[col],a[pivot]]=[a[pivot],a[col]];const scale=a[col][col];if(Math.abs(scale)<1e-14)return Array(n).fill(0);
    for(let k=col;k<=n;k++)a[col][k]/=scale;
    for(let row=0;row<n;row++)if(row!==col){const f=a[row][col];for(let k=col;k<=n;k++)a[row][k]-=f*a[col][k];}
  }
  return a.map(row=>row[n]);
}
function errors(fk,target){
  const p=target.clone().sub(fk.tip),q=fk.q.clone().invert();if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);
  const length=Math.hypot(q.x,q.y,q.z),angle=2*Math.atan2(length,q.w),factor=length>1e-10?angle/length:2;
  return {position:p.length(),orientation:angle,values:[p.x,p.y,p.z,q.x*factor*.18,q.y*factor*.18,q.z*factor*.18]};
}
export function solveRobotJoints(target,seed=[0,0,0,0,0,0]){
  const desired=V(target),angles=[...seed];let fk;
  for(let iteration=0;iteration<100;iteration++){
    fk=forwardRobot(angles);const e=errors(fk,desired);if(e.position<.000002&&e.orientation<.00002)break;
    const columns=fk.axes.map((axis,i)=>{const v=axis.clone().cross(fk.tip.clone().sub(fk.pivots[i]));return[v.x,v.y,v.z,axis.x*.18,axis.y*.18,axis.z*.18];});
    const matrix=Array.from({length:6},(_,r)=>Array.from({length:6},(_,c)=>columns.reduce((s,col)=>s+col[r]*col[c],r===c?.000025:0)));
    const delta=solveLinear(matrix,e.values),step=columns.map(col=>col.reduce((s,v,i)=>s+v*delta[i],0));
    const scale=Math.min(1,.25/Math.max(...step.map(Math.abs)));for(let i=0;i<6;i++)angles[i]+=step[i]*scale;
  }
  fk=forwardRobot(angles);const error=errors(fk,desired);return{...fk,error:error.position,orientationError:error.orientation};
}
// Bake a continuous branch once per chosen workflow. Scrubbing then starts IK
// from that same branch instead of depending on the last frame displayed.
export function createRobotTrajectory(workflow){
  const samples=[];let seed=[0,0,0,0,0,0];
  const times=new Set([0,workflow.duration]);for(const seg of workflow.segments){times.add(seg.at);times.add(seg.end);if(seg.from.robot.some((v,i)=>v!==seg.to.robot[i]))for(let t=seg.at+.15;t<seg.end;t+=.15)times.add(t);}
  for(const t of [...times].sort((a,b)=>a-b)){const pose=solveRobotJoints(workflow.at(t).state.robot,seed);seed=pose.angles;samples.push({t,angles:seed,error:pose.error});}
  return {samples,at(time,target){let lo=0,hi=samples.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(samples[mid].t<=time)lo=mid;else hi=mid-1;}const a=samples[lo],b=samples[Math.min(lo+1,samples.length-1)],u=b.t>a.t?Math.max(0,Math.min(1,(time-a.t)/(b.t-a.t))):0;return solveRobotJoints(target,a.angles.map((v,i)=>v+(b.angles[i]-v)*u));}};
}
