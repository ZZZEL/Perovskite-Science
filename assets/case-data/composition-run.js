// Saved real run, imported by scripts/import-composition-run.cjs. No live backend calls.
window.PVKCompositionRun = {
  "id": "composition-run-20261124",
  "title": "组分分析 · 真实测试",
  "demo": false,
  "tab": "composition",
  "workbenchVersion": 4,
  "layers": [],
  "draft": "",
  "files": [],
  "messages": [
    {
      "role": "assistant",
      "text": "这是 2026 年 11 月 24 日的 Composition Agent 独立测试存档，展示已保存的真实输出，当前页面未发起新的模型请求。\n\n50 条文献记录经现有规则处理后，使用 15 条进行建模（训练 12 条，测试 3 条）。数值分析与绘图完成；测试集 R² 为 −1.032，MAE 为 0.381，暂不足以支持可靠的配比推荐。文字建议在 60 秒诊断时限内超时，未生成候选配方。\n\n右侧组分工作台展示组分构成、本次建模设置与两张真实输出原图。原有“100°C 稳定性优化”是另一条案例模拟，其 Cs8 推荐不属于本次测试结果。"
    }
  ],
  "researchProcess": {
    "composition": [
      {
        "id": "composition-run-20261124",
        "title": "Cs 组分与稳定性",
        "constituents": [
          "Cs",
          "FA",
          "MA",
          "Other"
        ],
        "recommendation": "",
        "analysisResult": {
          "model_used": "gaussian_process",
          "features": [
            "Cs",
            "MA",
            "Other"
          ],
          "target": "F_4",
          "feature_transform": "ratio_to_row_sum",
          "n_samples": 15,
          "metrics": {
            "r2_train": 0.9960468350475153,
            "mae_train": 0.015835755235764113,
            "r2_test": -1.0315060494855692,
            "mae_test": 0.3805915801074162
          },
          "data_csv_path": "results\\composition_fit_20261124T064854.csv",
          "plot_path": "results\\composition_fit_20261124T064854.png",
          "feature_plot_path": "results\\composition_feature_20261124T064854.png",
          "feature_grid_csv_path": "results\\composition_feature_20261124T064854.csv",
          "feature_importance": null,
          "processed_data": [
            {
              "Cs": 0,
              "MA": 0,
              "Other": 0,
              "F_4": 0.627633633338991
            },
            {
              "Cs": 0,
              "MA": 0.05,
              "Other": 0,
              "F_4": 0.228268289169501
            },
            {
              "Cs": 0.01,
              "MA": 0.0297,
              "Other": 0,
              "F_4": 0.1020623559
            },
            {
              "Cs": 0.02,
              "MA": 0,
              "Other": 0,
              "F_4": 0.3821452412
            },
            {
              "Cs": 0.025,
              "MA": 0.075,
              "Other": 0,
              "F_4": 0.1458033656
            },
            {
              "Cs": 0.04,
              "MA": 0.06,
              "Other": 0,
              "F_4": 0.371292435
            },
            {
              "Cs": 0.05,
              "MA": 0,
              "Other": 0,
              "F_4": 0.759174532
            },
            {
              "Cs": 0.05,
              "MA": 0.019,
              "Other": 0,
              "F_4": 0.6056543266
            },
            {
              "Cs": 0.05,
              "MA": 0.038,
              "Other": 0,
              "F_4": 0.0918
            },
            {
              "Cs": 0.05,
              "MA": 0.0475,
              "Other": 0,
              "F_4": 0.6368616634
            },
            {
              "Cs": 0.05,
              "MA": 0.05,
              "Other": 0,
              "F_4": 0.7166315051
            },
            {
              "Cs": 0.05,
              "MA": 0.05,
              "Other": 0.05,
              "F_4": 1.4298840874
            },
            {
              "Cs": 0.05,
              "MA": 0.095,
              "Other": 0,
              "F_4": 0.573310474247335
            },
            {
              "Cs": 0.05,
              "MA": 0.1,
              "Other": 0,
              "F_4": 0.6218034049
            },
            {
              "Cs": 0.1,
              "MA": 0,
              "Other": 0,
              "F_4": 0.2381454972
            }
          ],
          "layer": "PVK",
          "target_label": "Stability",
          "model_choice": "gaussian_process"
        },
        "modelOrigin": "specified",
        "artifacts": [
          {
            "id": "fit-image",
            "title": "全样本拟合散点图",
            "imageAlt": "全部 15 条样本的真实值与预测值拟合散点图",
            "role": "image",
            "imagePath": "./assets/case-data/composition-run/composition_fit_20261124T064854.png",
            "size": 41304,
            "width": 885,
            "height": 615
          },
          {
            "id": "scan-image",
            "title": "Cs 一维扫描图",
            "imageAlt": "Cs 一维扫描原图，包含文献样本散点、模型曲线及程序标注的区间",
            "role": "image",
            "imagePath": "./assets/case-data/composition-run/composition_feature_20261124T064854.png",
            "size": 53882,
            "width": 885,
            "height": 615
          }
        ]
      }
    ],
    "interfaces": [],
    "evidence": [],
    "outputs": []
  }
};
