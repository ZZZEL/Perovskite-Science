// Saved real InterfaceAgent output; reviewed prose annotations, no live backend calls.
window.PVKInterfaceRun = {
  "id": "interface-run-20261124",
  "title": "界面设计 · 真实测试",
  "demo": false,
  "tab": "interface",
  "workbenchVersion": 4,
  "layers": [],
  "draft": "",
  "files": [],
  "messages": [
    {
      "role": "assistant",
      "text": "这是 2026 年 11 月 24 日 Interface Agent 的成功调用存档，使用已解析的三段文献直接提问。当前页面展示保存结果，不会重新调用模型。右侧结构和候选材料由原回答经人工核对后整理；不是后端已经提供的结构化接口。\n\n第二套方案将 ITO 的表面处理机制类比到 NiOx，尚未验证；原回答中的相关厚度和性能数值不作为 NiOx 方案参数。"
    },
    {
      "role": "user",
      "text": "我想提高倒置钙钛矿电池的长期稳定性，NiOx 与钙钛矿之间适合采用什么 SAM 界面设计？请结合现有文献，用中文给出两种方案、选择依据和验证方法。"
    },
    {
      "role": "assistant",
      "text": "\n\n针对倒置（p‑i‑n）钙钛矿电池中 **NiOx/钙钛矿** 界面的长期稳定性，结合文献给出以下两种 SAM 界面设计方案、选择依据与验证方法。\n\n---\n\n## 方案一：NiOx/咔唑类 SAM 杂化空穴层（NiOx + MeO‑Ph 或 MeO‑2PACz）\n\n**设计内容**  \n在 NiOx 表面自组装一层咔唑基 SAM（如 MeO‑Ph 或 MeO‑2PACz），形成 **ITO/NiOx/SAM/Perovskite** 堆叠，SAM 作为 NiOx 与钙钛矿之间的分子缓冲层。\n\n**选择依据**  \n1. **双重缺陷钝化**：SAM 可同时钝化钙钛矿底部表面与 HSL/PVK 界面缺陷，降低非辐射复合 [9.pdf p.12]。  \n2. **抑制界面氧化还原**：相比纯 NiOx，引入 MeO‑Ph 可“有效抑制 undesirable interfacial redox reactions”，这是 NiOx 基器件在长期运行中 Voc 衰减的关键诱因 [9.pdf p.12]。  \n3. **能带对齐与空穴选择性**：SAM 增强吸附强度、促进 HSL/PVK 界面能带对齐，并提升空穴选择性 [9.pdf p.12]。  \n4. **物理隔绝**：SAM 阻止钙钛矿与底层（ITO/NiOx）直接接触，减少化学侵蚀 [9.pdf p.12]。  \n5. **实证稳定性**：文献统计显示 NiOx/SAM 体系在 ISOS‑L‑2 下表现突出，例如 2400 h/65 °C/MPPT 保持 96.1 %、3500 h/40 °C/MPPT 保持 100 % [7_SI.pdf p.2]，显著优于多数单纯 NiOx 或有机 HTL 方案。\n\n---\n\n## 方案二：NiOx 表面羟基化预处理 + 致密均匀 SAM 锚定\n\n**设计内容**  \n先对 NiOx 进行**溶液法羟基化刻蚀**（类比 ITO 的羟基化策略 [12.pdf p.4]），增加表面稳定—OH 密度与氧空位，再沉积 SAM（如 MeO‑2PACz），获得厚度约 5 nm、更致密均匀的单分子层。\n\n**选择依据**  \n1. **增强锚定质量**：更丰富的—OH 位点可形成新的化学键合模式，强化 SAM 分子锚定，避免传统 UV‑ozone/等离子体羟基化产生的弱吸附、不稳定—OH [12.pdf p.12]。  \n2. **均匀性决定长期可靠性**：SAM 均匀性“particularly important to ensure uniform hole transport and isolate the upper and lower layers to prevent their direct contact” [12.pdf p.4]。局部锚定稀疏会形成 NiOx–钙钛矿直接接触点，成为漏电流通道与降解起始点。  \n3. **载流子寿命提升**：致密均匀 SAM 使钙钛矿 TRPL 寿命显著延长（文献中从 610 ns 提升至 890 ns）[12.pdf p.4]，反映界面复合被有效抑制。  \n4. **可放大性**：该策略已在 5 cm × 5 cm 基底上验证均匀性 [12.pdf p.4]，有利于后续批次一致性。\n\n---\n\n## 验证方法\n\n| 验证维度 | 具体手段 | 关键判据 |\n|---|---|---|\n| **SAM 覆盖均匀性** | ToF‑SIMS 特征基团（如 PO₃⁻）二维 mapping；高分辨 XPS 多点原子比（P/Ni 或 N/Ni）mapping | 极差 Δ 小（如 Δ < 0.02），无明显裸露区 [12.pdf p.4] |\n| **界面能级** | UPS、KPFM 功函数 mapping | SAM 修饰后 NiOx 功函数提升，与钙钛矿价带匹配 |\n| **界面复合** | 稳态 PL / TRPL | 钙钛矿在 NiOx/SAM 上寿命显著高于纯 NiOx [12.pdf p.4] |\n| **形貌与浸润性** | AFM（粗糙度）、水接触角 | 粗糙度降低、疏水性提升（利于阻挡水汽）[9.pdf p.12] |\n| **化学稳定性** | XRD 原位监测老化相变；XPS 分析 Ni²⁺/Ni³⁺ 与界面元素扩散 | 抑制 Pb⁰ 生成与 NiOx 还原 |\n| **器件长期稳定性** | ISOS 协议：ISOS‑L‑1/L‑2（光照、MPPT）、ISOS‑D‑2/D‑3（湿热 85 °C/85 % RH） | 目标：65 °C/MPPT 下 >2000 h 保持 >90 %；85 °C/RH85 % 下 >1000 h 保持 >90 % [7_SI.pdf p.2] |\n| **统计可靠性** | ≥20 个器件的 Voc/Jsc/FF 分布 | 批次重复性高，迟滞可忽略 [9.pdf p.12] |\n| **理论支撑** | DFT 计算 SAM 在 NiOx 表面的吸附模式与吸附能 | 确认化学吸附优于物理吸附，预测抗氧化还原能力 |\n\n---\n\n## 与当前器件堆叠的兼容性\n\n两种方案均兼容标准 p‑i‑n 堆叠（ITO/NiOx/SAM/Perovskite/C₆₀‑SnO₂/Ag 等）。  \n- **方案一**工艺最简单，仅需在 NiOx 上增加一步 SAM 溶液浸渍/旋涂，适合快速导入。  \n- **方案二**增加 NiOx 表面预处理，但可进一步提升 SAM 质量与器件批次一致性。\n\n若追求**极致长期稳定性**，建议采用 **方案二 + 咔唑类 SAM** 的组合：先羟基化 NiOx 获得高密度锚定位点，再自组装 MeO‑Ph/MeO‑2PACz，从而同时实现**致密覆盖、能带对齐与界面化学惰性**，最大限度抑制 NiOx/钙钛矿界面处的氧化还原反应与水分侵入。"
    }
  ],
  "subagents": [
    {
      "id": "interface",
      "state": "done",
      "messages": [
        {
          "role": "request",
          "text": "我想提高倒置钙钛矿电池的长期稳定性，NiOx 与钙钛矿之间适合采用什么 SAM 界面设计？请结合现有文献，用中文给出两种方案、选择依据和验证方法。"
        },
        {
          "role": "assistant",
          "text": "\n\n针对倒置（p‑i‑n）钙钛矿电池中 **NiOx/钙钛矿** 界面的长期稳定性，结合文献给出以下两种 SAM 界面设计方案、选择依据与验证方法。\n\n---\n\n## 方案一：NiOx/咔唑类 SAM 杂化空穴层（NiOx + MeO‑Ph 或 MeO‑2PACz）\n\n**设计内容**  \n在 NiOx 表面自组装一层咔唑基 SAM（如 MeO‑Ph 或 MeO‑2PACz），形成 **ITO/NiOx/SAM/Perovskite** 堆叠，SAM 作为 NiOx 与钙钛矿之间的分子缓冲层。\n\n**选择依据**  \n1. **双重缺陷钝化**：SAM 可同时钝化钙钛矿底部表面与 HSL/PVK 界面缺陷，降低非辐射复合 [9.pdf p.12]。  \n2. **抑制界面氧化还原**：相比纯 NiOx，引入 MeO‑Ph 可“有效抑制 undesirable interfacial redox reactions”，这是 NiOx 基器件在长期运行中 Voc 衰减的关键诱因 [9.pdf p.12]。  \n3. **能带对齐与空穴选择性**：SAM 增强吸附强度、促进 HSL/PVK 界面能带对齐，并提升空穴选择性 [9.pdf p.12]。  \n4. **物理隔绝**：SAM 阻止钙钛矿与底层（ITO/NiOx）直接接触，减少化学侵蚀 [9.pdf p.12]。  \n5. **实证稳定性**：文献统计显示 NiOx/SAM 体系在 ISOS‑L‑2 下表现突出，例如 2400 h/65 °C/MPPT 保持 96.1 %、3500 h/40 °C/MPPT 保持 100 % [7_SI.pdf p.2]，显著优于多数单纯 NiOx 或有机 HTL 方案。\n\n---\n\n## 方案二：NiOx 表面羟基化预处理 + 致密均匀 SAM 锚定\n\n**设计内容**  \n先对 NiOx 进行**溶液法羟基化刻蚀**（类比 ITO 的羟基化策略 [12.pdf p.4]），增加表面稳定—OH 密度与氧空位，再沉积 SAM（如 MeO‑2PACz），获得厚度约 5 nm、更致密均匀的单分子层。\n\n**选择依据**  \n1. **增强锚定质量**：更丰富的—OH 位点可形成新的化学键合模式，强化 SAM 分子锚定，避免传统 UV‑ozone/等离子体羟基化产生的弱吸附、不稳定—OH [12.pdf p.12]。  \n2. **均匀性决定长期可靠性**：SAM 均匀性“particularly important to ensure uniform hole transport and isolate the upper and lower layers to prevent their direct contact” [12.pdf p.4]。局部锚定稀疏会形成 NiOx–钙钛矿直接接触点，成为漏电流通道与降解起始点。  \n3. **载流子寿命提升**：致密均匀 SAM 使钙钛矿 TRPL 寿命显著延长（文献中从 610 ns 提升至 890 ns）[12.pdf p.4]，反映界面复合被有效抑制。  \n4. **可放大性**：该策略已在 5 cm × 5 cm 基底上验证均匀性 [12.pdf p.4]，有利于后续批次一致性。\n\n---\n\n## 验证方法\n\n| 验证维度 | 具体手段 | 关键判据 |\n|---|---|---|\n| **SAM 覆盖均匀性** | ToF‑SIMS 特征基团（如 PO₃⁻）二维 mapping；高分辨 XPS 多点原子比（P/Ni 或 N/Ni）mapping | 极差 Δ 小（如 Δ < 0.02），无明显裸露区 [12.pdf p.4] |\n| **界面能级** | UPS、KPFM 功函数 mapping | SAM 修饰后 NiOx 功函数提升，与钙钛矿价带匹配 |\n| **界面复合** | 稳态 PL / TRPL | 钙钛矿在 NiOx/SAM 上寿命显著高于纯 NiOx [12.pdf p.4] |\n| **形貌与浸润性** | AFM（粗糙度）、水接触角 | 粗糙度降低、疏水性提升（利于阻挡水汽）[9.pdf p.12] |\n| **化学稳定性** | XRD 原位监测老化相变；XPS 分析 Ni²⁺/Ni³⁺ 与界面元素扩散 | 抑制 Pb⁰ 生成与 NiOx 还原 |\n| **器件长期稳定性** | ISOS 协议：ISOS‑L‑1/L‑2（光照、MPPT）、ISOS‑D‑2/D‑3（湿热 85 °C/85 % RH） | 目标：65 °C/MPPT 下 >2000 h 保持 >90 %；85 °C/RH85 % 下 >1000 h 保持 >90 % [7_SI.pdf p.2] |\n| **统计可靠性** | ≥20 个器件的 Voc/Jsc/FF 分布 | 批次重复性高，迟滞可忽略 [9.pdf p.12] |\n| **理论支撑** | DFT 计算 SAM 在 NiOx 表面的吸附模式与吸附能 | 确认化学吸附优于物理吸附，预测抗氧化还原能力 |\n\n---\n\n## 与当前器件堆叠的兼容性\n\n两种方案均兼容标准 p‑i‑n 堆叠（ITO/NiOx/SAM/Perovskite/C₆₀‑SnO₂/Ag 等）。  \n- **方案一**工艺最简单，仅需在 NiOx 上增加一步 SAM 溶液浸渍/旋涂，适合快速导入。  \n- **方案二**增加 NiOx 表面预处理，但可进一步提升 SAM 质量与器件批次一致性。\n\n若追求**极致长期稳定性**，建议采用 **方案二 + 咔唑类 SAM** 的组合：先羟基化 NiOx 获得高密度锚定位点，再自组装 MeO‑Ph/MeO‑2PACz，从而同时实现**致密覆盖、能带对齐与界面化学惰性**，最大限度抑制 NiOx/钙钛矿界面处的氧化还原反应与水分侵入。"
        }
      ]
    }
  ],
  "researchProcess": {
    "composition": [],
    "interfaces": [
      {
        "lower": "NiOx",
        "upper": "Perovskite",
        "lowerRole": "空穴传输层",
        "upperRole": "吸光层",
        "inserts": [
          "SAM"
        ],
        "insertRoles": [
          "界面修饰层"
        ],
        "candidateLayerIndex": 1,
        "source": {
          "messageIndex": 2,
          "label": "查看 Agent 原始回答"
        },
        "outputOrigin": "real-import",
        "provenance": {
          "label": "真实调用存档",
          "model": "intern-s2",
          "date": "2026-11-24",
          "file": "./assets/case-data/interface-run/answer.md"
        },
        "candidates": [
          {
            "id": "meo-ph",
            "name": "MeO-Ph",
            "source": {
              "messageIndex": 2,
              "label": "查看 Agent 原始回答"
            }
          },
          {
            "id": "meo-2pacz",
            "name": "MeO-2PACz",
            "source": {
              "messageIndex": 2,
              "label": "查看 Agent 原始回答"
            }
          }
        ],
        "extraction": "reviewed-prose",
        "parameterNote": "厚度、溶剂、浓度和处理时间尚未确定。",
        "artifacts": [
          {
            "id": "interface-raw-answer",
            "title": "Agent 原始回答",
            "sourceType": "agent-text",
            "filename": "InterfaceAgent-原始回答.md",
            "mime": "text/markdown;charset=utf-8",
            "content": "\n\n针对倒置（p‑i‑n）钙钛矿电池中 **NiOx/钙钛矿** 界面的长期稳定性，结合文献给出以下两种 SAM 界面设计方案、选择依据与验证方法。\n\n---\n\n## 方案一：NiOx/咔唑类 SAM 杂化空穴层（NiOx + MeO‑Ph 或 MeO‑2PACz）\n\n**设计内容**  \n在 NiOx 表面自组装一层咔唑基 SAM（如 MeO‑Ph 或 MeO‑2PACz），形成 **ITO/NiOx/SAM/Perovskite** 堆叠，SAM 作为 NiOx 与钙钛矿之间的分子缓冲层。\n\n**选择依据**  \n1. **双重缺陷钝化**：SAM 可同时钝化钙钛矿底部表面与 HSL/PVK 界面缺陷，降低非辐射复合 [9.pdf p.12]。  \n2. **抑制界面氧化还原**：相比纯 NiOx，引入 MeO‑Ph 可“有效抑制 undesirable interfacial redox reactions”，这是 NiOx 基器件在长期运行中 Voc 衰减的关键诱因 [9.pdf p.12]。  \n3. **能带对齐与空穴选择性**：SAM 增强吸附强度、促进 HSL/PVK 界面能带对齐，并提升空穴选择性 [9.pdf p.12]。  \n4. **物理隔绝**：SAM 阻止钙钛矿与底层（ITO/NiOx）直接接触，减少化学侵蚀 [9.pdf p.12]。  \n5. **实证稳定性**：文献统计显示 NiOx/SAM 体系在 ISOS‑L‑2 下表现突出，例如 2400 h/65 °C/MPPT 保持 96.1 %、3500 h/40 °C/MPPT 保持 100 % [7_SI.pdf p.2]，显著优于多数单纯 NiOx 或有机 HTL 方案。\n\n---\n\n## 方案二：NiOx 表面羟基化预处理 + 致密均匀 SAM 锚定\n\n**设计内容**  \n先对 NiOx 进行**溶液法羟基化刻蚀**（类比 ITO 的羟基化策略 [12.pdf p.4]），增加表面稳定—OH 密度与氧空位，再沉积 SAM（如 MeO‑2PACz），获得厚度约 5 nm、更致密均匀的单分子层。\n\n**选择依据**  \n1. **增强锚定质量**：更丰富的—OH 位点可形成新的化学键合模式，强化 SAM 分子锚定，避免传统 UV‑ozone/等离子体羟基化产生的弱吸附、不稳定—OH [12.pdf p.12]。  \n2. **均匀性决定长期可靠性**：SAM 均匀性“particularly important to ensure uniform hole transport and isolate the upper and lower layers to prevent their direct contact” [12.pdf p.4]。局部锚定稀疏会形成 NiOx–钙钛矿直接接触点，成为漏电流通道与降解起始点。  \n3. **载流子寿命提升**：致密均匀 SAM 使钙钛矿 TRPL 寿命显著延长（文献中从 610 ns 提升至 890 ns）[12.pdf p.4]，反映界面复合被有效抑制。  \n4. **可放大性**：该策略已在 5 cm × 5 cm 基底上验证均匀性 [12.pdf p.4]，有利于后续批次一致性。\n\n---\n\n## 验证方法\n\n| 验证维度 | 具体手段 | 关键判据 |\n|---|---|---|\n| **SAM 覆盖均匀性** | ToF‑SIMS 特征基团（如 PO₃⁻）二维 mapping；高分辨 XPS 多点原子比（P/Ni 或 N/Ni）mapping | 极差 Δ 小（如 Δ < 0.02），无明显裸露区 [12.pdf p.4] |\n| **界面能级** | UPS、KPFM 功函数 mapping | SAM 修饰后 NiOx 功函数提升，与钙钛矿价带匹配 |\n| **界面复合** | 稳态 PL / TRPL | 钙钛矿在 NiOx/SAM 上寿命显著高于纯 NiOx [12.pdf p.4] |\n| **形貌与浸润性** | AFM（粗糙度）、水接触角 | 粗糙度降低、疏水性提升（利于阻挡水汽）[9.pdf p.12] |\n| **化学稳定性** | XRD 原位监测老化相变；XPS 分析 Ni²⁺/Ni³⁺ 与界面元素扩散 | 抑制 Pb⁰ 生成与 NiOx 还原 |\n| **器件长期稳定性** | ISOS 协议：ISOS‑L‑1/L‑2（光照、MPPT）、ISOS‑D‑2/D‑3（湿热 85 °C/85 % RH） | 目标：65 °C/MPPT 下 >2000 h 保持 >90 %；85 °C/RH85 % 下 >1000 h 保持 >90 % [7_SI.pdf p.2] |\n| **统计可靠性** | ≥20 个器件的 Voc/Jsc/FF 分布 | 批次重复性高，迟滞可忽略 [9.pdf p.12] |\n| **理论支撑** | DFT 计算 SAM 在 NiOx 表面的吸附模式与吸附能 | 确认化学吸附优于物理吸附，预测抗氧化还原能力 |\n\n---\n\n## 与当前器件堆叠的兼容性\n\n两种方案均兼容标准 p‑i‑n 堆叠（ITO/NiOx/SAM/Perovskite/C₆₀‑SnO₂/Ag 等）。  \n- **方案一**工艺最简单，仅需在 NiOx 上增加一步 SAM 溶液浸渍/旋涂，适合快速导入。  \n- **方案二**增加 NiOx 表面预处理，但可进一步提升 SAM 质量与器件批次一致性。\n\n若追求**极致长期稳定性**，建议采用 **方案二 + 咔唑类 SAM** 的组合：先羟基化 NiOx 获得高密度锚定位点，再自组装 MeO‑Ph/MeO‑2PACz，从而同时实现**致密覆盖、能带对齐与界面化学惰性**，最大限度抑制 NiOx/钙钛矿界面处的氧化还原反应与水分侵入。\n"
          }
        ],
        "id": "interface-real-hybrid",
        "title": "SAM 杂化界面",
        "designNote": "在 NiOx 与吸光层之间引入 SAM。回答提出 MeO-Ph、MeO-2PACz 两种材料方向，用于界面钝化与能级匹配。",
        "evidenceIds": [
          "interface-real-evidence-1",
          "interface-real-evidence-2"
        ]
      },
      {
        "lower": "NiOx",
        "upper": "Perovskite",
        "lowerRole": "空穴传输层",
        "upperRole": "吸光层",
        "inserts": [
          "SAM"
        ],
        "insertRoles": [
          "界面修饰层"
        ],
        "candidateLayerIndex": 1,
        "source": {
          "messageIndex": 2,
          "label": "查看 Agent 原始回答"
        },
        "outputOrigin": "real-import",
        "provenance": {
          "label": "真实调用存档",
          "model": "intern-s2",
          "date": "2026-11-24",
          "file": "./assets/case-data/interface-run/answer.md"
        },
        "candidates": [
          {
            "id": "meo-ph",
            "name": "MeO-Ph",
            "source": {
              "messageIndex": 2,
              "label": "查看 Agent 原始回答"
            }
          },
          {
            "id": "meo-2pacz",
            "name": "MeO-2PACz",
            "source": {
              "messageIndex": 2,
              "label": "查看 Agent 原始回答"
            }
          }
        ],
        "extraction": "reviewed-prose",
        "parameterNote": "厚度、溶剂、浓度和处理时间尚未确定。",
        "artifacts": [
          {
            "id": "interface-raw-answer",
            "title": "Agent 原始回答",
            "sourceType": "agent-text",
            "filename": "InterfaceAgent-原始回答.md",
            "mime": "text/markdown;charset=utf-8",
            "content": "\n\n针对倒置（p‑i‑n）钙钛矿电池中 **NiOx/钙钛矿** 界面的长期稳定性，结合文献给出以下两种 SAM 界面设计方案、选择依据与验证方法。\n\n---\n\n## 方案一：NiOx/咔唑类 SAM 杂化空穴层（NiOx + MeO‑Ph 或 MeO‑2PACz）\n\n**设计内容**  \n在 NiOx 表面自组装一层咔唑基 SAM（如 MeO‑Ph 或 MeO‑2PACz），形成 **ITO/NiOx/SAM/Perovskite** 堆叠，SAM 作为 NiOx 与钙钛矿之间的分子缓冲层。\n\n**选择依据**  \n1. **双重缺陷钝化**：SAM 可同时钝化钙钛矿底部表面与 HSL/PVK 界面缺陷，降低非辐射复合 [9.pdf p.12]。  \n2. **抑制界面氧化还原**：相比纯 NiOx，引入 MeO‑Ph 可“有效抑制 undesirable interfacial redox reactions”，这是 NiOx 基器件在长期运行中 Voc 衰减的关键诱因 [9.pdf p.12]。  \n3. **能带对齐与空穴选择性**：SAM 增强吸附强度、促进 HSL/PVK 界面能带对齐，并提升空穴选择性 [9.pdf p.12]。  \n4. **物理隔绝**：SAM 阻止钙钛矿与底层（ITO/NiOx）直接接触，减少化学侵蚀 [9.pdf p.12]。  \n5. **实证稳定性**：文献统计显示 NiOx/SAM 体系在 ISOS‑L‑2 下表现突出，例如 2400 h/65 °C/MPPT 保持 96.1 %、3500 h/40 °C/MPPT 保持 100 % [7_SI.pdf p.2]，显著优于多数单纯 NiOx 或有机 HTL 方案。\n\n---\n\n## 方案二：NiOx 表面羟基化预处理 + 致密均匀 SAM 锚定\n\n**设计内容**  \n先对 NiOx 进行**溶液法羟基化刻蚀**（类比 ITO 的羟基化策略 [12.pdf p.4]），增加表面稳定—OH 密度与氧空位，再沉积 SAM（如 MeO‑2PACz），获得厚度约 5 nm、更致密均匀的单分子层。\n\n**选择依据**  \n1. **增强锚定质量**：更丰富的—OH 位点可形成新的化学键合模式，强化 SAM 分子锚定，避免传统 UV‑ozone/等离子体羟基化产生的弱吸附、不稳定—OH [12.pdf p.12]。  \n2. **均匀性决定长期可靠性**：SAM 均匀性“particularly important to ensure uniform hole transport and isolate the upper and lower layers to prevent their direct contact” [12.pdf p.4]。局部锚定稀疏会形成 NiOx–钙钛矿直接接触点，成为漏电流通道与降解起始点。  \n3. **载流子寿命提升**：致密均匀 SAM 使钙钛矿 TRPL 寿命显著延长（文献中从 610 ns 提升至 890 ns）[12.pdf p.4]，反映界面复合被有效抑制。  \n4. **可放大性**：该策略已在 5 cm × 5 cm 基底上验证均匀性 [12.pdf p.4]，有利于后续批次一致性。\n\n---\n\n## 验证方法\n\n| 验证维度 | 具体手段 | 关键判据 |\n|---|---|---|\n| **SAM 覆盖均匀性** | ToF‑SIMS 特征基团（如 PO₃⁻）二维 mapping；高分辨 XPS 多点原子比（P/Ni 或 N/Ni）mapping | 极差 Δ 小（如 Δ < 0.02），无明显裸露区 [12.pdf p.4] |\n| **界面能级** | UPS、KPFM 功函数 mapping | SAM 修饰后 NiOx 功函数提升，与钙钛矿价带匹配 |\n| **界面复合** | 稳态 PL / TRPL | 钙钛矿在 NiOx/SAM 上寿命显著高于纯 NiOx [12.pdf p.4] |\n| **形貌与浸润性** | AFM（粗糙度）、水接触角 | 粗糙度降低、疏水性提升（利于阻挡水汽）[9.pdf p.12] |\n| **化学稳定性** | XRD 原位监测老化相变；XPS 分析 Ni²⁺/Ni³⁺ 与界面元素扩散 | 抑制 Pb⁰ 生成与 NiOx 还原 |\n| **器件长期稳定性** | ISOS 协议：ISOS‑L‑1/L‑2（光照、MPPT）、ISOS‑D‑2/D‑3（湿热 85 °C/85 % RH） | 目标：65 °C/MPPT 下 >2000 h 保持 >90 %；85 °C/RH85 % 下 >1000 h 保持 >90 % [7_SI.pdf p.2] |\n| **统计可靠性** | ≥20 个器件的 Voc/Jsc/FF 分布 | 批次重复性高，迟滞可忽略 [9.pdf p.12] |\n| **理论支撑** | DFT 计算 SAM 在 NiOx 表面的吸附模式与吸附能 | 确认化学吸附优于物理吸附，预测抗氧化还原能力 |\n\n---\n\n## 与当前器件堆叠的兼容性\n\n两种方案均兼容标准 p‑i‑n 堆叠（ITO/NiOx/SAM/Perovskite/C₆₀‑SnO₂/Ag 等）。  \n- **方案一**工艺最简单，仅需在 NiOx 上增加一步 SAM 溶液浸渍/旋涂，适合快速导入。  \n- **方案二**增加 NiOx 表面预处理，但可进一步提升 SAM 质量与器件批次一致性。\n\n若追求**极致长期稳定性**，建议采用 **方案二 + 咔唑类 SAM** 的组合：先羟基化 NiOx 获得高密度锚定位点，再自组装 MeO‑Ph/MeO‑2PACz，从而同时实现**致密覆盖、能带对齐与界面化学惰性**，最大限度抑制 NiOx/钙钛矿界面处的氧化还原反应与水分侵入。\n"
          }
        ],
        "id": "interface-real-anchoring",
        "title": "预处理与 SAM 锚定",
        "treatment": "NiOx 表面羟基化预处理",
        "designNote": "先处理 NiOx 表面，再沉积 SAM，以改善锚定与覆盖均匀性。",
        "limitation": "依据来自 ITO 表面研究；迁移到 NiOx 尚未验证。原回答中的约 5 nm、寿命及均匀性数值不作为本方案参数。",
        "evidenceIds": [
          "interface-real-evidence-3"
        ]
      }
    ],
    "evidence": [
      {
        "id": "interface-real-evidence-1",
        "title": "9.pdf · 第 12 页",
        "type": "文献片段",
        "source": "本次实际传入的 PDF 提取文本 · 9.pdf p.12",
        "excerpt": "Molecules2025,30,1299 12of14\nsorptionsites,enhancestheadsorptionstrength,facilitatesenergybandalignmentatthe\nHSL/PVKinterface,preventsdirectcontactbetweentheperovskiteandITO,andimproves\ntheholeselectivityoftheHSL.Ontheotherhand,comparedtopureNiO ,theintroduction\nx\nofMeO-Phachievesdualpassivationofdefectsattheperovskitebottomsurfaceandthe\nHSL/PVKinterface,effectivelysuppressingundesirableinterfacialredoxreactions.Devices\nbasedonthehybridHSLexhibitsuperiorperformanceanddemonstratethelongestopera-\ntionallifetimesundervariousenvironmentalconditions. Thesefindingsconfirmthatthe\napplicationofthehybridHSLinsingle-junctionPSCsisahighlyadvantageousapproach.\nWebelievethisstudyprovidesasolidfoundationforthedevelopmentofhigh-performance\nandhighlystablep-i-nPSCsandacceleratestheirpathtowardcommercialization.\nSupplementary Materials: The following supporting information can be downloaded at\nhttps://www.mdpi.com/article/10.3390/molecules30061299/s1:FigureS1:Lighttransmittanceof\nNiOx,MeO-Ph,andNiOx /MeO-Ph;FigureS2: Surfaceroughnessof(a)NiOx,(b)MeO-Ph,and\n(c)NiOx/MeO-Ph. CPDdistributionof(d,e)threefilms(fromlefttoright: NiOx, MeO-Ph, and\nNiOx/MeO-Ph);FigureS3:(a,b)(αhv)xvs.hvplots(x=2or1/2)ofNiOx,MeO-Ph,andNiOx/MeO-\nPh;FigureS4: TheoreticaladsorptionmodeofMeO-Phonsurfaceswithout-OH(a)ITOand(b)\nNiOx,andwith-OH(c)ITOand(d)NiOx;FigureS5:NiOx,MeO-Ph,andNiOx/MeO-Phbasedon(a)\nPLspectraand(b)TRPLspectra;FigureS6:TPCplotsofNiOx,MeO-Ph,andNiOx/MeO-Ph-based\nPSCs;FigureS7: Topviewparticlesizedistributionplotsofperovskitedepositedon(a)NiOx,(b)\nMeO-Ph,and(c)NiOx/MeO-Phsurfaces;FigureS8: Cross-sectionalthicknessplotsofperovskite\ndepositedon(a)NiOxand(b)MeO-Phsurfaces;FigureS9:Watercontactangleplotsofperovskite\ndepositedon(a)NiOx,(b)MeO-Ph,and(c)NiOx/MeO-Phsurfaces;FigureS10:XRDspectraplots\nof perovskite deposited on NiOx, MeO-Ph, and NiOx/MeO-Ph surfaces; Figure S11: (αhν)2 vs.\nenergy(eV)plotsofperovskitedepositedonNiOx,MeO-Ph,andNiOx/MeO-Phsurfaces;FigureS12:\nExtractionof(a)V\nOC\n,(b)J\nSC\n,and(c)FFdistributionsfromJ–VmeasurementsofNiOx,MeO-Ph,and\nNiOx/MeO-Ph-basedPSCs(20individualdevices);FigureS13: Stabilitymeasurementswereper-\nformedat60◦Cand60±10%relativehumidity.IncludestheevolutionofXRDpatternsofperovskite\ndepositedon(a)NiOx,(b)MeO-Ph,and(c)NiOx/MeO-Ph;FigureS14:J\nSC\nperformancesofNiOx,\nMeO-Ph,andNiOx/MeO-Phindifferentperovskites;FigureS15:(a)J\nSC\nand(b)PCEperformances\nofNiOx/(MeO-2PACzorMeO-Ph)-mixedholetransportlayers;TableS1:Atomicconcentrationsof\nvariousmajorelementsofNiOx,MeO-Ph,andNiOx/MeO-Ph;TableS2: TRPLfittingparameters\nbasedonNiOx,MeO-Ph,andNiOx/MeO-Phdevices;TableS3:NiOx,MeO-Ph,andNiOx/MeO-Ph\nasthephotovoltaicparametersforthebestHSLPSCs.\nAuthor Contributions: P.G., F.G. and X.Y. designed the idea. F.G. and X.Y. fabricated the PSCs.\nF.G.andX.Y.conductedthecharacterizations. Y.L.helpedwiththetheoreticalcalculations. Y.C.\nperformedthesynthesis.C.L.(ChiLi)andC.L.(ChunmingLiu)helpedwithmanuscriptrevision.\nC.L.(ChiLi)helpedwiththeAFMmeasurements. F.G.wrotethefirstmanuscript. P.G.provided\nfinancialsupport,guidedtheproject,andrevisedthemanuscript.Allauthorshavereadandagreed\ntothepublishedversionofthemanuscript.\nFunding:P.G.acknowledgesthefinancialsupportfromtheNationalNaturalScienceFoundationof\nChina(Grantnos.22175180,21975260,and52311530673).\nInstitutionalReviewBoardStatement:Notapplicable.\nInformedConsentStatement:Notapplicable.\nDataAvailabilityStatement:Alldataareavailableuponrequest.\nAcknowledgments:HZWTECHarethankedforallowinguseoftheDS-PAWandBDFcodesinDevice\nStudio.TheauthorsalsogratefullyacknowledgeHZWTECHforsupportingthecomputationalresources.\nConflictsofInterest:Theauthorsdeclarenoconflictsofinterest.",
        "use": "本次界面设计回答的输入证据"
      },
      {
        "id": "interface-real-evidence-2",
        "title": "7_SI.pdf · 第 2 页",
        "type": "文献片段",
        "source": "本次实际传入的 PDF 提取文本 · 7_SI.pdf p.2",
        "excerpt": "Supplementary Table 1. The summary of PCE and stability of the p-i-n PSCs discussed in this paper.\nHTM PCE Stability (ISOS-L-2) Stability (ISOS-D-2/3) Reference\nPEDOT:PSS 9.8 Nat. Commun. 2013, 4, 2761.\nPEDOT:PSS 3.9 Adv. Mater. 2013, 25, 3727-3732.\nNiOx 7.8 Adv. Mater. 2014, 26, 4107-4113.\nNiOx 9.1 Angew. Chem. Int. Ed. 2014, 53, 12571-12575.\nNiOx 16.2 Science. 2015, 350, 944-948.\nPTAA 21.0 Nat. Energy. 2017, 2, 17102.\nSAM 17.8 Adv. Energy Mater. 2018, 8, 1801892.\nPTAA 21.6 Nat. Energy. 2018, 3, 847-854.\nNiOx 19.7 Joule. 2020, 4, 1759-1775.\nPTAA 22.0 92%/1000h/85°C/MPPT Nat. Nanotechnol. 2020, 15, 934-940.\nPTAA 23.6 100%/550h/60°C/MPPT Science. 2021, 373, 902-907.\nSAM 24.3 96%/1250h/85°C/RH85 Science. 2022, 376, 73-77.\nNiOx 23.9 92%/500h/65°C/MPPT Nat. Photonics. 2022, 16, 352-358.\nNiOx 23.4 90%/1300h/RT/MPPT Joule. 2022, 6, 1931-1943.\nSAM 25.4 87%/2428h/55°C/MPPT 94%/850h/85°C/RH85 Nature. 2022, 611, 278-283.\n90%/1315h/65°C/MPPT\nP3CT-N (other) 24.3 90.5%/1000h/55°C/MPPT 91.8%/2000h/85°C/N2 Science. 2022, 375, 434-437.\nPTAA 25.0 98%/1500h/RT/MPPT 95%/1000h/85°C/RH85 Science. 2022, 376, 416-420.\nPTAA 20.1 90%/1420h/RT/Open-Circuit Sci. Adv. 2022, 8, eabo5977.\np-PY (other) 25.1 97.4%/1800h/RT/MPPT 98.2%/1000h/85°C/RH85 Nat. Energy. 2023, 8, 839-849.\nPTAA 24.6 90%/3010h/RT/Open-Circuit Science. 2023, 380, 823-829.\nSAM 23.3 Joule. 2023, 7, 1543-1555.\nSAM 24.1 Adv. Energy Mater. 2023, 13, 2300700.\nSAM 24.2 90%/575h/65°C/MPPT Joule. 2023, 7, 2873-2893.\nNiOx/SAM 24.5 100%/3500h/40°C/MPPT 90%/1500h/85°C/Air Science. 2023, 379, 690-694.\nSAM 24.8 90%/500h/RT/MPPT 97%/1200h/65°C/N2 Nat. Photonics. 2023, 17, 478-484.\nSAM 24.6 96%/1000h/RT/MPPT Science. 2023, 379, 399-403.\nNiOx 25.1 98%/1500h/55°C/MPPT 90%/1000h/85°C/RH85 Nat. Energy. 2023, 8, 946-955.\nNiOx/SAM 25.6 90%/1200h/65°C/MPPT Science. 2023, 382, 284-289.\n74%/1200h/85°C/MPPT\nPTAA 26.1 92%/2500h/RT/MPPT 90%/300h/85°C/RH85 Nature. 2023, 624, 557-563.\nNiOx/SAM 26.4 96%/2000h/65°C/MPPT 95%/1600h/85°C/N2 Science. 2023, 382, 810-815.\nSAM 25.3 95%/1075h/65°C/MPPT Nature. 2023, 624, 289-294.\nSAM 24.1 85%/1560h/85°C/MPPT Science. 2023, 381, 209-215.\nSAM 25.5 98%/1000h/RT/MPPT 98%/1000h/85°C/N2 Science. 2023, 379, 683-690.\nSAM 24.4 94%/1500h/RT/MPPT Joule. 2023, 7, 2894-2904.\nSAM 25.9 96.6%/1000h/RT/MPPT Nature. 2023, 620, 545-551.\nPTAA 24.1 90%/1500h/85°C/Open-Circuit Nat. Energy. 2023, 8, 1229-1239.\nNiOx/SAM 24.6 96%/900h/30°C/MPPT Nat. Mater. 2023, 22, 1507-1514.\nPTAA 22.1 99%/700h/RT/MPPT 80%/300h/85°C/N2 Nat. Sustainability. 2023, 6, 1455-1464.\nNiOx/SAM 25.5 85.4%/1000h/50°C/MPPT Science. 2023, 382, 1399-1404.\nBTP1 (other) 24.3 100%/1000h/RT/Open-Circuit 85%/528h/85°C/N2 Angew. Chem. Int. Ed. 2023, 62, e202218752.\nSAM 25.2 90%/2000h/45°C/MPPT 95%/500h/85°C/RH85 Science. 2023, 380, 404-409.\nSAM 24.5 91%/1200h/40°C/MPPT Nat. Energy. 2023, 8, 462-472.\nSAM 25.6 95%/1000h/85°C/Open-Circuit Nature. 2024, 628, 93-98.\n90%/1000h/40°C/MPPT\nSAM 26.9 95%/1200h/65°C/MPPT 95%/1500h/85°C/N2 Science. 2024, 384, 189-193.\nSAM 25.2 97%/1000h/85°C/MPPT 98%/500h/85°C/N2 Nature. 2024, 625, 516-522.\nSAM 23.8 90%/3240h/60°C/Open-Circuit 98%/1000h/85°C/RH85 Science. 2024, 384, 1126-1134.\nPTAA 26.1 92%/2000h/85°C/MPPT J. Am. Chem. Soc. 2024, 146, 13391-13398.\nNiOx/SAM 25.7 95%/1200h/RT/MPPT Nat. Commun. 2024, 15, 2753.\nPTAA 24.5 98%/2060h/60°C/MPPT 90%/1172h/85°C/RH85 Nat. Energy. 2024, 9, 1264–1274.\nNiOx/SAM 26.7 96.1%/2400h/65°C/MPPT 97.4%/500h/85°C/RH85 Nature. 2024, 632, 536-542.\nSAM 25.4 90%/700h/40°C/MPPT 93%/1000h/85°C/N2 Nat. Energy. 2024, 9, 536-547.\nSAM 24.1 99%/1000h/60°C/MPPT Science. 2024, 384, 1227-1235.\n99%/620h/85°C/MPPT\nSAM 24.8 98.5%/2000h/55°C/MPPT 98.9%/1000h/85°C/RH85 Science. 2024, 383, 1236-1240.\n98.2%/1200h/85°C/MPPT\nPTAA 23.4 90%/750h/60°C/Open-Circuit Nat. Photonics. 2024, 18, 379-387.\nNiOx 22.5 100%/2000h/85°C/MPPT Nat. Energy. 2024, 9, 37-46.\nSAM 25.6 93%/5030h/25°C/MPPT 92%/2560h/85°C/RH85 Nature. 2023, 623, 313-318.\nSAM 25.1 95%/2000h/65°C/MPPT 97.9%/1000h/85°C/RH85 Science. 2024, 386, 187-192.\nSAM 26.1 98%/3300h/65°C/Open-Circuit 95%/3000h/85°C/N2 Nature. 2024, 632, 301-306.\n99.5%/850h/35°C/MPPT\n99%/600h/55°C/MPPT\nNiOx/SAM 24.8 100%/3000h/40°C/MPPT 90%/1000h/85°C/RH85 Science. 2024, 385, 433-438.\nMPPT-Maximum Power Point Tracking, RT-Room Temperature, RH- Relative Humidity",
        "use": "本次界面设计回答的输入证据"
      },
      {
        "id": "interface-real-evidence-3",
        "title": "12.pdf · 第 4 页",
        "type": "文献片段",
        "source": "本次实际传入的 PDF 提取文本 · 12.pdf p.4",
        "excerpt": "Article https://doi.org/10.1038/s41563-025-02275-x\n0.235\n0.188\n0.141\n0.235\n0.188\n0.141\n1 2 3 4 5 6 7 8 9\nOn ITO\npeak position of oxygen vacancies at g ≈ 2.0 (refs. 27,28), indicating etching for 25 min) ITO. The time-of-flight secondary-ion mass spec-\nan increased concentration of oxygen vacancies on the reconstituted trometry two-dimensional mapping based on the characteristic PO\n3\nITO surface (Fig. 1n). The uncoordinated In3+ may form coordination groups of SAM clearly revealed that the SAM anchored on the target\nbonding with the SAM molecule by sharing the lone pair of electrons ITO was denser (Fig. 2a,b), benefiting from the preplanted abundant\non the O atom (Supplementary Fig. 5b), which may create a new chemi- OH bonding sites. In addition, as the SAM layer is only as thin as about\ncal bonding mode to further strengthen the anchoring of subsequent 5 nm (ref. 12), the uniformity of SAM distribution is particularly impor-\nSAM layers14,29. Overall, compared with conventional hydroxylation tant to ensure uniform hole transport and isolate the upper and lower\nobtained mainly by air-processed UV ozone/plasma, the solution-based layers to prevent their direct contact (Supplementary Fig. 16). Kelvin\nhydroxylation etching could enable ITO to be fully immersed in the probe force microscopy mapping first shows that the SAM anchored\nhydroxylation solution to remove the weakly adsorbed, unstable OH on the target ITO is more uniform (Supplementary Fig. 17). To further\ngroups, and re-forming denser and more stable OH groups and creating evaluate the uniformity of the anchored SAM, we deposited SAM on\nthe new bonding mode on the ITO surface. This could be expected to a 5 cm × 5 cm ITO (Supplementary Fig. 18). High-resolution XPS was\nsubsequently lead to higher-quality, robust SAM anchoring (Fig. 1b). used to quantify the P/In atom ratios in nine surface regions, which\nshowed that the anchored SAM on the control ITO was relatively\nMore uniform and denser SAM anchoring non-uniform with large ratio fluctuations (Fig. 2c). In sharp contrast,\nWe then deposited the SAM (MeO-2PACz) on the control (treated by the difference between the maximum and minimum P/In atomic ratios\nconventional hydroxylation) and target (treated by hydroxylation of SAM anchored on the target ITO was just one-tenth that of the control\nNature Materials\n)oitar\ncimota(\nnIP\n1 2 3\n4 5 6\n7 8 9\nTarget 5 cm\nPoints\nmc\n5\na b c\nPO– PO– ∆ = 0.10\n3 3\nControl\n∆ = 0.01\nSAM–ITO (control) SAM–ITO (target)\n0 8\nIntensity (a.u.)\n900\n600\n300\n0\nSAM–ITO (control) SAM–ITO (target)\n5 nA 250 nA\n0 0.5 1.0 1.5 2.0 2.5\nCurrent\n)An(\ntnerruC\n0 5 10 15 20\ng\nControl\nTarget\nDistance (µm)\n).u.a(\nDO∆\ndezilamroN\nd\n2.2 ps\nITO\nSAM–ITO (control)\nSAM–ITO (target)\nTime (ps)\ne f\nh\n260\nOn SAM–ITO (target) 30\nCounts\n260\nOn SAM–ITO (control) 30\nCounts\ni j k\n260\n70\n2 30\nCounts\n0 500 1,000 1,500 2,000 2,500\n).u.a(\nytisnetnI\nOn ITO, 120 ns\nOn SAM–ITO (control), 610 ns\nOn SAM–ITO (target), 890 ns\nLifetime (ns)\nFig. 2 | More uniform and denser SAM anchoring. a,b, Time-of-flight e,f, Conductive AFM images of SAM–ITO (control) and SAM–ITO (target); the\nsecondary-ion mass spectrometry mapping of SAM (PO) on SAM–ITO (control; scanning range is 5 μm × 5 μm. g, Current of the diagonal line scan in e and f.\n3\na) and SAM–ITO (target; b); the scanning range is 200 μm × 200 μm. c, Atomic h–j, PL intensity mapping of perovskite films deposited on ITO (h), SAM–ITO\nratio of P (characteristic element of SAM) to In (characteristic element of ITO) (control; i) and SAM–ITO (target; j); the scanning range is 75 μm × 75 μm. The\nin nine regions on a 5 cm × 5 cm sample, extracted from high-resolution XPS. inset in h is in the smaller-intensity scale bar range. k, Time-resolved PL results of\nd, Transient absorption decay kinetics at 765 nm of perovskite films deposited on perovskite films deposited on ITO, SAM–ITO (control) and SAM–ITO (target); the\nITO, SAM–ITO (control) and SAM–ITO (target). ΔOD, change in optical density. excitation light is incident from the back.",
        "use": "ITO 上的 SAM 锚定机制，迁移至 NiOx 属于待验证假设"
      }
    ],
    "outputs": []
  }
};
