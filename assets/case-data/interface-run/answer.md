

针对倒置（p‑i‑n）钙钛矿电池中 **NiOx/钙钛矿** 界面的长期稳定性，结合文献给出以下两种 SAM 界面设计方案、选择依据与验证方法。

---

## 方案一：NiOx/咔唑类 SAM 杂化空穴层（NiOx + MeO‑Ph 或 MeO‑2PACz）

**设计内容**  
在 NiOx 表面自组装一层咔唑基 SAM（如 MeO‑Ph 或 MeO‑2PACz），形成 **ITO/NiOx/SAM/Perovskite** 堆叠，SAM 作为 NiOx 与钙钛矿之间的分子缓冲层。

**选择依据**  
1. **双重缺陷钝化**：SAM 可同时钝化钙钛矿底部表面与 HSL/PVK 界面缺陷，降低非辐射复合 [9.pdf p.12]。  
2. **抑制界面氧化还原**：相比纯 NiOx，引入 MeO‑Ph 可“有效抑制 undesirable interfacial redox reactions”，这是 NiOx 基器件在长期运行中 Voc 衰减的关键诱因 [9.pdf p.12]。  
3. **能带对齐与空穴选择性**：SAM 增强吸附强度、促进 HSL/PVK 界面能带对齐，并提升空穴选择性 [9.pdf p.12]。  
4. **物理隔绝**：SAM 阻止钙钛矿与底层（ITO/NiOx）直接接触，减少化学侵蚀 [9.pdf p.12]。  
5. **实证稳定性**：文献统计显示 NiOx/SAM 体系在 ISOS‑L‑2 下表现突出，例如 2400 h/65 °C/MPPT 保持 96.1 %、3500 h/40 °C/MPPT 保持 100 % [7_SI.pdf p.2]，显著优于多数单纯 NiOx 或有机 HTL 方案。

---

## 方案二：NiOx 表面羟基化预处理 + 致密均匀 SAM 锚定

**设计内容**  
先对 NiOx 进行**溶液法羟基化刻蚀**（类比 ITO 的羟基化策略 [12.pdf p.4]），增加表面稳定—OH 密度与氧空位，再沉积 SAM（如 MeO‑2PACz），获得厚度约 5 nm、更致密均匀的单分子层。

**选择依据**  
1. **增强锚定质量**：更丰富的—OH 位点可形成新的化学键合模式，强化 SAM 分子锚定，避免传统 UV‑ozone/等离子体羟基化产生的弱吸附、不稳定—OH [12.pdf p.12]。  
2. **均匀性决定长期可靠性**：SAM 均匀性“particularly important to ensure uniform hole transport and isolate the upper and lower layers to prevent their direct contact” [12.pdf p.4]。局部锚定稀疏会形成 NiOx–钙钛矿直接接触点，成为漏电流通道与降解起始点。  
3. **载流子寿命提升**：致密均匀 SAM 使钙钛矿 TRPL 寿命显著延长（文献中从 610 ns 提升至 890 ns）[12.pdf p.4]，反映界面复合被有效抑制。  
4. **可放大性**：该策略已在 5 cm × 5 cm 基底上验证均匀性 [12.pdf p.4]，有利于后续批次一致性。

---

## 验证方法

| 验证维度 | 具体手段 | 关键判据 |
|---|---|---|
| **SAM 覆盖均匀性** | ToF‑SIMS 特征基团（如 PO₃⁻）二维 mapping；高分辨 XPS 多点原子比（P/Ni 或 N/Ni）mapping | 极差 Δ 小（如 Δ < 0.02），无明显裸露区 [12.pdf p.4] |
| **界面能级** | UPS、KPFM 功函数 mapping | SAM 修饰后 NiOx 功函数提升，与钙钛矿价带匹配 |
| **界面复合** | 稳态 PL / TRPL | 钙钛矿在 NiOx/SAM 上寿命显著高于纯 NiOx [12.pdf p.4] |
| **形貌与浸润性** | AFM（粗糙度）、水接触角 | 粗糙度降低、疏水性提升（利于阻挡水汽）[9.pdf p.12] |
| **化学稳定性** | XRD 原位监测老化相变；XPS 分析 Ni²⁺/Ni³⁺ 与界面元素扩散 | 抑制 Pb⁰ 生成与 NiOx 还原 |
| **器件长期稳定性** | ISOS 协议：ISOS‑L‑1/L‑2（光照、MPPT）、ISOS‑D‑2/D‑3（湿热 85 °C/85 % RH） | 目标：65 °C/MPPT 下 >2000 h 保持 >90 %；85 °C/RH85 % 下 >1000 h 保持 >90 % [7_SI.pdf p.2] |
| **统计可靠性** | ≥20 个器件的 Voc/Jsc/FF 分布 | 批次重复性高，迟滞可忽略 [9.pdf p.12] |
| **理论支撑** | DFT 计算 SAM 在 NiOx 表面的吸附模式与吸附能 | 确认化学吸附优于物理吸附，预测抗氧化还原能力 |

---

## 与当前器件堆叠的兼容性

两种方案均兼容标准 p‑i‑n 堆叠（ITO/NiOx/SAM/Perovskite/C₆₀‑SnO₂/Ag 等）。  
- **方案一**工艺最简单，仅需在 NiOx 上增加一步 SAM 溶液浸渍/旋涂，适合快速导入。  
- **方案二**增加 NiOx 表面预处理，但可进一步提升 SAM 质量与器件批次一致性。

若追求**极致长期稳定性**，建议采用 **方案二 + 咔唑类 SAM** 的组合：先羟基化 NiOx 获得高密度锚定位点，再自组装 MeO‑Ph/MeO‑2PACz，从而同时实现**致密覆盖、能带对齐与界面化学惰性**，最大限度抑制 NiOx/钙钛矿界面处的氧化还原反应与水分侵入。
