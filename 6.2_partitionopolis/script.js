const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const metricsEl = document.getElementById("metrics");
const toolboxEl = document.getElementById("toolbox");
const trafficSlider = document.getElementById("trafficSlider");
const trafficValue = document.getElementById("trafficValue");
const levelNumber = document.getElementById("levelNumber");
const levelTitle = document.getElementById("levelTitle");
const levelBrief = document.getElementById("levelBrief");
const warningBox = document.getElementById("warningBox");
const warningTitle = document.getElementById("warningTitle");
const warningText = document.getElementById("warningText");
const hotspotBars = document.getElementById("hotspotBars");
const nextLevel = document.getElementById("nextLevel");
const pauseButton = document.getElementById("pauseButton");
const pauseIcon = document.getElementById("pauseIcon");
const stepButton = document.getElementById("stepButton");
const toast = document.getElementById("toast");

const graphCanvases = {
  throughput: document.getElementById("throughputGraph"),
  latency: document.getElementById("latencyGraph"),
  replication: document.getElementById("replicationGraph"),
};

const levels = [
  {
    title: "Single Node",
    brief: "A single node handles ordinary traffic, then bends as requests rise.",
    nodes: 1,
    partitioning: "none",
    workload: "letters",
    maxTraffic: 360,
    startTraffic: 100,
    toast: "A single node works fine until traffic grows.",
  },
  {
    title: "Add Nodes",
    brief: "More hardware is online, but every request still routes to Node A.",
    nodes: 4,
    partitioning: "none",
    workload: "letters",
    maxTraffic: 480,
    startTraffic: 300,
    toast: "More nodes alone do not help without partitioning.",
  },
  {
    title: "Partitioning",
    brief: "Split the data into four partitions so requests spread across nodes.",
    nodes: 4,
    partitioning: "partition",
    workload: "letters",
    maxTraffic: 620,
    startTraffic: 380,
    toast: "+Scalability: packets now travel to different nodes.",
  },
  {
    title: "Key Range",
    brief: "Route A-F, G-M, N-S, and T-Z. It works beautifully until the workload changes.",
    nodes: 4,
    partitioning: "range",
    workload: "letters",
    maxTraffic: 620,
    startTraffic: 420,
    eventAt: 9,
    toast: "Range partitioning looks tidy with balanced letter keys.",
  },
  {
    title: "Hash Partitioning",
    brief: "Hash every key before routing. Even timestamp traffic scatters evenly.",
    nodes: 4,
    partitioning: "hash",
    workload: "timestamps",
    maxTraffic: 780,
    startTraffic: 540,
    toast: "Hash(key) is unlocked. Watch the hotspot flatten.",
  },
];

const nodeNames = ["Node A", "Node B", "Node C", "Node D"];
const partitionLabels = ["P1", "P2", "P3", "P4"];
const ranges = ["A-F", "G-M", "N-S", "T-Z"];
const sampleWords = ["Apple", "Banana", "Orange", "Tiger", "Mango", "Fig", "Nectar", "Zulu"];
const sampleTimes = ["10:01", "10:02", "10:03", "10:04", "10:05", "10:06", "10:07"];

const state = {
  level: 0,
  traffic: 100,
  speed: 1,
  paused: false,
  packets: [],
  time: 0,
  spawnAccumulator: 0,
  levelTime: 0,
  nodes: nodeNames.map((name, index) => ({
    name,
    index,
    load: 0,
    heat: 0,
    targetLoad: 0,
    handled: 0,
  })),
  history: {
    throughput: [],
    latency: [],
    replication: [],
  },
};

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function setLevel(index) {
  const level = levels[index];
  state.level = index;
  state.levelTime = 0;
  state.traffic = level.startTraffic;
  trafficSlider.max = level.maxTraffic;
  trafficSlider.value = level.startTraffic;
  state.packets = [];
  state.history.throughput = [];
  state.history.latency = [];
  state.history.replication = [];
  state.nodes.forEach((node) => {
    node.load = 0;
    node.heat = 0;
    node.targetLoad = 0;
    node.handled = 0;
  });
  renderStaticUi();
  showToast(level.toast);
}

function currentLevel() {
  const level = levels[state.level];
  if (state.level === 3 && state.levelTime > level.eventAt) {
    return { ...level, workload: "timestamps", surprised: true };
  }
  return level;
}

function renderStaticUi() {
  const level = levels[state.level];
  levelNumber.textContent = String(state.level + 1);
  levelTitle.textContent = level.title;
  levelBrief.textContent = level.brief;
  trafficValue.textContent = `${state.traffic} req/s`;
  nextLevel.textContent = state.level === levels.length - 1 ? "Restart" : "Advance Level";

  const tools = [
    { id: "nodes", icon: "+", label: "Buy Nodes", detail: "Node B, C, D", unlocked: state.level >= 1, active: level.nodes > 1 },
    { id: "split", icon: "#", label: "Split Partitions", detail: "P1, P2, P3, P4", unlocked: state.level >= 2, active: level.partitioning !== "none" },
    { id: "range", icon: "A", label: "Key Ranges", detail: "A-F / G-M / N-S / T-Z", unlocked: state.level >= 3, active: level.partitioning === "range" },
    { id: "hash", icon: "H", label: "Hash(key)", detail: "Scatter keys evenly", unlocked: state.level >= 4, active: level.partitioning === "hash" },
  ];

  toolboxEl.innerHTML = "";
  tools.forEach((tool) => {
    const button = document.createElement("button");
    button.className = `tool${tool.active ? " active" : ""}`;
    button.disabled = !tool.unlocked;
    button.innerHTML = `
      <span class="tool-icon">${tool.icon}</span>
      <span>${tool.label}<small>${tool.detail}</small></span>
      <span>${tool.unlocked ? "ON" : "--"}</span>
    `;
    button.addEventListener("click", () => showToast(tool.unlocked ? tool.detail : "Locked by level progression."));
    toolboxEl.appendChild(button);
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 3000);
}

function hashKey(key) {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return hash % 4;
}

function routeKey(key, level) {
  if (level.partitioning === "none") return 0;
  if (level.partitioning === "hash") return hashKey(key);
  if (level.workload === "timestamps") return 0;

  const first = key[0].toUpperCase();
  if (first <= "F") return 0;
  if (first <= "M") return 1;
  if (first <= "S") return 2;
  return 3;
}

function makePacket() {
  const level = currentLevel();
  const keyPool = level.workload === "timestamps" ? sampleTimes : sampleWords;
  const key = keyPool[Math.floor(Math.random() * keyPool.length)];
  const target = routeKey(key, level);
  const jitter = Math.random() * 20 - 10;
  state.packets.push({
    key,
    target,
    phase: 0,
    age: 0,
    yOffset: jitter,
    color: level.partitioning === "hash" ? "#bfa3ff" : level.workload === "timestamps" ? "#ffc857" : "#65d8ff",
  });
}

function update(dt) {
  const scaled = dt * state.speed;
  const level = currentLevel();
  state.time += scaled;
  state.levelTime += scaled;

  if (state.level === 3 && level.surprised && !update.surpriseShown) {
    showToast("Hotspot detected: today's sensor data all lands in one partition.");
    update.surpriseShown = true;
  }
  if (state.level !== 3) update.surpriseShown = false;

  state.spawnAccumulator += (state.traffic / 68) * scaled;
  while (state.spawnAccumulator >= 1) {
    makePacket();
    state.spawnAccumulator -= 1;
  }

  const activeNodes = level.nodes;
  state.nodes.forEach((node) => {
    node.targetLoad = 0;
  });

  state.packets.forEach((packet) => {
    packet.age += scaled;
    packet.phase = Math.min(1, packet.phase + scaled * 0.34);
    if (packet.target < activeNodes) state.nodes[packet.target].targetLoad += 1;
  });

  state.packets = state.packets.filter((packet) => packet.phase < 1);

  state.nodes.forEach((node) => {
    const capacity = node.index < activeNodes ? 9 : 0;
    const rawLoad = capacity ? Math.min(1.35, node.targetLoad / capacity) : 0;
    node.load += (rawLoad - node.load) * Math.min(1, scaled * 2.8);
    node.heat += (node.load - node.heat) * Math.min(1, scaled * 1.8);
    node.handled = Math.max(0, Math.min(capacity * 10, capacity * 10 * (1 - Math.max(0, node.load - 1) * 0.45)));
  });

  pushHistory();
  renderMetrics();
  renderBars();
  renderGraphs();
}

function systemStats() {
  const activeNodes = state.nodes.slice(0, currentLevel().nodes);
  const hottest = Math.max(...activeNodes.map((node) => node.load), 0);
  const totalCapacity = activeNodes.length * 160;
  const penalty = Math.max(0, hottest - 0.82);
  const throughput = Math.min(state.traffic, totalCapacity * Math.max(0.35, 1 - penalty * 0.5));
  const latency = 18 + hottest * 92 + Math.max(0, hottest - 1) * 220;
  const replication = currentLevel().partitioning === "none" ? 0 : Math.max(4, hottest * 42 + activeNodes.length * 2);
  const hotspot = activeNodes.some((node) => node.load > 0.96);
  const cpu = activeNodes.reduce((sum, node) => sum + node.load, 0) / activeNodes.length;
  return { throughput, latency, replication, hotspot, cpu, hottest };
}

function pushHistory() {
  if (Math.floor(state.time * 5) === pushHistory.lastTick) return;
  pushHistory.lastTick = Math.floor(state.time * 5);
  const stats = systemStats();
  state.history.throughput.push(stats.throughput);
  state.history.latency.push(stats.latency);
  state.history.replication.push(stats.replication);
  Object.values(state.history).forEach((series) => {
    while (series.length > 72) series.shift();
  });
}

function renderMetrics() {
  const stats = systemStats();
  const level = currentLevel();
  const hotspotText = stats.hotspot ? "Detected" : "Clear";
  const items = [
    ["Throughput", `${Math.round(stats.throughput)} req/s`],
    ["Latency", `${Math.round(stats.latency)} ms`],
    ["Hotspots", hotspotText],
    ["CPU", `${Math.round(stats.cpu * 100)}%`],
    ["Replication Delay", `${Math.round(stats.replication)} ms`],
  ];
  metricsEl.innerHTML = items
    .map(([label, value]) => `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`)
    .join("");

  const hotBecauseRange = state.level === 3 && level.workload === "timestamps";
  warningBox.classList.toggle("hot", stats.hotspot || hotBecauseRange);
  if (hotBecauseRange) {
    warningTitle.textContent = "Hotspot detected";
    warningText.textContent = "Today's timestamp keys are piling into one range partition.";
  } else if (stats.hotspot) {
    warningTitle.textContent = "Bottleneck";
    warningText.textContent = "One node is saturated. Latency is climbing.";
  } else {
    warningTitle.textContent = level.partitioning === "hash" ? "Load balanced" : "System stable";
    warningText.textContent = level.partitioning === "hash" ? "Hash routing keeps every node similarly busy." : "Everything is green.";
  }
}

function renderBars() {
  const activeNodes = currentLevel().nodes;
  hotspotBars.innerHTML = state.nodes
    .slice(0, activeNodes)
    .map((node) => {
      const value = Math.min(100, Math.round(node.load * 100));
      return `
        <div class="bar-row">
          <span>${node.name}</span>
          <span class="bar-track"><span class="bar-fill${value > 90 ? " hot" : ""}" style="width:${value}%"></span></span>
          <span>${value}%</span>
        </div>
      `;
    })
    .join("");
}

function renderGraphs() {
  drawGraph(graphCanvases.throughput, state.history.throughput, "#44e28b");
  drawGraph(graphCanvases.latency, state.history.latency, "#ff5964");
  drawGraph(graphCanvases.replication, state.history.replication, "#65d8ff");
}

function drawGraph(graphCanvas, series, color) {
  const g = graphCanvas.getContext("2d");
  const { width, height } = graphCanvas;
  g.clearRect(0, 0, width, height);
  g.strokeStyle = "rgba(255,255,255,0.08)";
  g.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    const y = (height / 4) * i;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(width, y);
    g.stroke();
  }
  if (series.length < 2) return;
  const max = Math.max(...series, 1);
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.beginPath();
  series.forEach((value, index) => {
    const x = (index / (series.length - 1)) * width;
    const y = height - (value / max) * (height - 10) - 5;
    if (index === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  });
  g.stroke();
}

function draw() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const level = currentLevel();
  ctx.clearRect(0, 0, width, height);
  drawGrid(width, height);
  drawClients(width);
  drawRouter(width, height);
  drawNodes(width, height, level);
  drawPackets(width, height, level);
  drawOverlay(width, height, level);
}

function drawGrid(width, height) {
  ctx.fillStyle = "#081315";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(101,216,255,0.07)";
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 42) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

function drawClients(width) {
  ctx.fillStyle = "#91aaa6";
  ctx.font = "700 12px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CLIENTS", width / 2, 62);
  for (let i = 0; i < 10; i += 1) {
    const x = width / 2 - 135 + i * 30;
    const y = 94 + Math.sin(state.time * 2 + i) * 3;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? "#65d8ff" : "#44e28b";
    ctx.fill();
  }
}

function drawRouter(width, height) {
  const routerY = 188;
  ctx.strokeStyle = "rgba(145,170,166,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2, 116);
  ctx.lineTo(width / 2, routerY - 32);
  ctx.stroke();

  roundedRect(width / 2 - 74, routerY - 24, 148, 48, 7, "rgba(101,216,255,0.12)", "rgba(101,216,255,0.5)");
  ctx.fillStyle = "#eff7f4";
  ctx.font = "700 13px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(currentLevel().partitioning === "hash" ? "Hash Router" : "Load Balancer", width / 2, routerY + 5);

  const nodeY = Math.min(height - 255, 342);
  ctx.strokeStyle = "rgba(145,170,166,0.34)";
  ctx.beginPath();
  ctx.moveTo(width / 2, routerY + 24);
  ctx.lineTo(width / 2, nodeY - 46);
  ctx.stroke();
}

function nodePositions(width, height, activeNodes) {
  const gap = Math.min(28, width * 0.025);
  const totalWidth = Math.min(width - 70, activeNodes * 176 + (activeNodes - 1) * gap);
  const cardWidth = (totalWidth - (activeNodes - 1) * gap) / activeNodes;
  const y = Math.min(height - 230, 342);
  return Array.from({ length: activeNodes }, (_, index) => ({
    x: (width - totalWidth) / 2 + index * (cardWidth + gap),
    y,
    w: cardWidth,
    h: 178,
  }));
}

function drawNodes(width, height, level) {
  const positions = nodePositions(width, height, level.nodes);
  positions.forEach((pos, index) => {
    const node = state.nodes[index];
    const hot = node.heat > 0.92;
    const fill = hot ? `rgba(255,89,100,${0.12 + node.heat * 0.22})` : "rgba(255,255,255,0.045)";
    const stroke = hot ? "rgba(255,89,100,0.82)" : "rgba(101,216,255,0.36)";
    roundedRect(pos.x, pos.y, pos.w, pos.h, 8, fill, stroke);

    ctx.fillStyle = "#eff7f4";
    ctx.font = "800 14px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(node.name, pos.x + 14, pos.y + 26);

    const cpuW = (pos.w - 28) * Math.min(1, node.load);
    roundedRect(pos.x + 14, pos.y + 40, pos.w - 28, 8, 999, "rgba(255,255,255,0.08)", "transparent");
    roundedRect(pos.x + 14, pos.y + 40, cpuW, 8, 999, hot ? "#ff5964" : "#44e28b", "transparent");

    drawPartitionBlocks(pos, index, level);
  });
}

function drawPartitionBlocks(pos, index, level) {
  const hasPartitions = level.partitioning !== "none";
  const labels = level.partitioning === "range" ? ranges : partitionLabels;
  const blockY = pos.y + 66;
  const leaderLabel = hasPartitions ? labels[index] : "Primary";

  roundedRect(pos.x + 14, blockY, pos.w - 28, 34, 5, "rgba(68,226,139,0.12)", "rgba(68,226,139,0.35)");
  ctx.fillStyle = "#eff7f4";
  ctx.font = "700 12px Inter, sans-serif";
  ctx.fillText(leaderLabel, pos.x + 25, blockY + 21);
  ctx.fillStyle = "#44e28b";
  ctx.textAlign = "right";
  ctx.fillText("Leader", pos.x + pos.w - 24, blockY + 21);
  ctx.textAlign = "left";

  roundedRect(pos.x + 14, blockY + 46, pos.w - 28, 30, 5, "rgba(101,216,255,0.09)", "rgba(101,216,255,0.24)");
  ctx.fillStyle = "#91aaa6";
  ctx.font = "700 11px Inter, sans-serif";
  ctx.fillText(hasPartitions ? "Follower replica" : "Standby replica", pos.x + 25, blockY + 65);

  if (level.partitioning === "hash") {
    ctx.fillStyle = "#bfa3ff";
    ctx.font = "700 11px Inter, sans-serif";
    ctx.fillText(`hash % 4 = ${index}`, pos.x + 25, blockY + 105);
  }
}

function drawPackets(width, height, level) {
  const positions = nodePositions(width, height, level.nodes);
  state.packets.forEach((packet) => {
    const router = { x: width / 2, y: 188 };
    const targetPos = positions[Math.min(packet.target, positions.length - 1)];
    const target = {
      x: targetPos.x + targetPos.w / 2,
      y: targetPos.y + 22,
    };
    const start = {
      x: width / 2 - 135 + (hashKey(packet.key + packet.age.toFixed(1)) % 10) * 30,
      y: 94,
    };
    const p = packet.phase < 0.42 ? packet.phase / 0.42 : (packet.phase - 0.42) / 0.58;
    const from = packet.phase < 0.42 ? start : router;
    const to = packet.phase < 0.42 ? router : target;
    const x = lerp(from.x, to.x, easeInOut(p));
    const y = lerp(from.y, to.y, easeInOut(p)) + packet.yOffset;

    ctx.shadowColor = packet.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = packet.color;
    roundedRect(x - 15, y - 7, 30, 14, 7, packet.color, "transparent");
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#06100d";
    ctx.font = "700 8px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(packet.key.length > 5 ? packet.key.slice(0, 5) : packet.key, x, y + 3);
  });
}

function drawOverlay(width, height, level) {
  if (state.paused) {
    ctx.fillStyle = "rgba(3,5,6,0.38)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#eff7f4";
    ctx.font = "800 20px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", width / 2, height / 2);
  }

  if (state.level === 3 && level.workload === "timestamps") {
    ctx.fillStyle = "#ffc857";
    ctx.font = "800 13px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Incoming workload: today's sensor data", width / 2, 272);
  }
}

function roundedRect(x, y, w, h, r, fill, stroke) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  if (fill && fill !== "transparent") {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && stroke !== "transparent") {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.08, (now - lastTime) / 1000);
  lastTime = now;
  if (!state.paused) update(dt);
  draw();
  requestAnimationFrame(loop);
}

trafficSlider.addEventListener("input", () => {
  state.traffic = Number(trafficSlider.value);
  trafficValue.textContent = `${state.traffic} req/s`;
});

nextLevel.addEventListener("click", () => {
  setLevel((state.level + 1) % levels.length);
});

pauseButton.addEventListener("click", () => {
  state.paused = !state.paused;
  pauseIcon.textContent = state.paused ? ">" : "II";
});

stepButton.addEventListener("click", () => {
  update(0.16);
  draw();
});

document.querySelectorAll(".speed-button").forEach((button) => {
  button.addEventListener("click", () => {
    state.speed = Number(button.dataset.speed);
    document.querySelectorAll(".speed-button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
  });
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
setLevel(0);
renderMetrics();
renderBars();
requestAnimationFrame(loop);
