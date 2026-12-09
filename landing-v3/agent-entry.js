(() => {
  // 每个运行地址同时用于首页卡片和对应介绍页。留空表示入口待开放。
  const destinations = {
    design: "../index.html#home",
    lab: "../experiments.html#workbench",
  };

  const base = document.currentScript.src;
  for (const link of document.querySelectorAll("a[data-agent-entry]")) {
    const destination = destinations[link.dataset.agentEntry];
    if (!destination) continue;
    link.href = new URL(destination, base).href;
    link.removeAttribute("role");
    link.removeAttribute("aria-disabled");
    link.removeAttribute("title");
  }
})();
