# Composition Agent 单独测试结果

测试日期：2026 年 11 月 24 日（北京时间）。

## 结论

Composition Agent 的本地组分回归、指标计算、CSV 导出和绘图均完成。实际拟合耗时 0.902 秒（不含模块导入）。第二轮调用 Intern-S2 生成文字建议时，在本次 60 秒诊断时限内超时，未得到配方建议。

本次没有验证主 Agent 的自然语言解析、自动选模或多个 Agent 的完整调度，也不能据此认定整个 Composition 工作流已完全通过。

## 测试方式

- 直接实例化源码中的 `CompositionAgent`，通过原有 `MessageBus.ask()` 进行两轮调用。
- 输入：项目 `data/json/psc_data_literature.json`，50 条文献记录。
- 指定组分特征：Cs、FA、MA、Other；目标：F_4；指定模型：gaussian_process。
- 第一轮执行原有拟合逻辑；第二轮将第一轮的原始结果交回同一个 Composition Agent，使用原有摘要逻辑调用 Intern-S2。
- 独立进程中将模型请求设为 60 秒超时、零重试，以区别本地计算与接口等待。网页服务仍使用原来的超时设置。
- 使用独立输出目录和独立 device_plan.csv，测试未向网页会话注入数据或消息。

## 实际数值输出

| 项目 | 结果 |
| --- | --- |
| 原始记录 | 50 |
| 清洗后有效记录 | 15 |
| 训练 / 测试记录 | 12 / 3 |
| 最终特征 | Cs、MA、Other |
| 目标 | F_4 |
| 模型 | gaussian_process |
| 训练集 R² | 0.9960468350 |
| 训练集 MAE | 0.0158357552 |
| 测试集 R² | -1.0315060495 |
| 测试集 MAE | 0.3805915801 |
| 拟合耗时 | 0.902 秒 |
| 文字建议调用耗时 | 60.279 秒，超时 |

## 结果应如何理解

1. FA 在行归一化后作为主组分被现有程序移除，因此最终建模特征是 Cs、MA、Other。该步骤来自原有预处理规则。
2. 原有代码按组分近似去重，并在同组内保留 F_4 最高的一条；随后只保留剩余各特征均在 0 至 0.1 范围内的记录。50 条缩减为 15 条不是单纯的缺失值删除，也不代表其余记录无效。
3. 训练集拟合很好，但测试集 R² 为负，且测试集只有 3 条记录。本次结果不足以支持可靠的最佳组分比例推荐。
4. 拟合散点图混合展示全部 15 条记录的预测结果，并非独立测试集图；应结合单独的测试集指标判断效果。
5. 原始回归输出没有最佳配方搜索结果、具体卤素比例或 `best_composition` 字段。原始代码完成的是回归拟合和一维特征扫描。
6. 第二轮错误仅表明本次请求未在 60 秒内完成；不能据此断言密钥失效或模型服务完全断连。

## 图表

### 全样本拟合散点图

![全部 15 条记录的拟合展示](results/composition_fit_20261124T064854.png)

### Cs 一维扫描图

其他输入特征固定在清洗数据的中位数，扫描 Cs；这不是完整组分空间的全局优化。

![Cs 特征扫描及程序绘制的区间](results/composition_feature_20261124T064854.png)

## 第一轮原始回复

```text
[Composition Agent] ML fit completed.
- Model: gaussian_process
- Features: Cs, MA, Other
- Target: F_4
- Samples used: 15
- Metrics: {'r2_train': 0.9960468350475153, 'mae_train': 0.015835755235764113, 'r2_test': -1.0315060494855692, 'mae_test': 0.3805915801074162}
- Data saved: results\composition_fit_20261124T064854.csv
- Processed rows returned: 15
- Fit plot: results\composition_fit_20261124T064854.png
- Feature curve: results\composition_feature_20261124T064854.png
```

## 第二轮原始回复

```text
[ERROR calling model intern-s2: Request timed out.]
```

## 输出文件

- `round1_fit.txt`：第一轮原始回复。
- `round2_recommendation.txt`：第二轮原始回复（超时错误）。
- `analysis_result.json`：完整拟合结果，包括 15 条处理后的记录。
- `messages.json`：两轮 MessageBus 对话。
- `test_metadata.json`：输入、模型、超时设置、耗时及状态。
- `device_plan.csv`：该独立测试的组分拟合状态。
- `results/composition_fit_20261124T064854.csv`：清洗后拟合数据。
- `results/composition_fit_20261124T064854.png`：拟合散点图。
- `results/composition_feature_20261124T064854.csv`：一维扫描数值和区间。
- `results/composition_feature_20261124T064854.png`：一维扫描图。
