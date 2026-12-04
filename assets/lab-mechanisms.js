/* User-described workflow on retained STEP geometry. Metres, Y-up.
 * Illustrative joint travel, not a machine program or experimental measurement. */
(function(root){
  const sourceHash='473b668739d9411bc62ac820fcaac81ed2b9bedba9ed63e1cfb846aa3ff3932b';
  const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i),shell=id=>`cad_shell_${String(id).padStart(4,'0')}`;
  const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),clone=v=>JSON.parse(JSON.stringify(v));
  function robotTravel(a,b,t){
    const center=[2.19702,1.98807],ax=a[0]-center[0],az=a[2]-center[1],bx=b[0]-center[0],bz=b[2]-center[1];
    const angleA=Math.atan2(az,ax),angleB=Math.atan2(bz,bx),turn=Math.atan2(Math.sin(angleB-angleA),Math.cos(angleB-angleA));
    const radius=Math.hypot(ax,az)+(Math.hypot(bx,bz)-Math.hypot(ax,az))*t,angle=angleA+turn*t;
    return[center[0]+radius*Math.cos(angle),a[1]+(b[1]-a[1])*t,center[1]+radius*Math.sin(angle)];
  }
  // Hole axes and support height are from analytic STEP cylinders/planes,
  // not an estimated grid. Bottle/needle pivots share those exact CAD axes.
  const bottlePivot=[2.321021218,1.91758912,1.637074611],pipettePivot=[2.683521218,2.064788357,2.412574611];
  const P={home:[2.291,2.018,2.154],cap:[2.321,1.9176,1.6371],capLeft:[2.1235,1.9176,1.6371],stand:[2.68352,1.93839,2.02807],spin:[2.6835,1.874,1.9181],glassRack:[2.137,1.855,2.4081],store:[1.828,1.877,2.264],observe:[1.768,1.877,2.144],bin:[2.6835,1.934,2.130],rack:[[2.428493192,1.82438912,2.310688668],[2.398493192,1.82438912,2.310688668],[2.368493192,1.82438912,2.310688668]],pipetteHome:[2.683521218,2.08,2.43],tips:[[2.70802,1.894197,2.321075],[2.71702,1.894197,2.321075],[2.72602,1.894197,2.321075]],opticsHome:-.20,opticsObserve:-.067};
  Object.assign(P,{glassRack:[2.137021218,1.84648912,2.408074611],spin:[2.683521218,1.86578912,1.918074611],store:[1.828021218,1.87038912,2.263574611],observe:[1.768021218,1.87038912,2.143574611]});
  // Retained CAD contact datums: jaw-pad midpoint, 18 mm vial body,
  // magazine tip top and bottom. Tool commands use the original TCP.
  const contacts={jawCenter:[2.293789679,2.013410973,2.143125395],tcp:[2.291,2.018,2.154],jawHalfGap:.011063,bottleRadius:.009,bottleGripHeight:.006,tipLength:.058415771,tipTop:1.923404932};
  const jawOffset=sub(contacts.jawCenter,contacts.tcp);
  const bottleFromTCP=p=>sub(add(p,jawOffset),[0,contacts.bottleGripHeight,0]);
  const bottleTCP=p=>sub(add(p,[0,contacts.bottleGripHeight,0]),jawOffset);
  const spinSeatAngle=Math.atan2(.018869,.999822);
  const phases={prepare:'试剂取放与开盖',aspirate:'装针与定量取液',return:'试剂加盖归库',load:'基片上样',coat:'滴液旋涂',discard:'废针回收',store:'成膜基片转存',observe:'光谱观测',finish:'归位与留存'};
  // Inspection is a source-shell classification, not a change to CAD geometry.
  // Keep the pipetting head casing, worktop and waste collection assembly.
  // Hide only the capper rail cover. The unit beside the spinner retains its
  // housing, lid and fasteners in both views.
  const inspection={
    sourceHash,
    hiddenRanges:[[0,306],[307,425],[1569,1574]],
    hiddenShells:[854],
    retainedShells:[84,85,86,87,1026,1036,1447,1801,1802,...range(1805,1818),1932,1997]
  };
  function inspectionShells(meta){
    if(meta.source_sha256!==sourceHash)throw Error('外壳分类与源模型不匹配');
    const retained=new Set(inspection.retainedShells),hidden=new Set(inspection.hiddenShells);
    return meta.parts.filter(p=>{const id=Number(p.name.slice(-4));return !retained.has(id)&&(hidden.has(id)||inspection.hiddenRanges.some(([a,b])=>id>=a&&id<=b));}).map(p=>p.name);
  }
  function mapping(meta){
    if(meta.source_sha256!==sourceHash)throw Error('机构映射与源模型不匹配');
    const known=new Map(meta.parts.map(p=>[Number(p.name.slice(-4)),p])),specs=[],used=new Set();
    function group(id,ids,pivot,extra={}){ids=ids.filter(n=>known.has(n));for(const n of ids){if(used.has(n)&&!extra.replica)throw Error(`重复分组 ${n}`);if(!extra.replica)used.add(n);}specs.push({id,shells:ids.map(shell),pivot,...extra});}
    group('robotBase',[798],[2.19702122,1.78638912,1.98807461]);group('robotShoulder',[801],[2.26709192,1.86853909,1.99952437]);
    group('robotUpper',[799,800],[2.26709192,1.86853909,1.99952437]);group('robotFore',[802,803,804],[2.30177377,2.15723983,1.78727675]);group('robotWrist1',[805,806],[2.25168177,2.30553750,2.04740207]);group('robotWrist2',[807,808],[2.29302949,2.28921081,2.11371235]);group('robotFlange',[809,810],[2.28779501,2.20964006,2.14567086]);
    group('robotTool',[793,...range(811,845)],P.home);group('robotJawL',[794],P.home);group('robotJawR',[795],P.home);
    group('capSlide',[848,849,867,969],P.cap);group('capJawL',[850,852,1019,1020],P.cap);group('capJawR',[851,853,1021],P.cap);
    group('capSpindle',[863,864,865,866,988,993,996],[2.1235,1.9856,1.6371]);
    group('capHead',[...range(972,1018),...range(1732,1795)].filter(n=>!used.has(n)),[2.1235,2.08,1.6371]);
    group('carriage',[1447,1451,1490,1560,1561,1562,1564,1566,...range(1967,2019)],pipettePivot);
    group('pipette',[1563,1565,...range(1933,1966)],pipettePivot);
    group('pipetteHousing',[1932],pipettePivot);
    // Both source needles are assembly references. Workflow tips come from
    // the magazine and are the only needles attached after pickup; otherwise
    // the permanent source needle overlaps each newly collected tip.
    // Restore both references only in original-assembly inspection.
    group('fixtureNeedle',[1567,1568],pipettePivot);
    group('reagentRack',[507,508,606,607],[2.353493192,1.81738912,2.385688668]);
    group('rotor',[1034,1035,1042],[2.6835,1.8323,1.9181]);
    group('optics',[...range(663,672),678,...range(680,705),790,791,792,...range(1651,1717).filter(n=>{const p=known.get(n);return p&&p.bounds_m[0][1]>1.87;})],[1.768,2.0,2.174]);
    group('glass',[846],[2.293828365,2.0125438085,2.142887636],{level:true});
    group('fixtureRackGlass',[460],P.glassRack);
    group('fixtureCap',[1024],[2.1235,1.9856,1.6371]);group('fixtureGlass',[659],[1.828,1.868,2.204]);
    group('fixtureStockBottle',[608,609],P.rack[0]);
    for(let i=0;i<3;i++){group('bottle'+i,[1022],bottlePivot,{replica:i>0});group('lid'+i,[1023],add(bottlePivot,[0,.0179,0]),{replica:i>0});group('tip'+i,[[1130,1143,1156][i]],P.tips[i]);}
    return specs;
  }
  function build({recipes=1,observe=true}={}){
    recipes=Math.max(1,Math.min(3,Math.round(Number(recipes)||1)));
    let state={robot:P.home,jaw:1,slide:0,clamp:1,capY:0,capAngle:0,pipette:P.pipetteHome,rotor:0,spinOn:false,optics:P.opticsHome,glass:P.glassRack,glassYaw:0,glassOwner:'基片仓',glassClamp:0,film:0,scan:0,stream:0,active:0,rackLocked:false,jawWidth:.018};
    for(let i=0;i<3;i++)Object.assign(state,{['bottle'+i]:P.rack[i],['bottleOwner'+i]:'试剂仓',['lidOwner'+i]:'瓶口',['tip'+i]:P.tips[i],['tipOwner'+i]:'针头仓',['fill'+i]:0});
    const initial=clone(state),segments=[],events=[];let now=0,phase='prepare',order=0;
    // Each property has its own deterministic timeline. Parallel branches may
    // touch different mechanisms, but never command the same property at once.
    const snap=change=>{for(const [key,value] of Object.entries(change))events.push({key,at:now,end:now,value:clone(value),from:clone(state[key]),order:order++});Object.assign(state,clone(change));};
    function step(label,seconds,change={},focus='robot',note=''){
      const from=clone(state);
      for(const [key,value] of Object.entries(change))if(key!=='rotor')events.push({key,at:now,end:now+seconds,value:clone(value),from:clone(state[key]),order:order++});
      Object.assign(state,clone(change));const to=clone(state);
      segments.push({at:now,end:now+seconds,duration:seconds,label,phase:phases[phase],phaseId:phase,focus,note,recipe:state.active+1,from,to});now+=seconds;
    }
    function parallel(...branches){
      const start=now,base=clone(state),savedPhase=phase,ends=[],changes=[],claimed=new Set();
      for(const branch of branches){
        now=start;state=clone(base);phase=savedPhase;const first=events.length;branch();ends.push(now);
        const keys=new Set(events.slice(first).map(e=>e.key));
        for(const key of keys){if(claimed.has(key))throw Error(`并行动作争用 ${key}`);claimed.add(key);}
        changes.push(Object.fromEntries([...keys].map(key=>[key,state[key]])));
      }
      now=Math.max(...ends);state=Object.assign(base,...changes);phase=savedPhase;
    }
    const above=point=>[point[0],Math.min(2.04,point[1]+.10),point[2]],grip=bottleTCP;
    const robot=(label,point,seconds=1.5)=>step(label,seconds,{robot:point});
    function retreat(){robot('垂直抬升避让',above(state.robot),1.2);robot('机械臂返回待机位',P.home,1.7);}
    function carryApproach(point){robot('高位转运',above(point),1.8);robot('下降对位',grip(point),1.2);}
    function pickupBottle(i,source,point){snap({jawWidth:.018});if(source==='试剂仓')step('试剂仓停止振荡并归中',.8,{rackLocked:true},'reagentRack');step('夹爪张开',.5,{jaw:1});carryApproach(point);step('夹爪合拢持瓶',.8,{jaw:0});snap({['bottleOwner'+i]:'机械臂'});if(source==='夹瓶工位')step('交接完成 · 工位夹具松开',.7,{clamp:1},'capSlide');robot('提瓶离开工位',above(point),1.2);}
    function placeBottle(i,destination,point){if(destination==='试剂仓')step('试剂仓停止振荡并归中',.8,{rackLocked:true},'reagentRack');carryApproach(point);if(destination==='夹瓶工位')step('工位两侧夹具夹紧',.8,{clamp:0},'capSlide');snap({['bottle'+i]:point,['bottleOwner'+i]:destination});step('交接完成 · 机械臂松开',.6,{jaw:1});if(destination==='夹瓶工位')robot('机械臂抬升至交接等待位',above(grip(point)),1.2);else retreat();if(state.rackLocked)snap({rackLocked:false});}
    function capCycle(i,closing){step('夹瓶滑台左移至开盖轴下',2,{slide:-.1975},'capSlide');step('旋盖头下降套合瓶盖',1.3,{capY:-.0501},'capHead');if(!closing)snap({['lidOwner'+i]:'旋盖头'});step(closing?'顺向旋紧瓶盖':'反向旋松瓶盖',1.9,{capAngle:state.capAngle+(closing?-1:1)*Math.PI*4},'capHead');if(closing)snap({['lidOwner'+i]:'瓶口'});step(closing?'旋盖头脱离并抬升':'旋盖头持盖抬升',1.2,{capY:0},'capHead');step('夹瓶滑台右移至交接位',2,{slide:0},'capSlide');}
    function pipetteTo(label,point,seconds=1.4){step(label,seconds,{pipette:point},'carriage');}
    function installTip(i){
      phase='aspirate';const tip=P.tips[i],safeY=P.pipetteHome[1];
      pipetteTo('移液头高位移至针头仓',[tip[0],safeY,tip[2]]);pipetteTo('下降压装一次性针头',[tip[0],contacts.tipTop,tip[2]],1.1);snap({['tipOwner'+i]:'移液头'});step('针头装配到位',.6,{},'carriage');pipetteTo('装针后垂直抬升',[tip[0],safeY,tip[2]],1.1);pipetteTo('装针完成 · 返回后侧待机位',P.pipetteHome,1.4);
    }
    function getGlass(source,point){snap({jawWidth:Math.SQRT2*.025});step('夹爪张开',.5,{jaw:1});robot('基片上方定位',above(point));robot('下降夹持基片',point,1.2);step('夹爪夹紧基片边缘',.7,{jaw:0});snap({glassOwner:'机械臂'});if(source==='旋涂位')step('旋涂定位释放',.5,{glassClamp:0},'rotor');robot('提片并抬升避让',above(point),1.2);}
    function putGlass(destination,point){robot('高位转运基片',above(point),1.8);step('基片对齐夹具斜对角',.7,{glassYaw:destination==='旋涂位'?spinSeatAngle:0},destination==='旋涂位'?'rotor':'storage');robot('基片下降定位',point,1.2);if(destination==='旋涂位')step('基片落座并固定',.8,{glassClamp:1},'rotor');if(destination==='转存位')step('基片落入转存位',.7,{},'storage');if(destination==='观测位')step('基片落入观测位',.7,{},'storage');snap({glassOwner:destination,glass:point});step('机械臂释放基片',.5,{jaw:1});retreat();}
    step('工位就绪',1,{},'overview','按用户设备流程编排；行程与关节运动为示意');
    parallel(()=>{phase='load';getGlass('基片仓',P.glassRack);putGlass('旋涂位',P.spin);},()=>installTip(0));
    phase='coat';step('旋涂主轴启动',1.6,{spinOn:true},'rotor');
    for(let i=0;i<recipes;i++){
      snap({active:i});
      const prepareBottle=()=>{phase='prepare';pickupBottle(i,'试剂仓',P.rack[i]);placeBottle(i,'夹瓶工位',P.cap);capCycle(i,false);pickupBottle(i,'夹瓶工位',P.cap);placeBottle(i,'取液支架',P.stand);};
      if(i>0)parallel(prepareBottle,()=>installTip(i));else prepareBottle();
      phase='aspirate';const safeY=P.pipetteHome[1];
      pipetteTo('移液头高位移至试剂瓶',[P.stand[0],safeY,P.stand[2]]);pipetteTo('针头下降进入液面',[P.stand[0],P.stand[1]-.004+contacts.tipLength,P.stand[2]],1.1);step('吸取当前配方试剂',2,{['fill'+i]:1},'carriage','液体显示用于表达吸取状态，不生成实验测量值');pipetteTo('吸液完成 · 先抬升离液',[P.stand[0],safeY,P.stand[2]],1.1);pipetteTo('满液针头退至后侧避让位',P.pipetteHome,1.4);
      const handoffStart=now;let vialClearAt=now;
      parallel(()=>{
        phase='return';pickupBottle(i,'取液支架',P.stand);vialClearAt=now;placeBottle(i,'夹瓶工位',P.cap);capCycle(i,true);pickupBottle(i,'夹瓶工位',P.cap);placeBottle(i,'试剂仓',P.rack[i]);
      },()=>{
        // Give the robot time to lift the vial and leave the shared approach
        // corridor before the carriage crosses it. This is a resource barrier,
        // not a faster playback rate; individual operation durations stay intact.
        step('等待持瓶机械臂退出取液通道',vialClearAt-handoffStart,{},'carriage');
        phase='coat';pipetteTo('满液针头高位移至旋涂中心',[P.spin[0],safeY,P.spin[2]],1.5);pipetteTo('针头下降至滴液高度',[P.spin[0],P.spin[1]+.003+contacts.tipLength,P.spin[2]],1.2);snap({stream:1});step('旋转中定点滴加试剂',2.8,{['fill'+i]:0,film:i+1},'rotor');snap({stream:0});pipetteTo('滴液结束 · 针头垂直抬升',[P.spin[0],safeY,P.spin[2]],1.1);
        phase='discard';pipetteTo('移液头移至锥顶废针桶',[P.bin[0],safeY,P.bin[2]],1.5);pipetteTo('废针与桶口对中',[P.bin[0],2.018,P.bin[2]],1);snap({['tipOwner'+i]:'废针桶',['tip'+i]:[P.bin[0],2.018-contacts.tipLength/2,P.bin[2]]});step('退针 · 废针落入收集桶',.9,{['tip'+i]:[P.bin[0],1.79,P.bin[2]]},'waste');pipetteTo('空移液头抬升',[P.bin[0],safeY,P.bin[2]],.9);pipetteTo('移液头返回预备位',P.pipetteHome,1.4);
      });
    }
    phase='coat';step('完成铺展 · 主轴减速停止',2.4,{rotor:Math.ceil(state.rotor/(Math.PI*2))*Math.PI*2+Math.PI*4,spinOn:false},'rotor');phase='store';getGlass('旋涂位',P.spin);putGlass('转存位',P.store);
    if(observe){phase='observe';getGlass('转存位',P.store);putGlass('观测位',P.observe);step('光谱探头沿轨道移至观测位',2,{optics:P.opticsObserve},'optics');snap({scan:1});step('光谱照射与图像采集示意',3,{},'optics','只展示采集过程，不代表真实光谱或相机图像');snap({scan:0});step('光谱探头退出并归位',2,{optics:P.opticsHome},'optics');phase='finish';getGlass('观测位',P.observe);putGlass('转存位',P.store);}
    phase='finish';step('试剂仓停止振荡并归中',.8,{rackLocked:true},'reagentRack');step('流程完成 · 基片留存',1.5,{},'overview');const duration=now;
    // Derive independent mixing intervals from the interlock timeline. A smooth
    // envelope stops at the datum before any rack approach; scrubbing is pure.
    segments.sort((a,b)=>a.at-b.at);
    const tracks={};for(const event of events)(tracks[event.key]??=[]).push(event);
    for(const track of Object.values(tracks))track.sort((a,b)=>a.at-b.at||a.order-b.order);
    const mixing=[];let mixingStart=0;
    for(const e of tracks.rackLocked||[]){if(e.value){if(mixingStart!==null)mixing.push([mixingStart,e.end]);mixingStart=null;}else mixingStart=e.at;}
    function rackOffset(time){const window=mixing.find(([start,end])=>time>start&&time<end);if(!window)return[0,0,0];const [start,end]=window,ramp=.8;const smooth=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t)));const gain=smooth((time-start)/ramp)*smooth((end-time)/ramp),angle=(time-start)*Math.PI*4;return[Math.sin(angle)*.0012*gain,0,(1-Math.cos(angle))*.0006*gain];}
    function locate(time){let lo=0,hi=segments.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(segments[mid].at<=time)lo=mid;else hi=mid-1;}return segments[lo];}
    function at(time){
      const t=Math.max(0,Math.min(duration,time)),segment=locate(t),progress=Math.min(1,(t-segment.at)/segment.duration),s=clone(initial);
      for(const [key,track] of Object.entries(tracks)){
        let lo=0,hi=track.length-1;if(track[0].at>t)continue;
        while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(track[mid].at<=t)lo=mid;else hi=mid-1;}
        const e=track[lo],p=e.end===e.at?1:Math.min(1,(t-e.at)/(e.end-e.at)),u=(1-Math.cos(Math.PI*p))/2,a=e.from,b=e.value;
        s[key]=key==='robot'?robotTravel(a,b,u):Array.isArray(a)?lerp(a,b,u):typeof a==='number'?a+(b-a)*u:p>=1?b:a;
      }
      // Integrate the spindle independently of which arm/head action is active.
      // Acceleration/deceleration use a cosine speed ramp and never reset angle.
      let cursor=0,speed=0,angle=0;
      for(const e of tracks.spinOn||[]){
        if(t<=e.at){angle+=(t-cursor)*speed;cursor=t;break;}
        angle+=(e.at-cursor)*speed;const dt=e.end-e.at,x=Math.min(t-e.at,dt),target=e.value?6:0;
        if(e.value)angle+=speed*x+(target-speed)*(x/2-dt*Math.sin(Math.PI*x/dt)/(2*Math.PI));
        else{
          // Brake onto the original fixture yaw so taking the glass off the
          // spindle cannot teleport its orientation at the ownership handoff.
          const end=Math.ceil((angle+speed*dt/2)/(Math.PI*2))*Math.PI*2,u=x/dt;
          angle+=(end-angle)*(3*u*u-2*u*u*u)+speed*dt*(u*u*u-2*u*u+u);
        }
        cursor=e.at+x;
        if(t<e.end)break;speed=target;
      }
      if(cursor<t)angle+=(t-cursor)*speed;s.rotor=angle;
      return{state:s,segment,segments:segments.filter(seg=>seg.at<=t&&seg.end>t),time:t,progress};
    }
    function pose(time){
      const v=at(time),s=v.state,rack=rackOffset(v.time),out={robotTarget:s.robot,robotTime:v.time,jaw:s.jaw,jawWidth:s.jawWidth,fixtureCap:{visible:false},fixtureGlass:{visible:false},fixtureRackGlass:{visible:false},fixtureNeedle:{visible:false},fixtureStockBottle:{visible:false},reagentRack:{offset:rack}};
      out.capSlide={offset:[s.slide,0,0]};out.capJawL={offset:[s.slide+s.clamp*.009,0,0]};out.capJawR={offset:[s.slide-s.clamp*.009,0,0]};out.capHead={offset:[0,s.capY,0]};out.capSpindle={offset:[0,s.capY,0],rotation:[0,s.capAngle,0]};out.carriage={offset:[s.pipette[0]-pipettePivot[0],0,s.pipette[2]-pipettePivot[2]]};out.pipette={position:s.pipette};out.pipetteHousing={position:s.pipette};out.rotor={rotation:[0,s.rotor,0]};out.optics={offset:[0,0,s.optics]};
      for(let i=0;i<3;i++){const owner=s['bottleOwner'+i];let point=s['bottle'+i];if(owner==='机械臂')point=bottleFromTCP(s.robot);else if(owner==='夹瓶工位')point=add(P.cap,[s.slide,0,0]);else if(owner==='试剂仓')point=add(P.rack[i],rack);out['bottle'+i]={position:point,visible:i<recipes};const lid=s['lidOwner'+i];out['lid'+i]={position:lid==='旋盖头'?[P.capLeft[0],1.9856+s.capY,P.capLeft[2]]:add(point,[0,.0179,0]),rotation:[0,lid==='旋盖头'?s.capAngle:0,0],visible:i<recipes};const tip=s['tipOwner'+i];out['tip'+i]={position:tip==='移液头'?add(s.pipette,[0,-contacts.tipLength/2,0]):s['tip'+i],visible:tip!=='废针桶'||s['tip'+i][1]>1.8};}
      const glass=s.glassOwner==='机械臂'?s.robot:s.glass,glassAngle=s.glassOwner==='旋涂位'?s.rotor+spinSeatAngle:s.glassYaw;out.glass={position:glass,level:true,rotation:[0,glassAngle,0]};out.visual={glass,glassAngle,film:s.film,glassClamp:s.glassClamp,scan:s.scan,observe:P.observe,pipette:s.pipette,tipLength:contacts.tipLength,stream:s.stream,fill:s['fill'+s.active],tipAttached:s['tipOwner'+s.active]==='移液头'};return out;
    }
    return{recipes,observe,segments,duration,at,pose};
  }
  const api={sourceHash,mapping,build,points:P,contacts,phases,inspection,inspectionShells};if(typeof module==='object'&&module.exports)module.exports=api;else root.PVKLabMechanisms=api;
})(typeof window==='undefined'?globalThis:window);
