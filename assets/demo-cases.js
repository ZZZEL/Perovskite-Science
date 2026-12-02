(function () {
  'use strict';
  // Scenario content is deterministic. RAG/agent playback does not call a backend.
  const source = (step, label, role = 'assistant') => ({ step, role, label });
  const empty = () => ({ composition: [], interfaces: [], evidence: [], outputs: [] });
  const paper = 'science.aef1620_sm.pdf';
  const protocolExcerpt = '补充材料第 3 页：所有器件均封装；湿热测试为 85 °C、85% RH；运行稳定性在 N₂ 气氛、100 °C、连续白光 LED（100 mW cm⁻²）下进行最大功率点跟踪。';
  const factorExcerpt = '补充材料第 47 页 §2.4：F₄ = M × t × exp[−3000 × (1/T − 1/298)] / 10⁶。M 为性能保持率的百分数，t 为小时，T 为开尔文。该指标将保持率、时长与温度归一化。';
  const interfaceEvidence = [
    { id: 'interface-sam-data', title: '[I1] SAM.xlsx · 分子描述符与性能记录', type: '数据集', source: 'agent 项目 SAM 原始记录 · Excel 副本 SAM.xlsx · 表头及 20 条记录', query: 'SAM 描述符 / F4 / PCE / NiOx 界面候选', excerpt: '原文件包含 SAMs name、6 个分子描述符、F4、PCE，共 9 列、20 条记录。2PACz、Me-4PACz、MeO-4PADBC、Me-PhpPACZ 均有记录。缺少温度、气氛、封装及老化协议，不能据此给出同条件稳定性排名。New_SAM 的来源需要核对。', use: '字段检查和候选对照，保留原始名称与数值' },
    { id: 'interface-protocol', title: '[I2] 高温运行与湿热测试 · 实验方法', type: '文献', source: paper + ' · p.3 · Stability test（已核对本地提取文本）', query: 'NiOx / SAM 候选在什么条件下比较稳定性？', excerpt: protocolExcerpt, use: '为同条件验证矩阵确定测试条件，不外推到所有 SAM' },
    { id: 'interface-factor', title: '[I3] F₄ 稳定性因子的定义', type: '文献', source: paper + ' · p.47 · §2.4 Stability Factor Computation', query: 'F4 高是否代表当前 NiOx 器件一定更稳定？', excerpt: factorExcerpt + ' 该定义没有将封装、气氛、光谱与工作点作为独立输入。', use: '解释指标边界，区分数据集线索与当前器件结论' }
  ];
  const interfacePlan = [
    { title: 'P1 · 锁定界面与筛选边界', end: 2, chips: ['固定吸光层、电子传输侧和电极', '只比较 NiOx / SAM / 钙钛矿接触'] },
    { title: 'P2 · 检索候选与测试依据', end: 3, chips: ['RAG · 检索 SAM 数据与实验方法', '保留资料位置和适用条件'] },
    { title: 'P3 · 整理已有 SAM 数据', end: 4, chips: ['Data Agent · 核对名称、描述符、F4 与 PCE', '标记测试条件和来源缺口'] },
    { title: 'P4 · 比较局部界面候选', end: 6, chips: ['Interface Agent · 候选初筛', '第二轮核对排名、迁移和来源风险'] },
    { title: 'P5 · 确认对照并交付验证矩阵', end: 8, chips: ['确认 2PACz 基线与两种候选', '形成可下载的同条件实验矩阵'] }
  ];
  const interfaceSteps = [
    { title: '明确局部筛选需求', user: '我的反式器件是 FTO / NiOx / 2PACz / FA₀.₉₂Cs₀.₀₈PbI₃ / C₆₀ / SnO₂ / Au。暂时固定吸光层和其他材料，只想筛选 NiOx 上的 SAM，改善运行稳定性。请结合已有数据和文献给出对照方案。',
      answer: '本轮只研究 NiOx / SAM / 钙钛矿接触。先保留 2PACz 作为基线，筛选可替换的 SAM，再设计同条件对照。请确认可用资料，以及是否允许引入额外插层。' },
    { title: '接收资料并确认范围', user: '使用项目里的 SAM.xlsx 和论文补充材料。不增加 Al₂O₃ 等插层，不改 Cs 比例；先确定候选和验证方法。', files: ['SAM.xlsx', paper], plan: true,
      answer: '范围已确认：保持器件层序、Cs8 吸光层及其他工艺，变量只有 SAM。先检索依据，再由数据智能体检查表格，界面智能体比较候选并复核结论，最后交付实验矩阵。本轮无需组分分析。' },
    { title: '检索候选与验证条件', user: '请先检索 SAM 候选记录和论文中的稳定性测试条件，列出可追溯的依据。', tab: 'retrieval', operations: [{ title: 'RAG · 检索局部界面证据', chips: ['检索 SAM 数据记录与稳定性指标定义', '定位论文补充材料 p.3 的实验条件'] }],
      answer: '已整理三条演示检索依据，可在右侧查看原始位置：\n[I1] SAM.xlsx：分子描述符、F4 和 PCE 记录。\n[I2] 补充材料 p.3：封装器件的 100 °C、N₂、连续白光 MPPT，以及 85 °C / 85% RH 湿热测试。\n[I3] 补充材料 p.47：F₄ 的计算定义。\n\n这些资料提供筛选线索和验证条件；它们没有证明某个 SAM 在你的 NiOx 工艺上最优。' },
    { title: '核对数据与缺失条件', user: '请检查 SAM.xlsx 的字段和候选记录，指出哪些数据能用、哪些条件还缺失。', agent: 'data', request: '整理 SAM.xlsx：核对行列、分子描述符、F4/PCE 与候选名称；保留原数值，标记无法比较的条件与来源缺口。', reply: '本地快照共 20 条、9 列，其中 6 列为分子描述符。F4/PCE 可用于资料对照；缺少测试温度、时长、气氛、封装和工作点。New_SAM 需核对来源，暂不纳入候选。', tab: 'interface', operations: [{ title: 'Data Agent · 检查已有数据', chips: ['对照本地 CSV 的 20 条、9 列原记录', '保留缺失条件，不补造测试协议'] }],
      answer: '数据检查结果：20 条记录、9 列，包含名称、6 个分子描述符、F4 和 PCE。[I1]\n\n2PACz、Me-4PACz、MeO-4PADBC、Me-PhpPACZ 可进入候选资料对照。右侧表格保留原始数值，可下载核对。表中没有老化协议和当前 NiOx 工艺信息，因此不输出同条件排名、拟合精度或寿命预测。New_SAM 暂留待核对。' },
    { title: '第一轮界面候选比较', user: '在不改其他层的前提下，请比较 2PACz、Me-4PACz、MeO-4PADBC 和 Me-PhpPACZ，给出筛选理由。', agent: 'interface', request: '基于 SAM 原记录和检索依据做局部候选比较；保持 NiOx、Cs8 和其他层固定。区分描述符线索、历史性能记录与待验证结论。', reply: '以 2PACz 为基线；Me-4PACz 和 MeO-4PADBC 可作为首轮平行候选；Me-PhpPACZ 保留为后续探索。历史 F4/PCE 不直接代表当前 NiOx 器件表现，覆盖、润湿与接触复合需同条件验证。', tab: 'interface', operations: [{ title: 'Interface Agent · 比较候选', chips: ['比较已有分子记录与局部接触关系', '形成候选池并保留验证边界'] }],
      answer: '建议按实验角色组织四个候选：\n• 2PACz：现有基线，用于校准批次差异。\n• Me-4PACz：首轮平行候选，比较替换 SAM 后的接触表现。\n• MeO-4PADBC：另一首轮候选，验证不同分子结构能否改善接触与稳定性。\n• Me-PhpPACZ：后续探索，先核对材料可得性和成膜工艺。\n\n分子名称按 CSV 原样保留；描述符与历史数值是筛选线索。[I1] 需要检查 NiOx 表面处理、覆盖、润湿、界面复合和实际稳定性，才能确定优先路线。' },
    { title: '第二轮核对排名与来源', user: '为什么不直接选 F4 最大的 New_SAM 或 Me-PhpPACZ？表里的 PCE 能当作我们器件的预测效率吗？', agent: 'interface', request: '复核 F4/PCE 排名的可迁移性，解释 New_SAM 来源缺口及跨测试条件风险，不把已有记录当作新器件预测。', reply: 'New_SAM 只有名称与属性记录，来源待核对。Me-PhpPACZ 的历史 F4 较高也不能保证迁移到当前器件。CSV 不含同条件对照；PCE 是原文件记录，不能当作新器件预测。', tab: 'retrieval', operations: [{ title: 'Interface Agent · 复核筛选依据', chips: ['对照 F₄ 的归一化定义', '核对来源与跨协议比较限制'] }],
      answer: '不能直接这样选。\n\nNew_SAM 的名称不足以定位具体分子与来源，先排除在本轮实验名单外。[I1] Me-PhpPACZ 的较高 F4 可以成为进一步核对的线索，但当前表格缺少封装、气氛、光照与工作点，不能证明它在你的器件上更好。\n\nF₄ 的归一化只显式组合保持率、时长与温度，没有消除所有协议差异。[I3] 表里的 PCE 是原文件记录，不能当作当前结构的预测效率。下一步应做同批次、同条件对照。[I2]' },
    { title: '确认首轮实验候选', user: '首轮只做 2PACz 基线、Me-4PACz 和 MeO-4PADBC 三组。其余层和测试条件保持一致，Me-PhpPACZ 暂缓。', tab: 'interface',
      answer: '已确认三组：2PACz 基线、Me-4PACz、MeO-4PADBC。Me-PhpPACZ 保留在候选池，暂不进入首轮。\n\n三组固定 NiOx、Cs8 吸光层、电子传输侧、电极与封装；分别保留 SAM 制备条件和批次。是否有效仍需实验判断，确认纳入不代表验证通过。' },
    { title: '交付局部验证矩阵', user: '请整理可直接执行的验证矩阵和需要记录的数据，并保存在当前研究里。', tab: 'interface', operations: [{ title: 'Central Agent · 交付局部验证矩阵', chips: ['整理基线与两种候选的平行对照', '保留测试条件、原始曲线和重复样品要求'] }],
      answer: '三组验证安排：2PACz 基线、Me-4PACz 和 MeO-4PADBC 平行比较，其余层与测试协议保持一致。\n\n先比较成膜覆盖与润湿，再记录稳态输出、J–V 与界面复合表征；运行稳定性采用统一的 100 °C、N₂、连续白光 MPPT 条件，并保留完整曲线。[I2] 如做湿热测试，另立 85 °C / 85% RH 数据组。\n\n每组记录初始效率、保持率、时间、温度、封装、气氛、光照、工作点、样品批次和重复样品。重复数与终止规则由实验前统一确定；SAM 工艺允许因材料调整，但必须完整记录。当前交付的是局部验证计划，不生成新的完整器件方案。' },
    { title: '明确后续决策规则', user: '如果候选的初始效率提高，但高温保持率反而下降，下一轮应该怎么处理？', tab: 'interface',
      answer: '先保留 2PACz 基线，分别看初始效率和同一时点的保持率，避免用一个指标掩盖另一个。核对重复样品、NiOx 处理、SAM 覆盖与制备条件，再结合接触复合与老化曲线定位差异。\n\n若复测仍显示效率与稳定性存在权衡，先做该 SAM 的成膜条件对照，再决定保留或更换候选。补充原始数据后再更新判断；当前三组均为待验证，不能提前认定性能提升。' }
  ];
  function interfaceWorkbench(cursor) {
    const data = empty();
    if (cursor >= 3) data.evidence = interfaceEvidence;
    if (cursor < 2) return data;
    const candidates = cursor >= 5 ? [
      ['2pac','2PACz','基线对照'], ['me4','Me-4PACz','首轮候选'], ['meo4','MeO-4PADBC','首轮候选'], ['mephp','Me-PhpPACZ','后续探索']
    ].map(([id, name, purpose]) => ({ id: 'sam-' + id, name, purpose,
      decision: cursor < 7 ? '待确认' : id === 'mephp' ? '暂缓' : '已确认纳入', verification: '待实验验证',
      source: source(5, '界面候选形成'), history: [source(5, '提出候选'), ...(cursor >= 7 ? [source(7, '确认首轮对照', 'user')] : [])] })) : [];
    const artifacts = [];
    if (cursor >= 4) artifacts.push({ id: 'sam-records', title: 'SAM 原始记录对照 · 跨条件不可直接排名', sourceType: 'literature',
      columns: ['SAM（原文件名称）', '偶极矩（原列未注明单位）', 'F4（原值）', 'PCE（原值）'],
      rows: window.PVKSamRecords.rows.filter((row) => ['2PACz', 'Me-4PACz', 'MeO-4PADBC', 'Me-PhpPACZ'].includes(row[0])).map((row) => [row[0], row[6], row[7], row[8]]), source: source(4, '本地 CSV 字段核对') });
    if (cursor >= 8) artifacts.push({ id: 'sam-validation-matrix', title: '首轮 SAM 同条件验证矩阵', sourceType: 'example',
      columns: ['分组', 'SAM', '固定条件', '需要记录', '验证状态'], rows: ['2PACz', 'Me-4PACz', 'MeO-4PADBC'].map((name, i) => [i ? '候选 ' + i : '基线', name, 'NiOx / Cs8 / 其余层；同批次与统一 MPPT 协议', '覆盖、润湿、J–V、稳态输出、复合表征、完整老化曲线；样品与工艺条件', '待实验验证']), source: source(8, '交付验证矩阵') });
    data.interfaces = [{ id: 'sam-screening', title: '七层器件 · SAM 筛选', scope: 'complete', layers: [
      { material: 'FTO', role: '透明电极' }, { material: 'NiOx', role: '空穴传输层' },
      { material: '2PACz', role: '界面修饰层', kind: 'interlayer' },
      { material: 'FA₀.₉₂Cs₀.₀₈PbI₃', role: '吸光层', composition: 'FA / Cs', ratio: '0.92 / 0.08', ratioBasis: 'A 位摩尔分数' },
      { material: 'C₆₀', role: '电子传输层' }, { material: 'SnO₂', role: '电子传输层' }, { material: 'Au', role: '金属电极' }
    ].map(PVKLayerTypes.normalize),
      source: source(2, '筛选范围确认', 'user'), evidenceIds: cursor >= 3 ? interfaceEvidence.map((e) => e.id) : [],
      fields: [{ name: '固定范围', value: '器件层序、Cs8、NiOx、电子传输侧与电极', status: '已确认' },
        { name: '变量', value: 'SAM 材料；不增加额外插层', status: '已确认' },
        { name: '材料工艺', value: '浓度、溶剂与处理条件由实验确定并记录', status: '待补充' }], candidates, observations: [], artifacts }];
    return data;
  }
  const knowledgeEvidence = [
    { id: 'qa-factor', title: '[K1] F₄ 的定义与归一化参数', type: '文献', source: paper + ' · p.47 · §2.4 Stability Factor Computation', query: 'F4 是什么？保持率、时长与温度如何进入计算？', excerpt: factorExcerpt, use: '解释本项目采用的 F₄ 定义，不能直接换算寿命' },
    { id: 'qa-protocol', title: '[K2] 100 °C MPPT 与 85/85 湿热协议', type: '文献', source: paper + ' · p.3 · Stability test（已核对本地提取文本）', query: '高温 MPPT 和湿热测试的条件是否相同？', excerpt: protocolExcerpt, use: '区分运行稳定性与湿热稳定性的比较边界' },
    { id: 'qa-data-gap', title: '[K3] SAM 数据中的测试条件缺口', type: '数据集', source: 'agent 项目 SAM 原始记录 · Excel 副本 SAM.xlsx · 9 列表头', query: '只有 F4 和 PCE 能否给出同条件排名或寿命预测？', excerpt: '原 CSV 的列为 SAMs name、Molecular Weight (g/mol)、C Count、Number of Benzene Ring、Number of Pi bond、Number of Six Member Ring、Dipole moment、F4、PCE。表头不含老化时长、温度、气氛、封装、工作点及完整老化曲线。', use: '明确现有资料不能支持哪些推断' }
  ];
  const knowledgePlan = [
    { title: 'P1 · 检索指标定义与资料来源', end: 1, chips: ['RAG · 检索 F₄ 定义、测试方法与数据表头', '区分 F₄、T80 与 MPPT 保持率'] },
    { title: 'P2 · 核对协议与推断边界', end: 6, chips: ['RAG · 核对公式输入、运行与湿热协议', '核对 T80、跨论文比较及寿命外推的依据'] },
    { title: 'P3 · 整理可追溯的阅读清单', end: 7, chips: ['Central Agent · 汇总稳定性核对清单', '保留 K1–K3 引用与资料缺口'] }
  ];
  const knowledgeSteps = [
    { title: '解释稳定性指标', user: '读钙钛矿论文时经常看到 F₄、T80 和“100 °C 下 MPPT 保持率”。它们分别说明什么？能不能用 F₄ 给不同论文里的器件直接排名？请结合知识库说明依据。', tab: 'retrieval', plan: true,
      answer: '这三个指标回答的问题不同：\n• F₄：这份补充材料定义的归一化稳定性因子，组合保持率、老化时长和温度。[K1]\n• T80：按约定的归一化基准，性能降至 80% 所对应的时间；必须说明基准与测试条件。\n• MPPT 保持率：在指定运行协议和时点，最大功率点输出相对于初始基准的保留程度。[K2]\n\nF₄ 适合提供归一化比较线索，但不能消除封装、气氛、光谱和工作点的差别，跨论文排名仍需核对协议。右侧可查看本次检索依据。' },
    { title: '解释 F₄ 公式与输入', user: '请把这份资料里的 F₄ 公式讲清楚：保持率填 90 还是 0.9？温度要用摄氏度吗？', tab: 'retrieval',
      answer: '补充材料 p.47 给出的定义是：[K1]\nF₄ = M × t × exp[−3000 × (1/T − 1/298)] / 10⁶\n\nM 使用百分数，90% 填 90；t 使用小时；T 使用开尔文，即摄氏温度 + 273.15。298 K 是参考温度。\n\n输入约定必须一致，不能把 90 与 0.9 混用，也不能将摄氏温度直接代入。该公式是本项目资料采用的指标定义，使用其他文献的数据时需先核对其定义和归一化常数。' },
    { title: '核对运行与湿热协议', user: '100 °C 连续光照 MPPT 和 85 °C / 85% RH 湿热测试，哪个更能说明器件耐久？', tab: 'retrieval',
      answer: '应分别评价，不能仅凭温度高低判断哪个结果更强。\n\n这份资料的运行测试是在 100 °C、N₂ 气氛、连续白光 LED 下进行 MPPT，关注工作状态的稳定性；湿热测试采用 85 °C、85% RH，考察另一组环境应力。资料说明器件已封装。[K2]\n\n两组结果应分别呈现，并注明封装、光照、气氛、工作点和终止条件。单组结果不能代替另一组，也不能直接外推户外寿命。' },
    { title: '辨别保持率与 T80', user: '如果一篇文章只说测试结束时保持率超过 80%，是不是就可以把结束时间写成 T80？', tab: 'retrieval',
      answer: '不能把结束时间直接写成已经测得的 T80。若完整曲线在观察窗口内始终没有降到约定基准的 80%，只能说“在该测试协议与观察窗口内尚未达到 T80”，并报告已观察的时长和保持率。\n\n还应核对归一化基准、是否发生先升后降，以及曲线是否曾跨过阈值。当前 SAM.xlsx 只有 F4/PCE 等汇总列，没有完整老化曲线，无法从这些列重建 T80。[K3]' },
    { title: '判断外推是否成立', user: '那能否只根据 F₄，把 100 °C 下的结果换算成室温运行一万小时？', tab: 'retrieval',
      answer: '当前依据不足以做这个换算。F₄ 中的温度项用于该指标的归一化，不是经过器件体系验证的完整寿命模型。[K1]\n\n外推需要多温度老化曲线、匹配的测试协议、失效机制一致性的依据和经验证的动力学参数。现有汇总数据缺少这些输入。[K3] 因此本次只解释指标和比较边界，不输出一万小时寿命承诺。' },
    { title: '回答资料不足时的结论', user: '如果我只有论文摘要里的 PCE 和 F₄，没有原始数据，现在可以得出什么结论？', tab: 'retrieval',
      answer: '可以记录论文报告的数值、指标定义和材料方向，用于检索与初筛；不能据此断定候选在你的工艺中一定更稳定，也不能把文献 PCE 当成你的器件预测。\n\n优先补充完整老化曲线、归一化基准、温度与时长、光照、气氛、封装、工作点和重复样品信息。缺少这些条件时，将结论保留为“待核对的文献线索”。[K1–K3]' },
    { title: '交付文献阅读清单', user: '请把这些要点整理成一份读论文时能直接使用的稳定性核对清单。', tab: 'retrieval',
      answer: '稳定性文献核对清单：\n1. 指标：保持率、T80 或 F₄？定义、基准与单位是否明确？[K1]\n2. 条件：温度、时间、光照、气氛、湿度、封装和工作点是否完整？[K2]\n3. 曲线：是否提供完整老化曲线？观察到阈值，还是仅报告了终点保持率？\n4. 可比性：候选和基线是否在同批次、同协议下测试？跨论文是否存在条件缺口？[K3]\n5. 外推：是否验证失效机制、动力学参数与外推范围？\n6. 结论：分别写清文献事实、比较线索和待验证判断。\n\n本次知识问答已完成，三条依据保留在检索节点，可继续核对原文。' }
  ].map((step, index) => ({ ...step, operations: [{ title: 'RAG · ' + step.title, chips: index === 0 ? ['检索稳定性因子定义与测试方法', '核对 SAM 数据中的条件缺口'] : ['按追问核对定义、协议与数据字段', '保留引用和推断边界'] }] }));
  function callsFor(steps, agents, cursor) {
    return agents.map((id) => {
      const completed = steps.slice(0, cursor).filter((step) => step.agent === id);
      return { id, state: completed.length ? 'done' : cursor >= 2 ? 'queued' : 'idle', messages: completed.flatMap((step) => [{ role: 'request', text: step.request }, { role: 'assistant', text: step.reply }]) };
    });
  }
  const complete = window.PVKCompleteCase;
  const cases = [
    { ...complete, id: 'stability', title: '100°C 稳定性优化', label: '器件设计与优化', agents: ['data', 'composition', 'interface'], tab: 'composition',
      completion: '完整设计演示已完成。可补充原始实验数据与待定的 Al₂O₃ 工艺参数，继续下一轮验证。' },
    { id: 'interface', title: 'NiOx / SAM 界面筛选', label: '界面材料筛选', agents: ['data', 'interface'], tab: 'interface', steps: interfaceSteps, plan: interfacePlan,
      workbench: interfaceWorkbench, calls: (cursor) => callsFor(interfaceSteps, ['data', 'interface'], cursor),
      completion: '界面筛选演示已完成。当前三组均待实验验证，可补充同条件数据后再评估候选。' },
    { id: 'knowledge', title: '稳定性指标与测试条件', label: '专业知识问答', agents: [], tab: 'retrieval', steps: knowledgeSteps, plan: knowledgePlan,
      workbench: (cursor) => ({ ...empty(), evidence: cursor ? knowledgeEvidence : [] }), calls: () => [],
      completion: '知识问答演示已完成。可在检索节点核对 F₄ 定义、测试协议与数据条件缺口。' }
  ];
  const get = (id = 'stability') => cases.find((item) => item.id === id) || cases[0];
  const forSession = (session) => get(session.caseStudy?.id || 'stability');
  const seed = (id, sessionId = id) => ({ id: sessionId, title: get(id).title, demo: true, caseStudy: { version: get(id).interactionVersion || 3, id, mode: 'live', cursor: 0 }, messages: [], layers: [], draft: '', files: [], tab: get(id).tab, workbenchVersion: 4 });
  function turn(id, index, text, references = []) {
    const script = get(id), step = script.steps[index], number = index + 1;
    return [
      { role: 'user', text: text || step.user, references, step: number, files: step.files || [] },
      { role: 'assistant', text: step.answer, stage: step.title, step: number, plan: Boolean(step.plan), caseId: id,
        ...(step.processKind ? { processKind: step.processKind } : {}),
        ...(step.plan && script.plan ? { workflow: script.plan } : {}), ...(step.workflow ? { workflow: step.workflow } : {}), ...(step.autonomous ? { autonomous: true } : {}), ...(step.operations ? { operations: step.operations } : {}) }
    ];
  }
  function history(id, sessionId = id) {
    const script = get(id), session = seed(id, sessionId);
    session.caseStudy.mode = 'history'; session.caseStudy.cursor = script.steps.length;
    session.messages = script.steps.flatMap((_, index) => turn(id, index));
    session.files = [...new Set(script.steps.flatMap((step) => step.files || []))].map((name) => ({ name, simulated: true }));
    session.layers = JSON.parse(JSON.stringify(script.structure || []));
    session.subagents = script.calls(script.steps.length);
    window.PVKLayerComposition?.seedHistory(session);
    return session;
  }
  window.PVKDemoCases = { cases, get, forSession, seed, turn, history };
})();
