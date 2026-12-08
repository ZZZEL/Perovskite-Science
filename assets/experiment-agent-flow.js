(function () {
  'use strict';
  const C = window.PVKExperimentCore;
  const number = '[-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[-+]?\\d+)?';
  const titles = {generate:'生成工艺',adjust:'调整工艺',launch:'发起实验',analyze:'分析结果',inspect:'查看工艺'};
  const origin = s => ({'preview-device':'设备演示数据','demo-calculation':'模拟计算数据','demo-fixture':'历史演示数据','manual-record':'历史人工记录'})[s] || s || '来源未确认';
  const cancelsLaunch=text=>/(?:取消|暂不|先不|不要|不再|不)(?:再|要)?(?:发起|启动|开始|提交|执行|运行)(?:.*(?:实验|模拟|仿真|湿))?/.test(text);
  function classify(text) {
    if(cancelsLaunch(text))return 'launch';
    if (/取消对比|不对比|(?:换成|换为|切换到|改看|改为|加上|加入|增加).*样品|^\s*(?:样品\s*[一二三四五六七八九十\d]+|第\s*[一二三四五六七八九十\d]+\s*(?:个|号)?样品)[。！!\s]*$/.test(text)&&!/转速|时长|用量|rpm|μL|uL|参数/.test(text)) return 'analyze';
    if (/^(?:请)?(?:发起|开始|运行)?(?:模拟实验|模拟|仿真|湿试验|湿实验)[。！!\s]*$/.test(text.trim())) return 'launch';
    if (/(发起|启动|开始|提交|执行|运行).*(实验(?!参数|结果|记录|任务|工艺)|模拟|仿真|湿|当前|这套)|(?:做|跑)(?:个|一次|一组)?(?:湿试验|模拟|仿真|实验(?!参数|结果|记录|任务|工艺))|用.*(跑一次|做一次)/.test(text)||/^(?:那就|好的[，,]?|请)?(?:开始|执行|运行|提交|发起)(?:吧|一次)?[。！!\s]*$/.test(text.trim())) return 'launch';
    if (/修改|调整|改为|改成|改到|重新生成|优化.*(?:参数|工艺)|改进.*工艺|重新推荐.*参数|更(?:适合|适配).*参数/.test(text)) return 'adjust';
    if (accepts(text)) return /模拟|仿真|湿试验|湿实验/.test(text)?'launch':'inspect';
    if (/生成.*工艺|新建.*工艺|设计|准备.*配方|配方[\s\S]*(?:推荐|配套)|推荐[\s\S]*(?:制备|工艺).*参数/.test(text)) return 'generate';
    if (/分析|解读|对比|比较|结果|原因|为什么|复核|光谱|建议|概览|峰位|强度|完成|状态|进度|哪.*更好/.test(text)) return 'analyze';
    if (/查看|配置|条件|工艺|进度|状态/.test(text)) return 'inspect';
    if (/μL|uL|微升|reagent[A-C]_volume/.test(text)) return 'generate';
    return null;
  }
  function accepts(text) {
    return !/不(?:要)?(?:采纳|采用|使用)|暂不|先不|是否|能否|不要发起|不发起|吗|[?？]/.test(text)&&/^(?:好的?[，,\s]*)?(?:请)?(?:采纳|采用|使用)(?:(?:这|此|当前|最新|上面|上述|该)|[。！!\s]*$)/.test(text.trim());
  }
  function capture(targets = []) {
    return targets.flatMap(ref => {
      const r = C.run(ref.runId), s = r?.samples.find(x => x.id === ref.sampleId);
      if (!r || !s) return [];
      return [{taskId:r.planId,runId:r.id,sampleId:s.id,taskTitle:r.snapshot.title,sampleName:s.label,
        parameters:C.clone(s.parameters),source:r.source,resultType:C.resultType(r),status:C.sampleState(r,s).status,
        resultReady:C.hasSampleResult(r,s),measurement:C.clone(C.result(r,s)),
        spectrum:C.hasSampleResult(r,s)?C.clone(C.spectrum(r,s)):[]}];
    });
  }
  // Resolve chat references to stable run/sample IDs before sending analysis context.
  function selectAnalysisTargets(text, targets = [], runId) {
    if(classify(text)!=='analyze')return {targets};
    text=text.replace(/(样品\s*[一二三四五六七八九十\d]+)((?:\s*[、和与及,，]\s*[一二三四五六七八九十\d]+)+)/g,(_,first,rest)=>first+rest.replace(/([、和与及,，])\s*([一二三四五六七八九十\d]+)/g,'$1样品$2'));
    const linked=[...new Set((targets.length?targets.map(t=>t.runId):[runId]).filter(Boolean))].map(id=>C.run(id)).filter(Boolean);
    const named=C.state.runs.filter(r=>r.snapshot.title&&text.includes(r.snapshot.title));
    const runs=[...new Map([...linked,...named].map(r=>[r.id,r])).values()];
    const error=message=>({targets,error:message});
    const cancel=/取消对比|不对比/.test(text);
    const toNumber=value=>/^\d+$/.test(value)?Number(value):value==='十'?10:value.includes('十')?(value.split('十')[0]?'一二三四五六七八九'.indexOf(value.split('十')[0])+1:1)*10+(value.split('十')[1]?'一二三四五六七八九'.indexOf(value.split('十')[1])+1:0):'一二三四五六七八九'.indexOf(value)+1;
    const mentions=[];
    for(const r of runs)for(const s of r.samples){
      let start=0,index;
      while(s.label&&(index=text.indexOf(s.label,start))!==-1){
        start=index+s.label.length;
        if(/\d$/.test(s.label)&&/\d/.test(text[start]||''))continue;
        mentions.push({index,end:start,candidates:[{runId:r.id,sampleId:s.id}]});
      }
    }
    const pattern=/(?:第\s*([一二三四五六七八九十\d]+)\s*(?:个|号)?\s*样品|样品\s*([一二三四五六七八九十\d]+))/g;
    for(const m of text.matchAll(pattern)){
      if(mentions.some(x=>x.index<=m.index&&x.end>=m.index+m[0].length))continue;
      const n=toNumber(m[1]||m[2]);
      mentions.push({index:m.index,end:m.index+m[0].length,candidates:runs.flatMap(r=>r.samples[n-1]?[{runId:r.id,sampleId:r.samples[n-1].id}]:[])});
    }
    const groups=[];
    for(const mention of mentions.sort((a,b)=>a.index-b.index||b.end-a.end)){
      const previous=groups.at(-1);
      if(previous&&previous.index===mention.index&&previous.end===mention.end)previous.candidates.push(...mention.candidates);
      else if(!previous||mention.index>=previous.end)groups.push(mention);
    }
    const resolved=[];
    for(const group of groups){
      const preceding=text.slice(0,group.index);
      const qualified=runs.map(r=>({r,index:preceding.lastIndexOf(r.snapshot.title)})).filter(x=>x.index>=0).sort((a,b)=>b.index-a.index);
      const candidates=qualified.length?group.candidates.filter(x=>qualified.some(q=>q.index===qualified[0].index&&q.r.id===x.runId)):group.candidates;
      if(candidates.length!==1)return error(candidates.length?'这些实验中有同名样品，请同时说明实验名称和完整样品名称。':'没有找到指定样品，请核对当前实验中的样品名称或编号。');
      if(!resolved.some(x=>x.runId===candidates[0].runId&&x.sampleId===candidates[0].sampleId))resolved.push(candidates[0]);
    }
    if(resolved.length){
      const add=/加上|加入|增加|再和|再与/.test(text),replaceCompare=/对比样品.*(?:换成|换为|改为)/.test(text);
      const base=(add?targets:replaceCompare?targets.slice(0,1):[]);
      return {targets:[...new Map([...base,...resolved].map(x=>[x.runId+'/'+x.sampleId,x])).values()]};
    }
    if(cancel)return targets.length?{targets:targets.slice(0,1)}:error('请先指定要解读的实验和样品。');
    if(/换成|换为|切换到|改看|对比样品/.test(text))return error('请说明完整样品名称或编号，例如“分析第 3 个样品”。');
    if(/概览|全部样品|所有样品|整[个项]任务|整体/.test(text)&&linked.length===1)return {targets:linked[0].samples.map(s=>({runId:linked[0].id,sampleId:s.id}))};
    return {targets};
  }
  function parse(text) {
    const values = {}, match = pattern => text.match(new RegExp(pattern,'i'));
    for (const [key] of C.deviceFields) {
      const m = match('(?:^|[\\s,，;；])'+key+'\\s*[:=：]\\s*([^\\s,，;；]+)');
      if (m) values[key] = new RegExp('^'+number+'$','i').test(m[1])?Number(m[1]):NaN;
    }
    for (const k of ['A','B','C']) {
      const m = match(k+'\\s*(?:试剂(?:用量)?|液)?\\s*(?:[:=：]|为|是|改为|改成)?\\s*('+number+')\\s*(?:μL|uL|微升)');
      if (m) values['reagent'+k+'_volume'] = Number(m[1]);
      const both = match('旋涂\\s*'+k+'(?:程序)?\\s*('+number+')\\s*rpm\\s*(?:[×x*/，,]|持续)?\\s*('+number+')\\s*s');
      if (both) {values['spin_speed_'+k]=Number(both[1]);values['spin_duration_'+k]=Number(both[2]);}
      for (const [part,word,unit] of [['speed','转速','rpm'],['duration','时长','(?:s|秒)']]) {
        const m = match('旋涂\\s*'+k+'\\s*'+word+'\\s*(?:改为|改成|为|[:=：])?\\s*('+number+')\\s*'+unit);
        if(m) values['spin_'+part+'_'+k]=Number(m[1]);
      }
    }
    for (const [key,pattern] of [
      ['shake_temperature','振荡(?:温度)?'],['shake_speed','振荡(?:转速)?'],
      ['int_ms','积分(?:时间)?'],['avg_cnt','平均(?:次数)?'],['capture_times','采集(?:次数)?'],['interval_sec','采集间隔']
    ]) {
      const unit = {shake_temperature:'(?:°\\s*C|℃|摄氏度)',shake_speed:'rpm',int_ms:'(?:ms|毫秒)',avg_cnt:'次',capture_times:'次',interval_sec:'(?:s|秒)'}[key];
      const m=match(pattern+'\\s*(?:改为|改成|为|[:=：])?\\s*('+number+')\\s*'+unit);
      if(m) values[key]=Number(m[1]);
    }
    return values;
  }
  function draftFrom(base, threadId) {
    const d = base?.parameterSchema ? C.clone(base) : C.prepareDraft({label:'实验 Agent'},base);
    if (base?.id) d.parentId=base.id;
    for(const key of ['id','version','createdAt','selectedRun','configurationLocked','deletedAt']) delete d[key];
    d.source={...d.source,label:'实验 Agent',agentThreadId:threadId,provider:'preview-agent'};
    d.samples=d.samples.map(s=>({...s,parameters:C.clone(s.parameters)}));
    return d;
  }
  function changed(before, after) {
    return after.samples.flatMap((s,i)=>C.deviceFields.flatMap(([key,label,unit])=>{
      const old=before?.samples?.[i]?.parameters?.[key];
      return old!==undefined && old!==s.parameters[key]?[{sample:s.label,key,label,unit,before:old,after:s.parameters[key]}]:[];
    }));
  }
  function analysis(request) {
    const rows=request.records||[],ready=rows.filter(x=>x.resultReady);
    if(!rows.length)return {intent:'analyze',text:request.plan?'“'+request.plan.title+'”还没有可读取的执行记录。完成实验后可以继续分析；当前可先查看工艺配置。':'请先在输入框中关联一个实验任务，我会读取它的工艺、样品与结果，再回答你的问题。'};
    const nextRound=/下一轮|控制变量|后续.*建议/.test(request.text||'');
    const changedFields=rows.length>1?C.deviceFields.filter(([key])=>rows.slice(1).some(x=>x.parameters[key]!==rows[0].parameters[key])):[];
    const acquisition=changedFields.filter(([key])=>['int_ms','avg_cnt','capture_times','interval_sec'].includes(key));
    const factors=[...new Set(changedFields.map(([key,label])=>key.startsWith('reagent')?'试剂配比':label))];
    const source=rows.some(x=>x.source==='preview-device')?'这份湿试验记录使用设备演示数据，并非仪器实测。':rows.some(x=>['demo-calculation','demo-fixture'].includes(x.source))?'这些结果来自模拟计算或历史演示数据，不能替代实测验证。':'这些是当前批次的观察结果，仍需独立重复验证。';
    const interpretation=rows.length===1?'峰位反映主要发光峰的位置，PL 强度反映当前采集条件下的发光信号。仅凭一个样品，还不能判断该工艺优于其他条件，也不能把 PL 强度直接换算为器件效率。':
      factors.length>1?'两组样品同时改变了'+factors.join('、')+'，存在多个变化因素，无法从这次对比中分离各自的贡献。':
      changedFields.length>1?'差异集中在 A/B/C 试剂用量，应把配比作为一个整体变量。即使光谱随配比变化，也不能单独认定某一种试剂造成了变化。':
      changedFields.length===1?'已记录的条件中只有'+changedFields[0][1]+'不同，可以把它作为待验证因素；单次对比仍不足以确认因果。':'两组样品的已记录参数相同。应先检查重复性、批次差异和未记录条件，当前不能归因于工艺参数。';
    const baseline=rows[0],sections=[];
    const overview=/概览|完成|状态|进度/.test(request.text||'');
    if(overview)sections.push({title:'任务记录',text:'已读取“'+baseline.taskTitle+'”的 '+rows.length+' 个样品，其中 '+ready.length+' 个已有完整表征结果。'+(ready.length<rows.length?'其余样品尚无完整结果，不参与结果判断。':'')});
    if(overview&&!/光谱|解读|参数|原因|比较|对比/.test(request.text||''))return {intent:'analyze',text:'以下状态来自当前关联任务。',sections,analysisContext:C.clone(rows),taskId:baseline.taskId};
    if(overview&&!nextRound){
      const groups=new Map();
      rows.forEach(row=>{const key=JSON.stringify(row.parameters);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);});
      const range=(items,key,unit)=>{const values=items.map(x=>x.measurement[key]).filter(Number.isFinite);if(!values.length)return '未返回';const min=Math.min(...values),max=Math.max(...values);return (min===max?min:min+'–'+max)+' '+unit;};
      sections.push({title:'结果概览',text:[...groups.values()].map(items=>{
        const row=items[0],complete=items.filter(x=>x.resultReady),q=row.parameters;
        const config=C.isDevicePlan({parameters:q})?'A / B / C = '+C.solutionRatio(q)+' μL，旋涂 B 为 '+q.spin_speed_B+' rpm / '+q.spin_duration_B+' s':'按原记录中的工艺';
        return (items.length===1?row.sampleName:items.length+' 个同条件样品（'+row.sampleName+'等）')+'：'+config+'；'+(complete.length?'峰位 '+range(complete,'peak_nm','nm')+'，PL 强度 '+range(complete,'pl_au','a.u.')+'。':'尚无完整结果。');
      }).join('\n')});
      sections.push({title:'解读',text:interpretation+(acquisition.length?' 各组采集条件不同，PL 强度不能直接比较。':'')+' '+source});
      sections.push({title:'后续建议',text:ready.length<rows.length?'先等待表征完成，再比较各组。':'先指定关注的两组样品比较工艺差异，再用独立重复检验结果；不能仅凭 PL 强度判断器件性能。'});
      return {intent:'analyze',text:'已读取当前关联任务，先按相同工艺归纳结果。',sections,analysisContext:C.clone(rows),taskId:baseline.taskId};
    }
    if(!nextRound){
      sections.push({title:rows.length>1?'样品结果':'光谱结果',text:rows.map(x=>x.sampleName+'：'+(x.resultReady?'峰位 '+(x.measurement.peak_nm??'未返回')+' nm，PL 强度 '+(x.measurement.pl_au??'未返回')+' a.u.。':'表征尚未完成。')).join('\n')});
      if(rows.length===1)sections.push({title:'对应工艺',text:C.isDevicePlan({parameters:baseline.parameters})?C.deviceConditions(baseline.parameters).map(([label,value])=>label+'：'+value).join('\n'):'该样品采用历史工艺，以原实验记录为准。'});
      for(const other of rows.slice(1)){
        const fields=C.deviceFields.filter(([key])=>baseline.parameters[key]!==other.parameters[key]);
        sections.push({title:'参数对比：'+baseline.sampleName+' → '+other.sampleName,text:fields.length?fields.map(([key,label,unit])=>label+'：'+(baseline.parameters[key]??'未记录')+' → '+(other.parameters[key]??'未记录')+' '+unit).join('\n'):'已记录的工艺参数相同。'});
        if(baseline.resultReady&&other.resultReady){
          const changes=[['peak_nm','峰位',1,'nm'],['pl_au','PL 强度',3,'a.u.']].map(([key,label,digits,unit])=>{
            const a=baseline.measurement[key],b=other.measurement[key];
            if(!Number.isFinite(a)||!Number.isFinite(b))return label+'数据不足，暂不能比较。';
            const delta=b-a,verb=key==='peak_nm'?(delta>0?'向长波移动':'向短波移动'):(delta>0?'增加':'降低');
            return delta===0?label+'相同。':label+verb+' '+Math.abs(delta).toFixed(digits)+' '+unit+(key==='pl_au'&&a>0?'（约 '+(Math.abs(delta)/a*100).toFixed(1)+'%）':'')+'。';
          });
          sections.push({title:rows.length>2?'结果差异：'+other.sampleName:'结果差异',text:'相对'+baseline.sampleName+'，'+changes.join('')});
        }
      }
      sections.push({title:'原因解读',text:interpretation+(acquisition.length?' 两组采集设置也不一致，PL 强度需要在相同积分时间和平均次数下重新比较。':'')+' '+source});
    }
    if(ready.length!==rows.length)sections.push({title:'后续建议',text:'先等待所选样品的表征完成，再比较峰位与 PL 强度。'});
    else if(nextRound){
      const materialFields=changedFields.filter(([key])=>!['int_ms','avg_cnt','capture_times','interval_sec'].includes(key));
      const factor=materialFields[0],mixture=factor?.[0].startsWith('reagent');
      const levels=[...new Set(rows.map(x=>mixture?['A','B','C'].map(k=>x.parameters['reagent'+k+'_volume']).join(' / '):factor?x.parameters[factor[0]]:null))];
      const arrangement=!factor?'沿用“'+baseline.sampleName+'”的工艺，先做 3 个独立样品，检查同一条件下的重复性。':mixture?
        '先验证试剂配比。保留 A / B / C 用量为 '+levels.join(' 和 ')+' μL 的 '+levels.length+' 组条件，每组做 3 个独立样品，共 '+levels.length*3+' 个样品。':
        '先验证'+factor[1]+'。保留 '+levels.join(' 和 ')+' '+factor[2]+' 的 '+levels.length+' 个水平，每个水平做 3 个独立样品，共 '+levels.length*3+' 个样品。';
      sections.push({title:'下一轮对照建议',text:arrangement});
      sections.push({title:'保持一致',text:'其余制备参数以“'+baseline.sampleName+'”为基线，采集设置统一为积分 '+baseline.parameters.int_ms+' ms、平均 '+baseline.parameters.avg_cnt+' 次。使用一致的基底、试剂批次及测量条件；若还要考察其他因素，另设一轮对照。'});
      sections.push({title:'判断依据',text:'比较各组峰位与 PL 强度的组内波动和组间差异，同时查看完整光谱。只有差异在独立重复中持续出现，才支持进一步验证这个因素。'+source});
    } else sections.push({title:'后续建议',text:rows.length===1?'与同批次、相同采集条件的另一组样品对照，再检查独立重复是否一致。':'下一轮固定其他条件，只验证一个因素，并为每组增加独立重复。'});
    return {intent:'analyze',text:nextRound?'建议先做一轮小规模对照，再决定是否扩大参数范围。':rows.length>1?'先把参数变化和光谱变化分开看。以下比较以“'+baseline.taskTitle+'”的原始记录为准。':'在“'+baseline.taskTitle+'”中，“'+baseline.sampleName+'”的结果如下。',sections,analysisContext:C.clone(rows),taskId:baseline.taskId};
  }
  function recommendAdjustment(base,request){
    const text=request.text||'';
    if(!/膜面不均|成膜不均|不均匀|膜厚不均|边缘堆积/.test(text)||!/调整|优化|推荐|建议/.test(text))return null;
    if(!C.isDevicePlan(base))return {intent:'adjust',text:'请先提供当前完整工艺，或关联使用这套工艺的实验任务。'};
    const d=draftFrom(base,request.threadId),before=C.clone(d);
    const target=text.match(/(?:仅|只)(?:修改|调整)?\s*(?:第\s*)?(\d+)\s*(?:号|个)?样品/);
    if(target&&(!d.samples[Number(target[1])-1]))return {intent:'adjust',text:'指定的样品不在当前工艺中，请核对样品编号。'};
    d.samples.forEach((s,i)=>{
      if(target&&i!==Number(target[1])-1)return;
      const q=s.parameters;
      // A conservative starting trial, not an optimum inferred from PL intensity.
      q.spin_speed_B=q.spin_speed_B>3000?3000:q.spin_speed_B>1500?Math.round(q.spin_speed_B*.85/100)*100:q.spin_speed_B+200;
      q.spin_duration_B=q.spin_duration_B<40?40:q.spin_duration_B+10;
    });
    const issues=C.validateDevice(d);if(issues.length)return {intent:'adjust',text:issues.join('；')};
    const ready=(request.records||[]).filter(r=>r.resultReady),old=before.samples[0].parameters,next=d.samples[0].parameters;
    return {intent:'adjust',proposal:d,changes:changed(before,d),text:'你反馈上一轮膜面不均匀。铺展、挥发、基底润湿和试剂状态都可能影响均匀性，现有信息不足以确定原因。'+(ready.length?'已读取关联记录中的 '+ready.length+' 份样品结果；PL 数据本身不能证明膜厚或润湿是否均匀。':'目前没有可核对的表征记录，下面以你描述的现象和现有工艺作为调整依据。'),sections:[
      {title:'下一轮工艺建议',text:'保留原配方，先将旋涂 B 从 '+old.spin_speed_B+' rpm / '+old.spin_duration_B+' s 调整为 '+next.spin_speed_B+' rpm / '+next.spin_duration_B+' s，作为改善铺展的起始尝试。其他旋涂阶段、振荡和采集条件沿用原工艺，完整参数列在下方。'},
      {title:'验证重点',text:'这套参数尚未验证。与上一轮比较膜面覆盖和均匀性，并保持基底处理、试剂批次与采集条件一致；这次同时调整转速和时长，若改善，再拆分变量确认各自影响。'}
    ]};
  }
  async function respond(request) {
    let text=request.text||'', intent=request.intent||classify(text), base=request.draft||request.proposal||request.plan;
    const records=[...new Map((request.records||[]).map(r=>[r.runId,r])).values()];
    const ordinal=text.match(/第\s*([一二三四五六七八九十\d]+)\s*(?:个|次)?实验/);
    const position=ordinal?(Number(ordinal[1])||'一二三四五六七八九十'.indexOf(ordinal[1])+1)-1:-1;
    const named=records.filter(r=>r.taskTitle&&text.includes(r.taskTitle));
    const selecting=!!ordinal||named.length>0;
    if(request.pendingAdjustment&&selecting){text=request.pendingAdjustment+'\n'+text;intent='adjust';}
    if(intent==='adjust'&&records.length&&(!request.proposal&&!request.draft||selecting)){
      const selected=ordinal?records[position]:named.length===1?named[0]:records.length===1?records[0]:null;
      const run=selected&&C.run(selected.runId);
      if(!run)return {intent,pendingAdjustment:text,text:'请在聊天中指定基准实验，例如“第 1 个实验”或实验名称；我会保留刚才的修改要求。\n'+records.map((r,i)=>`${i+1}. ${r.taskTitle}`).join('\n')};
      base={...C.clone(run.snapshot),id:run.planId};
    }
    if(intent==='analyze') return analysis(request);
    if(intent==='inspect'&&accepts(text))return base?{intent,accepted:true,text:'已采纳，保留这版工艺和全部样品参数。'}:{intent,text:'还没有可采纳的工艺，请先提供配方生成工艺，或关联已有实验。'};
    if(intent==='inspect') return {intent,text:base?'当前工艺如下。':'请先生成工艺或关联一个实验任务。',configuration:base?C.clone(base):undefined,taskId:request.plan?.id};
    if(!intent) return {text:'可以给配方生成工艺、调整已有工艺、发起模拟或湿试验，也可以关联记录解读或对比结果。请说明你要进行哪一步。'};
    if(intent==='launch') {
      if(cancelsLaunch(text))return {intent,launchCancelled:true,text:'已取消发起实验，当前工艺保留。'};
      if(!base) return {intent,text:'还没有可发起实验的工艺。请先提供配方生成工艺，或关联已有任务复用配置。'};
      if(base.legacyReuse||!C.isDevicePlan(base))return {intent,text:'这份工艺使用旧版参数，请先通过“复用配置”核对工艺，再发起实验。'};
      const modeText=text.replaceAll('“'+base.title+'”','').replaceAll('\"'+base.title+'\"','').replace(/(?:不要|不是|不做|不跑|取消|暂不)\s*(?:模拟实验|模拟|仿真|湿试验|湿实验)/g,'');
      const wet=/湿试验|湿实验|真实/.test(modeText),simulated=/模拟|仿真/.test(modeText);
      const d=draftFrom(base,request.threadId),mode=wet===simulated?null:wet?'real':'simulation';
      delete d.mode;delete d.executionIntent;
      const issues=C.validateDevice(d);if(issues.length)return {intent,text:'暂不能发起实验：'+issues.join('；')};
      return {intent,text:'已准备好当前工艺的 '+d.samples.length+' 个样品参数，'+(mode?'请核对后发起实验。':'请在基本信息中选择实验方法，再核对并发起。'),launchDraft:d,launchMode:mode};
    }
    if(intent==='adjust'&&!base)return {intent,text:'请先关联已有工艺，或生成一版工艺，再说明需要调整的参数。'};
    if(/Cs\s*\d|Cs.*[%％]|退火|浓度|激发波长/.test(text))return {intent,text:'当前工艺暂不支持设置 Cs 摩尔比例、退火、浓度或激发波长。请提供 A/B/C 试剂用量，或调整页面中列出的旋涂、振荡与光谱采集参数。'};
    if(/第?[一二三123]段/.test(text))return {intent,text:'请按页面名称指定“旋涂 A、B 或 C”的转速和时长，避免选错参数。'};
    if(intent==='adjust'){const recommendation=recommendAdjustment(base,{...request,text});if(recommendation)return recommendation;}
    const values=parse(text),incoming=intent==='adjust'?base:request.draft;
    if(intent==='generate'&&!incoming&&!Object.keys(values).some(k=>k.startsWith('reagent')))return {intent,text:'请先提供配方中的 A/B/C 试剂用量（μL）。其余条件可先提供一版起始建议。'};
    if(intent==='adjust'&&!Object.keys(values).length)return {intent,text:'已有这套工艺。请说明本轮想改善的具体问题，例如膜面不均匀，或关联上一轮任务并指出不理想的结果，我会据此分析并提出完整的下一轮参数。'};
    const d=draftFrom(incoming,request.threadId),before=C.clone(d);
    d.objective=incoming?.objective||text.slice(0,300);
    if(/湿试验|湿实验|真实/.test(text))d.executionIntent=d.mode='real';else if(/模拟|仿真/.test(text))d.executionIntent=d.mode='simulation';
    const count=text.match(/(\d+)\s*(?:个)?样品/),repeat=text.match(/每(?:种|组)(?:配比)?(?:做)?\s*(\d+)\s*(?:个)?样品/);
    const gradient=text.match(/A\s*(?:试剂)?\s*(?:用量)?\s*分别为\s*([\d.、，,\s]+)\s*(?:μL|uL|微升)/i),total=text.match(new RegExp('(?:试剂)?总量\\s*('+number+')\\s*(?:μL|uL|微升)','i'));
    let amounts=gradient?gradient[1].split(/[、，,\s]+/).filter(Boolean).map(Number):null;
    const n=amounts?amounts.length*Number(repeat?.[1]||1):count&&intent==='generate'?Number(count[1]):d.samples.length;
    if(!Number.isSafeInteger(n)||n<1||n>96)return {intent,text:'请指定 1–96 个样品；单次湿试验最多 16 个样品。'};
    if(n!==d.samples.length||amounts)d.samples=Array.from({length:n},(_,i)=>({...C.newSample(d.samples[Math.min(i,d.samples.length-1)]),label:amounts?`配比 ${Math.floor(i/Number(repeat?.[1]||1))+1} · 样品 ${i%Number(repeat?.[1]||1)+1}`:`样品 ${i+1}`}));
    const target=text.match(/(?:仅|只)(?:修改|调整)?\s*(?:第\s*)?(\d+)\s*(?:号|个)?样品/);
    if(target&&Number(target[1])>d.samples.length)return {intent,text:'指定的样品不在当前工艺中，请核对样品编号。'};
    d.samples.forEach((s,i)=>{
      if(target&&i!==Number(target[1])-1)return;
      Object.assign(s.parameters,values);
      if(amounts)s.parameters.reagentA_volume=amounts[Math.floor(i/Number(repeat?.[1]||1))];
      if(total&&/B\s*(?:试剂)?\s*补足/.test(text))s.parameters.reagentB_volume=Number(total[1])-s.parameters.reagentA_volume-s.parameters.reagentC_volume;
    });
    const issues=C.validateDevice(d);if(issues.length)return {intent,text:'这些条件尚不能提交：'+issues.join('；')+'。请调整后继续。'};
    const changes=intent==='adjust'?changed(before,d):[];
    if(intent==='generate'&&!incoming)d.title=amounts?'A/B 试剂用量对照':'薄膜制备工艺';
    const explicit=new Set(Object.keys(values));
    const startingConditions=C.deviceFields.some(([key])=>!explicit.has(key)&&!['capture_times','interval_sec'].includes(key)&&!(amounts&&key==='reagentA_volume')&&!(total&&key==='reagentB_volume'));
    const generation=amounts?'已整理为 '+amounts.length+' 种配比，每种 '+Number(repeat?.[1]||1)+' 个样品，共 '+d.samples.length+' 个样品。试剂总量和其余条件保持一致。':'针对 A / B / C = '+C.solutionRatio(d.samples[0].parameters)+' μL 的配方，建议先用下列完整工艺完成 '+d.samples.length+' 个样品。';
    const q=d.samples[0].parameters;
    return {intent,text:intent==='adjust'?(changes.length?'已按要求更新 '+[...new Set(changes.map(c=>c.sample))].join('、')+'。其余参数保持不变，差异列在下方。':'当前参数已符合要求，无需修改。'):generation+(startingConditions?' 这是一套待验证的起始参数，不能仅凭配方确定最佳工艺。':''),
      ...(!amounts&&intent==='generate'?{sections:[{title:'配套参数',text:'旋涂 A：'+q.spin_speed_A+' rpm / '+q.spin_duration_A+' s；旋涂 B：'+q.spin_speed_B+' rpm / '+q.spin_duration_B+' s；旋涂 C：'+q.spin_speed_C+' rpm / '+q.spin_duration_C+' s。振荡条件为 '+q.shake_temperature+' °C、'+q.shake_speed+' rpm；PL 积分 '+q.int_ms+' ms、平均 '+q.avg_cnt+' 次，每个样品采集一次。先检验成膜与重复性，再根据结果调整。'}]}:{}),proposal:d,changes};
  }
  window.ExperimentAgentFlow={classify,capture,selectAnalysisTargets,respond,draftFrom,titles,origin};
})();
