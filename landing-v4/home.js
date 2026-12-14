"use strict";

const scene = document.querySelector(".scene");
const viewer = document.querySelector("#viewer");
const viewerVisual = viewer.querySelector(".viewer-visual");

// 星座连线使用徽章的实际中心，适配左右布局与窄屏堆叠布局。
for (const cluster of document.querySelectorAll(".moon-cluster")) {
  const svg = cluster.querySelector(".member-links");
  const path = svg.querySelector("path");
  const badges = [...cluster.querySelectorAll(".agent-medallion")];
  function connectMembers() {
    const origin = svg.getBoundingClientRect();
    const points = badges.map(badge => {
      const box = badge.getBoundingClientRect();
      return [box.left - origin.left + box.width / 2, box.top - origin.top + box.height / 2];
    });
    path.setAttribute("d", "M" + points.join(" L") + (points.length > 2 ? " Z" : ""));
  }
  const observer = new ResizeObserver(connectMembers);
  observer.observe(cluster);
  for (const badge of badges) observer.observe(badge.closest(".moon"));
  connectMembers();
}

const isEnglish = document.documentElement.lang === "en";
const layerNotes = isEnglish ? {
  metal: ["Gold back contact · Au", "The gold electrode contacts the electron transport layer and carries the collected electrons into the external circuit."],
  etl: ["Electron transport layer · C₆₀", "The fullerene layer extracts electrons from the absorber and helps block holes from reaching the back contact."],
  absorber: ["Perovskite absorber · CsPbI₃", "The perovskite absorbs photons and generates electrons and holes. In the lattice view, six I⁻ ions form an octahedron around each Pb²⁺ ion. A Cs⁺ ion occupies each of the four A sites between the layers."],
  htl: ["Hole transport layer · SAM", "Molecules anchored to the transparent electrode form a hole-selective self-assembled monolayer that guides photogenerated holes to the electrode."],
  ito: ["Transparent electrode · ITO", "Indium tin oxide transmits light and conducts electricity. It collects charge from the hole-selective contact."],
  glass: ["Glass substrate · Light entry", "The glass supports the thin films. Light enters through the glass and passes through the transparent electrode to reach the absorber."]
} : {
  metal: ["金属背电极 · Au", "金背电极与电子传输侧接触，将收集到的电子导入外电路。"],
  etl: ["电子传输层 · C₆₀", "富勒烯层从吸收层提取电子，并帮助阻挡空穴到达背电极。"],
  absorber: ["钙钛矿吸收层 · CsPbI₃", "钙钛矿吸收光子产生电子和空穴。晶格特写中，六个 I⁻ 围绕每个 Pb²⁺ 形成八面体，两层之间的四个空腔中各有一个 A 位 Cs⁺。"],
  htl: ["空穴传输层 · 自组装单分子层", "锚定在透明电极上的分子形成空穴选择性接触，将光生空穴引向透明导电层。"],
  ito: ["透明导电层 · 氧化铟锡", "透明的氧化铟锡电极兼顾透光与导电，收集来自空穴选择性接触的电荷。"],
  glass: ["玻璃基底 · 入光面", "玻璃为薄膜器件提供机械支撑。光从玻璃一侧入射，穿过透明电极后到达吸收层。"]
};

function setPressed(buttons, key, value) {
  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button.dataset[key] === value));
  }
}

function setSceneView(view) {
  scene.dataset.view = view;
  setPressed(document.querySelectorAll(".hero-rail [data-view]"), "view", view);
  const device = isEnglish ? "Inverted perovskite solar cell" : "反式钙钛矿太阳能电池";
  const crystal = isEnglish ? "Ideal cubic lattice · CsPbI₃" : "理想立方晶格 · CsPbI₃";
  document.getElementById("scene-caption").textContent = view === "device" ? device : crystal;
}
for (const button of document.querySelectorAll(".hero-rail [data-view]")) {
  button.addEventListener("click", () => setSceneView(button.dataset.view));
}

function setLayer(id) {
  setPressed(viewer.querySelectorAll("[data-layer]"), "layer", id);
  document.getElementById("layer-title").textContent = layerNotes[id][0];
  document.getElementById("layer-description").textContent = layerNotes[id][1];
  for (const layer of viewer.querySelectorAll(".viewer-stack > g")) {
    layer.classList.toggle("muted-layer", layer.id !== "layer-" + id);
  }
}
for (const button of viewer.querySelectorAll("[data-layer]")) {
  button.addEventListener("click", () => setLayer(button.dataset.layer));
}

function setViewerView(view) {
  viewerVisual.dataset.view = view;
  setPressed(viewer.querySelectorAll("[data-modal-view]"), "modalView", view);
  viewer.querySelector(".layer-panel").hidden = view === "crystal";
  viewer.querySelector(".crystal-panel").hidden = view === "device";
}
for (const button of viewer.querySelectorAll("[data-modal-view]")) {
  button.addEventListener("click", () => setViewerView(button.dataset.modalView));
}
let lastTrigger;
for (const button of document.querySelectorAll("[data-open-viewer]")) {
  button.addEventListener("click", () => {
    lastTrigger = button;
    setViewerView(scene.dataset.view);
    viewer.showModal();
    viewer.querySelector(".close-viewer").focus();
  });
}
viewer.querySelector(".close-viewer").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", event => {
  if (event.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
});
viewer.addEventListener("close", () => lastTrigger?.focus({ preventScroll:true }));
setLayer("absorber");

// Apply transitions after the first styled frame, including when opened directly from disk.
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add("page-ready")));
