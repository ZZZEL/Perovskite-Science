(function () {
  'use strict';
  const catalog = window.PVKDemoCases;
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const csv = (columns, rows) => [columns, ...rows].map((row) => row.map((cell) => '"' + String(cell ?? '').replaceAll('"', '""') + '"').join(',')).join('\n') + '\n';
  const tasks = (rows) => rows.map(([title, ...chips], index) => ({ title: 'P' + (index + 1) + ' · ' + title, end: 1, chips }));
  const completed = (cursor, progress) => progress?.turn === cursor ? progress.completed : Infinity;
  const source = (step, label, role = 'assistant') => ({ step, role, label });
  const remap = (value, turnFor) => Array.isArray(value) ? value.map((entry) => remap(entry, turnFor)) : value && typeof value === 'object'
    ? Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, key === 'step' ? turnFor(entry) : remap(entry, turnFor)])) : value;
  const document = (name, text) => ({ name, text, path: './assets/case-data/research-demo/' + name });
  const paper = window.PVKDeviceDemo.documents[0];
  const sam = catalog.get('interface');
  const previousSam = { steps: clone(sam.steps), workbench: sam.workbench };
  sam.previousSteps = previousSam.steps;
  sam.interactionVersion = 5;
  sam.documents = [document('SAM.xlsx', csv(window.PVKSamRecords.columns, window.PVKSamRecords.rows)), paper,
    document('sam_first_round_feedback.docx', JSON.stringify({ type: 'qualitative_demo_feedback', baseline: '2PACz', observations: [
      { sam: 'Me-4PACz', initial_output: '高于基线（定性）', high_temperature_retention: '低于基线（定性）' },
      { sam: 'MeO-4PADBC', wetting: '批次间波动（定性）' }
    ], raw_curves: null, replicates: null, numerical_measurements: null }, null, 2))];
  sam.plan = tasks([
    ['锁定局部筛选范围', '固定 NiOx、Cs8 及其他材料层', '将 SAM 材料与其制备条件列为研究变量'],
    ['RAG 检索与证据整理', '关联 I1 数据记录与 I2 测试方法', '核对 I3 指标定义和跨条件比较限制'],
    ['数据智能体核对原表', '核对 20 条记录、9 列及缺失条件', '保留分子原名、原数值和来源缺口'],
    ['界面智能体比较候选', '组织基线、平行候选与后续探索', '分析覆盖、润湿与接触复合的验证要求'],
    ['自主复核候选与结论', '追问 New_SAM 来源与 F4 排名可迁移性', '核对 PCE 是否可作为当前器件预测'],
    ['汇总筛选方案与验证建议', '提出三组首轮对照与分阶段读出', '交付候选摘要并请用户确认实验范围']
  ]);
  sam.steps = [
    { title: '自主完成 SAM 资料核对与局部筛选', plan: true, autonomous: true, workflow: sam.plan, tab: 'interface', files: ['SAM.xlsx', paper.name],
      user: '我的反式器件为 FTO / NiOx / 2PACz / FA₀.₉₂Cs₀.₀₈PbI₃ / C₆₀ / SnO₂ / Au，希望改善高温运行稳定性。这次只筛选 NiOx 上的 SAM，不改吸光层及其他材料，也不增加 Al₂O₃ 等插层。请结合上传的 SAM.xlsx 和论文摘录，自主核对数据与文献、调用相关智能体，比较 2PACz、Me-4PACz、MeO-4PADBC 和 Me-PhpPACZ，给出首轮对照与验证建议。请同时解释能否直接按 F4 排名，以及表中 PCE 能否用于预测当前器件。',
      answer: '**建议以 2PACz 为基线，优先平行验证 Me-4PACz 与 MeO-4PADBC，Me-PhpPACZ 保留为后续候选。** 我已完成 RAG、数据智能体核对和两轮界面问询，筛选范围保持在 NiOx / SAM / 钙钛矿接触。[I1–I3]\n\n'
        + '**资料能支持什么**\nSAM.xlsx 包含 20 条记录、9 列：分子名称、6 个描述符、F4 和 PCE。原表缺少温度、老化时长、气氛、封装、光照与工作点，因此适合整理候选线索，不能给出当前器件的同条件稳定性排名。右侧保留原始名称与数值，可逐项查看和下载。[I1]\n\n'
        + '**四种材料的实验角色**\n2PACz 用于校准现有工艺与批次；Me-4PACz、MeO-4PADBC 作为首轮平行候选，分别检验替换 SAM 后的覆盖、润湿和接触表现；Me-PhpPACZ 暂列后续探索，先确认材料可得性与成膜窗口。这里的优先级是实验组织建议，不表示三种分子的性能已得到同条件验证。分子名称按原 CSV 保留。\n\n'
        + '**我已主动复核两个容易误判的地方**\n界面智能体的第二轮问询确认：New_SAM 的具体分子与来源未能定位，暂不列入实验名单；Me-PhpPACZ 的较高历史 F4 只能提供检索线索。F₄ 组合了保持率、时间与温度，但未消除封装、光谱、气氛及工作点差别。原表 PCE 是历史记录，也不能当作当前 NiOx / Cs8 器件的预测效率。[I1、I3]\n\n'
        + '**建议按三个层次验证**\n先记录 NiOx 表面处理、SAM 溶剂/浓度/处理过程、覆盖与润湿；随后测量 J–V、稳态输出及界面复合；最后在同批次、统一协议下比较高温 MPPT 完整曲线。论文参考条件为封装器件、100 °C、N₂、连续白光 LED（100 mW cm⁻²）下 MPPT。85 °C / 85% RH 湿热测试另立数据组。[I2]\n\n'
        + '**固定条件与待定参数**\n固定 Cs8、NiOx、电子传输侧、电极和封装。各 SAM 可以先调整到可比较的成膜状态，但调整过程必须记录；不应把强行采用同一溶剂造成的差异直接归为材料本征优劣。重复样品数、终止规则和归一化基准需要在实验前统一。\n\n'
        + '**当前交付**\n检索 tab 已整理 I1–I3；界面 tab 提供候选、原始记录和来源；数据与界面智能体的委派及复核对话可展开查看。请确认是否采用 2PACz、Me-4PACz、MeO-4PADBC 三组，我会继续整理可下载的实验矩阵与决策规则。'
    },
    { title: '整理首轮验证矩阵与执行规则', autonomous: true, tab: 'interface', workflow: tasks([
      ['确认三组对照', '冻结基线与两种 SAM 候选', '记录 Me-PhpPACZ 暂缓与范围边界'],
      ['交付验证矩阵', '整理固定变量、工艺字段与测试读出', '导出矩阵和筛选纪要']
    ]), user: '首轮就做 2PACz、Me-4PACz 和 MeO-4PADBC 三组，Me-PhpPACZ 暂缓。请整理可执行的实验矩阵、记录模板和决策规则，特别说明初始效率与高温保持率出现权衡时如何判断。',
      answer: '**已将三组对照、记录要求和判定规则整理完成。** 界面 tab 可下载《首轮 SAM 同条件验证矩阵》，检索 tab 可下载筛选纪要。[I1–I3]\n\n'
        + '**实验安排**\n三组分别为 2PACz 基线、Me-4PACz 和 MeO-4PADBC，固定 Cs8、NiOx 与其余材料层。先核对成膜覆盖及润湿，再记录 J–V、稳态输出和接触复合表征，最后按统一 100 °C MPPT 协议保留完整老化曲线。湿热测试单独分组。Me-PhpPACZ 保留在候选池，暂不执行。\n\n'
        + '**记录模板**\n每条记录应包含样品编号、批次、SAM 原名、NiOx 处理、溶剂、浓度、沉积与退火条件、覆盖/润湿结果、初始 PCE、稳态输出、归一化基准、温度、光照、气氛、封装、工作点、观察时长与原始文件路径。重复样品数与终止规则待实验前统一，空缺值保留为空。\n\n'
        + '**效率与保持率出现权衡时**\n同时比较初始输出、同一时点的绝对输出和归一化保持率。初始效率高而保持率低，并不自动说明终点输出更差；反过来，低起点带来的高保持率也不能直接视为整体优势。先排查归一化、批次与测试条件，再结合覆盖和接触复合判断是否需要优化工艺。没有重复样品和完整曲线时，保留基线并优先复测。\n\n'
        + '**下一轮选择规则**\n若候选在重复样品中同时改善输出与同条件稳定性，再开展工艺细化；若存在权衡，围绕该 SAM 的覆盖与制备条件做对照；若批次波动较大，先复现基线和表面处理。当前交付为局部筛选计划，所有候选仍待实验验证。'
    },
    { title: '复核反馈并收敛下一轮实验', autonomous: true, files: ['sam_first_round_feedback.docx'], tab: 'interface', workflow: tasks([
      ['数据智能体检查反馈', '关联三组 SAM 与原矩阵', '标记定性观察和缺失的原始曲线'],
      ['界面智能体复核权衡', '分析初始输出、归一化及批次差异', '制定成膜复测与同条件稳定性对照'],
      ['更新筛选纪要', '保留基线及未验证的判断', '交付下一轮矩阵和数据补充清单']
    ]), user: '上传首轮反馈：Me-4PACz 初始输出比 2PACz 高，但高温归一化保持率偏低；MeO-4PADBC 的润湿在不同批次之间波动。原始曲线和重复样品统计还没整理完。请复核原因并给出下一轮重点，更新验证矩阵。',
      answer: '**下一轮保留 2PACz 基线，优先复核 Me-4PACz 的输出权衡与 MeO-4PADBC 的成膜重现性。** 数据与界面智能体已分别核对附件和下一轮安排；现有反馈为定性观察，尚不能给出材料排名。\n\n'
        + '**Me-4PACz：先核对绝对输出，再定位衰减**\n将初始输出、同一时点绝对输出及归一化保持率放在同一记录中，检查参考基准和 MPPT 条件。随后对照接触复合与完整老化曲线，区分初始接触改善、后续衰减和批次差异；资料补齐前不把保持率偏低直接归因为某种失效机制。\n\n'
        + '**MeO-4PADBC：先解决批次波动**\n优先统一 NiOx 表面处理及放置时间，逐项记录溶剂、浓度、溶液状态、沉积与退火条件。先完成覆盖/润湿和接触复合的重复性对照，再比较高温曲线；不在成膜状态尚不一致时宣布候选无效。[I1、I2]\n\n'
        + '**更新后的实验次序**\n第一阶段复现三组及基线，补齐独立样品、批次和原始曲线；第二阶段一次改变一个成膜因素，保留同批次 2PACz；第三阶段对可重现的配置复测统一 MPPT，并单列湿热结果。若候选的绝对输出与稳定性均改善且可重现，再进入下一轮工艺收敛。\n\n'
        + '**本轮交付与待补资料**\n界面 tab 已更新复测矩阵；检索 tab 的筛选纪要汇总全部三轮答复。请补齐 J–V、稳态输出、完整 MPPT 曲线、归一化基准、样品编号、批次及误差统计。当前没有数值测量结果，不计算提升幅度、寿命或预测偏差。'
    }
  ];
  const samEvents = [
    { turn: 1, at: 3, id: 'data', request: previousSam.steps[3].request, reply: previousSam.steps[3].reply },
    { turn: 1, at: 4, id: 'interface', request: previousSam.steps[4].request, reply: previousSam.steps[4].reply },
    { turn: 1, at: 5, id: 'interface', request: previousSam.steps[5].request, reply: previousSam.steps[5].reply },
    { turn: 3, at: 1, id: 'data', request: '核对 SAM 首轮定性反馈，关联原三组矩阵，检查原始曲线、批次及重复样品信息。', reply: '两条反馈均为定性观察；原始测量值、曲线和重复样品统计为空。不能计算差值、误差或候选排名，先补齐记录再复核。' },
    { turn: 3, at: 2, id: 'interface', request: '复核 Me-4PACz 效率与保持率权衡，以及 MeO-4PADBC 润湿波动，给出分阶段复测安排。', reply: 'Me-4PACz 先核对归一化与同一时点绝对输出，再结合接触复合和曲线分析；MeO-4PADBC 先统一 NiOx 处理并核对成膜窗口。保持 2PACz 同批次基线，现阶段不能断定失效机制。' }
  ];
  sam.steps.forEach((step, index) => step.workflow?.forEach((node, position) => {
    node.delegations = samEvents.filter((event) => event.turn === index + 1 && event.at === position + 1).map(({ id, request }) => ({ id, request }));
  }));
  sam.calls = (cursor, progress) => ['data', 'interface'].map((id) => {
    const events = samEvents.filter((event) => event.id === id && (event.turn < cursor || event.turn === cursor && event.at <= completed(cursor, progress)));
    const active = progress && (!progress.phase || progress.phase === 'running') && samEvents.find((event) => event.id === id && event.turn === cursor && event.at === (progress.executing === undefined ? progress.completed + 1 : progress.executing));
    const sequence = (event) => event.turn * 1000 + event.at * 2;
    return { id, state: active ? 'running' : events.length ? 'done' : cursor ? 'queued' : 'idle', messages: [...events.flatMap((event) => [{ role: 'request', text: event.request, sequence: sequence(event) }, { role: 'assistant', text: event.reply, sequence: sequence(event) + 1 }]), ...(active ? [{ role: 'request', text: active.request, sequence: sequence(active) }] : [])] };
  });
  const transcript = (script, cursor) => '# ' + script.title + '\n\n离线演示；原始记录与定性反馈保留各自来源。\n\n' + script.steps.slice(0, cursor).map((step, index) => '## 第 ' + (index + 1) + ' 轮\n\n用户：' + step.user + '\n\n' + step.answer).join('\n\n');
  sam.workbench = (cursor, schemeId, progress) => {
    const count = completed(cursor, progress);
    const stage = !cursor ? 0 : cursor === 1 ? [0, 2, 3, 4, 5, 6, 6][Math.min(count, 6)] : cursor === 2 && count < 2 ? 7 : 8;
    const data = remap(previousSam.workbench(stage), (step) => step >= 7 ? 2 : 1);
    if (data.interfaces[0]) {
      data.interfaces[0].showResearchDetails = true;
      data.interfaces[0].artifacts.forEach((artifact) => { if (artifact.id === 'sam-validation-matrix') artifact.kind = 'experiment-plan'; });
    }
    if (cursor === 3 && count >= 2) {
      data.interfaces[0].observations = [
        { object: 'Me-4PACz', metric: '初始输出 / 高温保持率', value: '前者较高、后者偏低（定性）', verification: '原始曲线与重复样品待补充', source: source(3, '首轮实验反馈', 'user') },
        { object: 'MeO-4PADBC', metric: '润湿', value: '批次间波动（定性）', verification: '工艺与重复性待复核', source: source(3, '首轮实验反馈', 'user') }
      ];
      data.interfaces[0].artifacts.push({ id: 'sam-followup-matrix', kind: 'experiment-plan', title: '第二轮 SAM 复测矩阵', columns: ['对象', '优先核对', '固定条件', '补充记录'], rows: [
        ['2PACz', '复现基线', '同批次与统一 MPPT', '独立样品、完整曲线'],
        ['Me-4PACz', '归一化与绝对输出；接触复合', '其余材料与测试协议', '初始/终点输出与完整曲线'],
        ['MeO-4PADBC', 'NiOx 表面处理与成膜重现性', '其余材料；一次改变一个工艺因素', '覆盖、润湿、批次及工艺']
      ], source: source(3, '反馈复核与矩阵更新') });
    }
    if (cursor && (!progress || count >= sam.steps[cursor - 1].workflow.length)) data.deliverables = [{ id: 'sam-screening-note', title: 'SAM 筛选纪要 · v' + cursor, filename: 'SAM筛选纪要-v' + cursor + '.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', content: transcript(sam, cursor) }];
    return data;
  };

  const qa = catalog.get('knowledge');
  const previousQa = { steps: clone(qa.steps), workbench: qa.workbench };
  qa.previousSteps = previousQa.steps;
  qa.interactionVersion = 5;
  const inputs = [['示例 A', 90, 1000, 100, 'N₂ / 白光 / MPPT'], ['示例 B', 85, 1600, 85, '气氛及工作点未说明']];
  const calculated = inputs.map(([name, retention, hours, celsius, protocol]) => [name, retention, hours, celsius, +(celsius + 273.15).toFixed(2), +(retention * hours * Math.exp(-3000 * (1 / (celsius + 273.15) - 1 / 298)) / 1e6).toFixed(6), protocol]);
  qa.documents = [paper, document('stability_reading_examples.xlsx', csv(['example', 'retention_pct', 'hours', 'temperature_C', 'protocol_note'], inputs))];
  qa.plan = tasks([
    ['理解问题并检索证据', '定位 K1 公式与 K2 测试方法', '核对 K3 原始表的条件缺口'],
    ['解释指标与输入约定', '区分 F₄、T80、MPPT 保持率', '核对百分数、小时与开尔文'],
    ['核对比较与外推边界', '区分运行与湿热应力及归一化基准', '判断跨论文排名与寿命换算是否成立'],
    ['交付阅读框架', '组织文献事实、线索与待核对信息', '形成带引用的结论与阅读清单']
  ]);
  qa.steps = [
    { title: '系统解释稳定性指标与比较边界', plan: true, autonomous: true, workflow: qa.plan, tab: 'retrieval', files: [paper.name],
      user: '我在读钙钛矿稳定性论文，上传了补充材料摘录。请结合知识库一次讲清 F₄、T80 和 100 °C MPPT 保持率的含义、F₄ 公式及单位，并说明如何比较高温 MPPT 与 85 °C / 85% RH 湿热测试。只有终点保持率或摘要中的 PCE/F₄ 时，哪些结论能成立？能否直接跨论文排名，或者换算成室温一万小时寿命？请给出可追溯依据和读论文的核对框架。',
      answer: '**这三类指标需要连同测试协议一起阅读。F₄ 可以提供归一化线索，T80 描述约定阈值的到达时间，MPPT 保持率则描述指定时点的运行输出；它们不能相互直接替代。** 我已检索并核对 K1–K3，下面按“定义—条件—推断”整理。[K1–K3]\n\n'
        + '**1. F₄ 的定义与单位**\n本资料采用 F₄ = M × t × exp[−3000 × (1/T − 1/298)] / 10⁶。M 填百分数，90% 使用 90；t 使用小时；T 使用开尔文，即摄氏温度 + 273.15。公式参考温度按原文写作 298 K，不擅自改成另一常数。若误用 0.9 或摄氏温度，结果会失去可比性。不同论文使用前需先核对定义与归一化常数。[K1]\n\n'
        + '**2. T80 与 MPPT 保持率**\nT80 是输出降至约定归一化基准 80% 所对应的时间，必须说明基准和测试条件。MPPT 保持率是最大功率点输出在某时点相对基准的比值。若完整曲线在观察窗口内始终未降至 80%，只能报告“尚未达到 T80”及观察时长；只有结束时超过 80%，还不足以判断曲线此前是否跨过阈值，不能把结束时间直接写为已测 T80。\n\n'
        + '**3. 高温运行与湿热应分别评价**\n本资料运行协议为封装器件、100 °C、N₂、连续白光 LED（100 mW cm⁻²）下 MPPT；湿热为 85 °C / 85% RH。两者应力不同，不能仅凭温度高低决定哪个结果更强，也不能用一个测试替代另一个。[K2]\n\n'
        + '**4. 为什么不能直接排名或换算寿命**\nF₄ 显式组合保持率、时长和温度，但没有消除封装、光谱、气氛与工作点差别。跨论文先建立协议对照，再判断是否可比。温度归一化项也不是经过当前器件验证的寿命模型；室温寿命外推需要多温度曲线、失效机制一致性和经过验证的动力学参数。现有表头缺少这些信息。[K1、K3]\n\n'
        + '**5. 只有摘要或汇总值时的可用结论**\n可以记录论文报告的 PCE/F₄、材料方向与来源位置，用于资料初筛。不能把文献 PCE 当作你的器件预测，也不能据此确认某候选更耐久。优先补充归一化基准、完整曲线、温度/时长、光照、湿度、气氛、封装、工作点和重复样品。[K3]\n\n'
        + '**阅读框架与交付**\n按“指标定义与单位 → 测试协议 → 曲线与阈值 → 同条件对照 → 外推依据 → 结论边界”逐项核对。检索 tab 保留三条原文依据和可下载的阅读清单；本场景由主智能体完成检索与解释。若给出具体记录，还可以继续做单位核对和逐项计算。'
    },
    { title: '核算两个例子并交付阅读清单', autonomous: true, tab: 'retrieval', files: ['stability_reading_examples.xlsx'], workflow: tasks([
      ['核对示例输入', '声明两行均为教学示例', '核对百分数、小时和摄氏温度转换'],
      ['逐项核算 F₄', '按原文 298 K 常数计算', '保留输入、温度及结果对照'],
      ['判断结论并交付文件', '核对协议缺口与 T80 推断', '导出计算表和带引用的阅读清单']
    ]), user: '我整理了两个教学例子：A 在 100 °C 测到 1000 h、终点保持率 90%，采用 N₂ 中白光 MPPT；B 在 85 °C 测到 1600 h、终点保持率 85%，但气氛和工作点未说明。请按原文公式算 F₄，说明能否据此判断 B 更稳定、能否写出各自 T80，并把计算表与阅读清单整理成可下载文件。',
      answer: '**按原文公式，示例 A 的 F₄ ≈ ' + calculated[0][5] + '，示例 B 的 F₄ ≈ ' + calculated[1][5] + '。这两个数值不足以判定 B 在相同运行条件下更稳定，也不足以给出任一例子的实测 T80。** 两行数据均为教学示例，不对应真实器件结果。\n\n'
        + '**计算过程**\nA：M = 90、t = 1000 h、T = 373.15 K。\nB：M = 85、t = 1600 h、T = 358.15 K。\n分别代入 M × t × exp[−3000 × (1/T − 1/298)] / 10⁶，保持原文 298 K 常数，结果保留六位小数。输入保持率使用 90 和 85，而非 0.90 和 0.85。[K1]\n\n'
        + '**为何不能据此排出耐久名次**\nB 的观察时间更长、测试温度更低，且气氛和工作点缺失；A 明确为 N₂ 中白光 MPPT。温度归一化不等于协议已经一致。即使某个 F₄ 数值更高，仍需补齐协议与完整曲线，才能判断同条件稳定性。[K1、K2]\n\n'
        + '**T80 应如何表述**\n两例仅提供终点保持率，缺少全程曲线和明确基准，因此不能写出 T80，也不能仅靠终点值确定全程未触及阈值。若后续确认完整曲线始终高于 80%，才可分别写“在所述协议下观察至 1000 h / 1600 h 尚未达到 T80”；仍不把这两个结束时间写成实测 T80。\n\n'
        + '**可直接使用的阅读记录**\n每篇文献按同一模板记录：材料与结构、PCE 来源、指标定义、归一化基准、温度与时长、光照、湿度、气氛、封装、工作点、曲线/阈值、样本与误差、外推依据、缺失项和原文位置。把“论文事实”“计算结果”“待核对判断”分开写。\n\n'
        + '**本次交付**\n检索 tab 已提供 F₄ 示例核算表（Excel）和稳定性文献阅读清单（Word），含示例性质、输入单位、计算值、引用和结论边界。没有生成新器件方案或测得寿命。'
    }
  ];
  qa.calls = () => [];
  qa.workbench = (cursor, schemeId, progress) => {
    const count = completed(cursor, progress);
    const data = previousQa.workbench(cursor && (cursor > 1 || count >= 1) ? 1 : 0);
    data.deliverables = [];
    if (cursor && (!progress || count >= qa.steps[cursor - 1].workflow.length)) data.deliverables.push({ id: 'stability-reading-checklist', title: '稳定性文献阅读清单', filename: '稳定性文献阅读清单.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', content: transcript(qa, cursor) });
    if (cursor === 2 && count >= 2) data.deliverables.push({ id: 'f4-worked-examples', title: 'F₄ 教学示例核算表', filename: 'F4教学示例核算表.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', columns: ['教学示例', '保持率_%', '时长_h', '温度_°C', '温度_K', 'F4', '协议备注'], rows: calculated, content: csv(['教学示例', '保持率_%', '时长_h', '温度_°C', '温度_K', 'F4', '协议备注'], calculated) });
    return data;
  };
  // Keep delivery locations consistent with the result-only workbench.
  const locationUpdates = [
    ['检索 tab 已整理 I1–I3', '检索 tab 提供 NiOx / SAM 锚定、结合位点工程与高温稳定器件三篇真实论文，点击可打开原文网页；I1–I3 的表格与摘录保留在对话附件中'],
    ['右侧保留原始名称与数值，可逐项查看和下载。', '上传的 SAM.xlsx 保留原始名称与数值，可从对话附件查看和下载。'],
    ['界面 tab 提供候选、原始记录和来源', '界面 tab 呈现局部接触结构与材料属性，候选比较与筛选建议见本条回复'],
    ['界面 tab 可下载《首轮 SAM 同条件验证矩阵》，检索 tab 可下载筛选纪要。', '本条回复下方提供《首轮 SAM 同条件验证矩阵》和筛选纪要卡片，点击后可在独立 tab 预览和下载。'],
    ['界面 tab 已更新复测矩阵；检索 tab 的筛选纪要汇总全部三轮答复。', '本条回复下方提供更新的复测矩阵和筛选纪要卡片；点击可在独立 tab 预览和下载，纪要汇总全部三轮答复。'],
    ['检索 tab 保留三条原文依据和可下载的阅读清单', '检索 tab 提供 F₄ 原论文与 ISOS 稳定性评估共识两篇真实文献，点击可打开原文网页；阅读清单见本条回复下方卡片'],
    ['检索 tab 已提供 F₄ 示例核算表（Excel）和稳定性文献阅读清单（Word）', '本条回复下方已提供 F₄ 示例核算表（Excel）和稳定性文献阅读清单（Word）卡片，点击可在独立 tab 预览和下载']
  ];
  [sam, qa].forEach((script) => {
    script.workbenchAnswerUpdates = {};
    script.steps.forEach((step) => {
      const previous = step.answer;
      locationUpdates.forEach(([before, after]) => { step.answer = step.answer.replaceAll(before, after); });
      const priorLocation = step.answer;
      step.answer = step.answer.replaceAll('检索 tab', '检索节点');
      if (previous !== step.answer) script.workbenchAnswerUpdates[previous] = step.answer;
      if (priorLocation !== step.answer) script.workbenchAnswerUpdates[priorLocation] = step.answer;
    });
  });
})();
