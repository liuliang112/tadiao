import { BACKGROUNDS, CARGO_SPRITE_NAMES, CRANE_CATALOG, backgroundById, craneById, skinById } from "./catalog.js";

const W = 390;
const H = 693;
// 箱子整体加大一圈：64 → 76。判定（ratio = offset / BOX）与全部主题特效
// 都以 BOX 为基准，因此放大后视觉与手感一致，不需要逐处改魔法数字。
const BOX = 76;
const BOX_H = BOX;
const GROUND = 590;
const IDLE_STACK_LIFT = 56;
const HEADER_H = 58;
// 塔臂顶到画面上沿：与首页 idle 展示对齐，游戏内不再留一大块空白天空。
const BOOM_Y = 74;
const ROPE_LENGTH = 168;
const HOOK_ARC_LIMIT_RAD = 0.72;
// 自动演示按接近手动游玩的节奏落箱：命中特效约 1 秒、10 连虚影 0.85 秒，
// 太快会互相盖住看不清，所以落箱间留足展示时间。纯演示计时，不碰任何判定。
const AUTO_SETTLE_MS = 420;
const AUTO_DROP_DELAY = 1.15;
const ROPE_ANCHOR_X = 196;
const ROPE_ANCHOR_Y = BOOM_Y + 8;
const MAST_LEFT = 6;
const JIB_RIGHT = Math.round(ROPE_ANCHOR_X + Math.sin(HOOK_ARC_LIMIT_RAD) * ROPE_LENGTH + 46);
// 素材名一律从目录派生：art 字段用于「展示 id 与素材文件名不同」的情况，
// 一套塔吊一类素材，新增/下架只改 catalog.js，不再各处硬编码名单。
const CRANE_ART = CRANE_CATALOG.map((item) => item.art || item.id);
const CRANE_FRAME = { mastX: 149, jibRight: 700, boomY: 186, boomDepth: 68, driver: [220, 285] };
const CRANE_LAYOUTS = Array.from({ length: CRANE_ART.length }, () => ({ ...CRANE_FRAME }));
// 黑钢塔臂 y≈168 接近统一契约，沿用默认值即可。
// 鎏金圣殿已重做为同一套程序化扁平素材，也回到统一契约，不再需要旧写实图的单独校准。
// 各素材最上方的实际像素（从透明 PNG 的 alpha bbox 测得）。塔臂高度固定后，
// 顶部装饰不能顶破画布上沿：投影时按这个值给塔帽留出安全边距。
const CRANE_TOP_INK = [72, 82, 80, 140, 81, 71, 73, 101, 43, 94, 91];
// 蒸汽铁师塔顶气压炮：素材里白色炮口椭圆的中心（720x1280 源图坐标）。
// 动态炮管从这里接出去旋转瞄准，保证「同一门炮在动」，不是浮空特效。
const AIR_CANNON_MUZZLE = { x: 280, y: 112 };
const AIR_CANNON_BARREL = 34;
// 有专属三层特效的塔吊；特效只在渲染阶段绘制，绝不参与落点判定或任何数值计算。
const CRANE_SIGNATURE_FX = new Set([
  "glacier", "sakura", "abyss", "volt", "jade", "nebula",
  "steampunk", "phoenix", "nano", "blacksteel", "aureate",
]);
// 三层特效配置：ambient 常驻 / aim 瞄准 / impact 命中。全部为纯视觉参数。
// 常驻层只作用左侧塔身带（x<70），不进入中部箱子堆叠区；瞄准层只在箱子外围（中心留空）；
// 命中层短促衰减。任何一层都不读写 height / blocks / score / angle 等游戏状态。
const CRANE_FX = {
  glacier: { ambient: "frostMist", aim: "iceFrame", impact: "iceBurst", rope: "#9fdcf0", glow: "#dff6ff" },
  sakura:  { ambient: "petalDrift", aim: "petalFrame", impact: "petalBurst", rope: "#e6aebd", glow: "#ffe6ef" },
  abyss:   { ambient: "sonarMist", aim: "sonarFrame", impact: "sonarBurst", rope: "#62c9c4", glow: "#c9fff5" },
  volt:    { ambient: "staticArc", aim: "voltFrame", impact: "voltBurst", rope: "#2c5666", glow: "#bfe9ff" },
  jade:    { ambient: "leafDrift", aim: "leafFrame", impact: "leafBurst", rope: "#7cc49a", glow: "#dff6df" },
  nebula:  { ambient: "starMist", aim: "starFrame", impact: "starBurst", rope: "#7fb6c9", glow: "#bff0ff" },
  steampunk: { ambient: "airMist", aim: "airRing", impact: "airImpact", rope: "#a17e42", glow: "#ffe0a0" },
  phoenix: { ambient: "emberGlow", aim: "phoenixFrame", impact: "phoenixBurst", rope: "#c9482a", glow: "#ffd05a" },
  nano:    { ambient: "holoGrid", aim: "holoFrame", impact: "holoBurst", rope: "#2f9c96", glow: "#7dfff0" },
  blacksteel:{ ambient: "forgeEmbers", aim: "forgeTongs", impact: "forgeHammer", rope: "#5a2018", glow: "#ff8a4a" },
  aureate: { ambient: "goldDust", aim: "haloFrame", impact: "sanctumBurst", rope: "#8a6c35", glow: "#ffe9a8" },
};

// 连击庆祝主题：每套塔吊用自己的主色/高光色与专属符号形状，取代旧的公共青/金/紫光环。
// 纯视觉配置，不参与任何判定；perfectChain 只决定分档强度，颜色与形状完全由当前塔吊决定。
const COMBO_THEME = {
  sakura:   { main: "#ff9ec4", hot: "#fff0f6", motif: "petal" },
  abyss:    { main: "#4fe0d0", hot: "#d6fff7", motif: "wave" },
  jade:     { main: "#8fe0a8", hot: "#e8ffe9", motif: "leaf" },
  glacier:  { main: "#8fd8f5", hot: "#eafaff", motif: "ice" },
  nebula:   { main: "#a99cff", hot: "#e8e2ff", motif: "star" },
  steampunk:{ main: "#e0a94e", hot: "#fff0cf", motif: "gear" },
  nano:     { main: "#5fe6d6", hot: "#dcfffa", motif: "hex" },
  volt:     { main: "#8fd0ff", hot: "#f0faff", motif: "bolt" },
  phoenix:  { main: "#ffb03a", hot: "#fff0c2", motif: "feather" },
  blacksteel:{ main: "#ff5a2e", hot: "#ffe0a8", motif: "forgeSlag" }, // 专属符号，不复用公共 spark；区分靠符号本身，不靠转速
  aureate:  { main: "#ffd77a", hot: "#fff8dc", motif: "crown" },
};

// 把 #rgb / #rrggbb 转成 rgba(...)，供连击光环做透明度渐变。
function themeRgba(hex, alpha) {
  const raw = String(hex || "").replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return `rgba(255,255,255,${alpha})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

// 连续完美四档：1 / 3 / 5 / 10 次分别触发「小信号 → 轨迹 → 塔身充能 → 虚影掠过」。
// 只作为渲染分档参数传给特效函数，绝不参与落点、稳定性、分数等判定。
function chainTier(perfectChain) {
  return perfectChain >= 10 ? 4 : perfectChain >= 5 ? 3 : perfectChain >= 3 ? 2 : perfectChain >= 1 ? 1 : 0;
}
// 旧的闪电/尾迹等只区分三档视觉强度，这里把四档映射回 0~2，避免硬搬冰川专属规则。
function visualTier(stage) {
  return Math.min(2, Math.max(0, stage - 1));
}

// 安全员配色跟随当前塔吊主色：背心取塔吊 fill、描边/帽檐取 edge、
// 反光条与工具取 accent，保证十套皮肤里安全员与塔身同色系，不再出现统一黄帽。
function officerTheme(style) {
  if (!style) return undefined;
  return {
    skin: "#f3c3a2",
    vest: style.fill || "#f0b429",
    ink: style.edge || "#1c282e",
    vestStripe: style.accent || "#fff4c8",
    brim: style.edge || "#d89a14",
    tool: style.accent || "#ff3b30",
  };
}
const BACKGROUND_ART = BACKGROUNDS.map((item) => item.id);
const ALTITUDE = {
  city: 6, clouds: 12, aviation: 24, stratosphere: 36, orbit: 50,
  moon: 70, mars: 90, deep: 110, comet: 145, rings: 180, galaxy: 220,
};

const ZONES = [
  { from: 0, name: "工地", top: "#8ed5ee", bottom: "#d9f3f7", material: "WOOD", caption: "城市还在脚下", flash: "#ffe7a2" },
  { from: ALTITUDE.city, name: "城市天际线", top: "#59b7df", bottom: "#e4f3f6", material: "PAPER", caption: "鸟群掠过楼顶", flash: "#b9e7ff" },
  { from: ALTITUDE.clouds, name: "云海", top: "#3f98d4", bottom: "#eef7fb", material: "AIR", caption: "塔吊钻进云层", flash: "#ffffff" },
  { from: ALTITUDE.aviation, name: "航空层", top: "#1764aa", bottom: "#b7dff5", material: "CARGO", caption: "客机从塔边飞过", flash: "#d5ecff" },
  { from: ALTITUDE.stratosphere, name: "平流层", top: "#123565", bottom: "#6eadd8", material: "METAL", caption: "气象气球漂在身旁", flash: "#9ecbff" },
  { from: ALTITUDE.orbit, name: "近地轨道", top: "#07111f", bottom: "#16386a", material: "SPACE", caption: "地球变成一弯弧线", flash: "#7eb6ff" },
  { from: ALTITUDE.moon, name: "月球航线", top: "#070b18", bottom: "#24324d", material: "SPACE", caption: "月球进入视野", flash: "#f4f7fb" },
  { from: ALTITUDE.mars, name: "火星航线", top: "#16070d", bottom: "#6a2a28", material: "CRYSTAL", caption: "红色火星正在靠近", flash: "#ffb089" },
  { from: ALTITUDE.deep, name: "深空", top: "#03040d", bottom: "#24183d", material: "CRYSTAL", caption: "不明飞行物正在接近", flash: "#b89cff" },
  { from: ALTITUDE.comet, name: "彗星带", top: "#050818", bottom: "#1c3058", material: "CRYSTAL", caption: "彗星拖着尾巴擦过", flash: "#d5ecff" },
  { from: ALTITUDE.rings, name: "土星环", top: "#120c18", bottom: "#3d2818", material: "CRYSTAL", caption: "土星环转到塔边", flash: "#ffd7a2" },
  { from: ALTITUDE.galaxy, name: "银河核", top: "#07051a", bottom: "#2a1248", material: "CRYSTAL", caption: "流星穿过银河", flash: "#d7c8ff" },
];
// 供演示面板列出所有可跳转场景（与 ZONES 同源，避免两处维护）。
export const SCENES = ZONES.map((zone) => ({ name: zone.name, from: zone.from, caption: zone.caption }));

const ZONE_CHALLENGES = {
  "城市天际线": ["穿过城市", "连续 1 次精准落点", 1],
  "云海": ["云中稳舵", "连续 2 次精准落点", 2],
  "航空层": ["航线校准", "连续 2 次精准落点", 2],
  "近地轨道": ["轨道对接", "连续 3 次精准落点", 3],
  "月球航线": ["月面着陆", "连续 2 次精准落点", 2],
  "火星航线": ["火星窗口", "连续 2 次精准落点", 2],
  "深空": ["深空信标", "连续 3 次精准落点", 3],
  "彗星带": ["追上彗尾", "连续 2 次精准落点", 2],
  "土星环": ["穿越环缝", "连续 3 次精准落点", 3],
  "银河核": ["银河校准", "连续 3 次精准落点", 3],
};

const BOX_COLORS = {
  WOOD: ["#b77b44", "#8c592f"],
  PAPER: ["#d3a66b", "#a57948"],
  CARGO: ["#df684b", "#9f3e31"],
  AIR: ["#f0e6bd", "#8ea9bc"],
  METAL: ["#9eb2bd", "#657985"],
  SPACE: ["#e8e9e5", "#9ca8ad"],
  CRYSTAL: ["#94e4e2", "#4b99b9"],
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, t) => a + (b - a) * t;

export function topChromeShift(gap, occupied) {
  if (!(gap > 12)) return 0;
  const safe = Math.min(Math.max(occupied, 0), gap);
  return safe - gap;
}

export function getZone(height) {
  let zone = ZONES[0];
  for (const candidate of ZONES) if (height >= candidate.from) zone = candidate;
  return zone;
}

export class TowerBuildGame {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.hooks = hooks;
    this.pixelRatio = 1;
    this.screenWidth = W;
    this.screenHeight = H;
    this.viewScale = 1;
    this.viewOffsetX = 0;
    this.viewOffsetY = 0;
    this.touchUsesDevicePixels = false;
    this.resize();
    this.lastTime = 0;
    this.running = false;
    this.frame = this.frame.bind(this);
    this.pointer = this.pointer.bind(this);
    this.skin = skinById("wood");
    this.craneStyle = craneById("sakura");
    this.backgroundStyle = backgroundById("daybreak");
    this.assets = {};
    this.bindInput();
    this.reset();
    this.loadArtwork();
    this.beginLoop();
  }

  loadArtwork() {
    const makeImage = globalThis.wx?.createImage
      ? () => wx.createImage()
      : this.canvas.createImage
        ? () => this.canvas.createImage()
        : typeof Image !== "undefined"
          ? () => new Image()
          : null;
    if (!makeImage) return;
    const artwork = [
      ...CARGO_SPRITE_NAMES.map((name, index) => [`cargo${index}`, `/art/cargo-${name}.png?v=${name === "frost" ? "ice4" : "smooth2"}`]),
      // 静态预览专用：烘焙了中心光环的碳纤维箱，工坊/成就卡直接取这张，游戏内仍用原图＋动态特效。
      ["cargoCarbonFx", "/art/cargo-carbon-effect.png?v=fx1"],
      ...CRANE_ART.map((name, index) => [`crane${index}`, `/art/crane-${name}.png?v=tier10`]),
      ...BACKGROUND_ART.map((name, index) => [`background${index}`, `/art/background-${name}.jpg`]),
      ["phoenixSprite", "/art/phoenix-sprite.png?v=1"],
      ["phoenixBlazeSprite", "/art/phoenix-blaze-sprite.png?v=1"],
      ["icePhoenixGrand", "/art/ice-phoenix-grand-sprite.png?v=1"],
      ["phoenixGrand", "/art/phoenix-grand-sprite.png?v=1"],
      ["icePhoenixSprite", "/art/ice-phoenix-sprite.png?v=2"],
      ["icePhoenixUp", "/art/ice-phoenix-up-sprite.png?v=2"],
      ["icePhoenixDown", "/art/ice-phoenix-down-sprite.png?v=2"],
      ["trafficBird", "/art/traffic-bird.png?v=2"],
      ["trafficPlane", "/art/traffic-plane.png?v=2"],
      ["trafficUfo", "/art/traffic-ufo.png?v=2"],
      ["ufoAliens", "/art/ufo-aliens-sprite.png?v=1"],
      ["trafficLander", "/art/traffic-lander.png"],
      ["planetEarth", "/art/planet-earth.jpg"],
      ["planetMoon", "/art/planet-moon.jpg"],
      ["planetMars", "/art/planet-mars.jpg"],
    ];
    Promise.all(artwork.map(([key, src]) => new Promise((resolve) => {
      const image = makeImage();
      image.onload = () => {
        this.assets[key] = key.startsWith("crane") ? this.solidifyArtwork(image) : image;
        resolve();
      };
      image.onerror = resolve;
      image.src = globalThis.wx ? src.split("?")[0] : src;
    }))).then(() => {
      this.render();
      this.emit("onAssetsLoaded");
    });
  }

  solidifyArtwork(image) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height || typeof document === "undefined") return image;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const imageData = context.getImageData(0, 0, width, height);
    const pixels = imageData.data;
    for (let index = 0; index < pixels.length; index += 4) {
      const alpha = pixels[index + 3];
      const sum = pixels[index] + pixels[index + 1] + pixels[index + 2];
      if (alpha < 28 || (alpha < 90 && sum < 48)) pixels[index + 3] = 0;
    }
    context.putImageData(imageData, 0, 0);
    return canvas;
  }

  displayMetrics() {
    const wxInfo = globalThis.wx?.getWindowInfo?.() || globalThis.wx?.getSystemInfoSync?.() || null;
    if (wxInfo?.windowWidth && wxInfo?.windowHeight) {
      return {
        dpr: wxInfo.pixelRatio || globalThis.devicePixelRatio || 2,
        width: wxInfo.windowWidth,
        height: wxInfo.windowHeight,
      };
    }
    const rect = this.canvas.getBoundingClientRect?.();
    return {
      dpr: globalThis.devicePixelRatio || 1,
      width: rect?.width || W,
      height: rect?.height || H,
    };
  }

  resize() {
    const { dpr, width, height } = this.displayMetrics();
    this.pixelRatio = Math.min(Math.max(dpr, 1), 3);
    this.screenWidth = width;
    this.screenHeight = height;
    this.viewScale = Math.min(width / W, height / H);
    this.viewOffsetX = (width - W * this.viewScale) / 2;
    this.viewOffsetY = Math.max(0, height - H * this.viewScale);
    this.canvas.width = Math.max(1, Math.round(width * this.pixelRatio));
    this.canvas.height = Math.max(1, Math.round(height * this.pixelRatio));
    this.applyTransform();
  }

  applyTransform() {
    const scale = this.pixelRatio * this.viewScale;
    this.ctx.setTransform(
      scale,
      0,
      0,
      scale,
      this.viewOffsetX * this.pixelRatio,
      this.viewOffsetY * this.pixelRatio,
    );
    this.ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in this.ctx) this.ctx.imageSmoothingQuality = "high";
  }

  bindInput() {
    if (globalThis.wx) return;
    if (this.canvas.addEventListener) {
      this.canvas.addEventListener("pointerdown", this.pointer);
    }
  }

  pointer(event) {
    event?.preventDefault?.();
    if (this.state === "swing") this.releaseCargo();
  }

  reset() {
    this.blocks = [{ x: 0, level: 0, material: "WOOD" }];
    this.height = 0;
    this.runScore = 0;
    this.perfectChain = 0;
    this.cleanHeight = 0;
    this.assisted = false;
    this.usedContinue = false;
    this.adContinueUsed = false;
    this.angle = 0;
    this.hookAngularSpeed = 0;
    this.targetAngle = 0;
    this.swingTime = -Math.PI / 2;
    this.worldTime = 0;
    this.dropBox = null;
    this.dropTrail = [];
    this.state = "idle";
    this.camera = 0;
    this.cameraX = 0;
    this.message = "";
    this.messageTime = 0;
    this.zoneName = "工地";
    this.zoneBanner = null;
    this.arrival = null;
    this.feedback = null;
    this.challenge = null;
    this.celebrationAnimal = "magpie";
    this.mascotText = "";
    this.craneFx = null;
    // 10 连虚影用独立的短生命周期，避免自动演示下一次落箱覆盖 craneFx 后看不到。
    this.chainEcho = null;
    // 蒸汽铁师气压炮：独立生命周期，命中锚定刚落稳的箱子。
    this.airCannon = null;
    this.landingText = "";
    this.landingTextTime = 0;
    this.frostShield = 0;
    // 首次突破地球的一次性 UFO 接触事件：每局只触发一次，纯视觉状态。
    this.ufoEncounter = null;
    this.ufoEncounterDone = false;
    this.demoMode = false;
    this.autoMode = false;
    this.demoTimer = 0.5;
    // 暂停：冻结塔身摆动/箱子下落但保留画面渲染，供右上角暂停面板使用。
    this.paused = false;
    this.buildStarfield();
  }

  buildStarfield() {
    let seed = (Math.random() * 0x7fffffff) | 0;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const stars = [];
    const cols = 14;
    const rows = 24;
    const cellW = W / cols;
    const cellH = (H - 16) / rows;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        if (rand() < 0.08) continue;
        const bright = rand() < 0.08;
        stars.push({
          x: col * cellW + rand() * cellW,
          y: row * cellH + rand() * cellH,
          r: bright ? 1.45 + rand() * 0.75 : 0.35 + rand() * 0.9,
          phase: rand() * Math.PI * 2,
          speed: 0.45 + rand() * 2.1,
          tint: rand() < 0.14 ? "176,210,255" : rand() < 0.22 ? "255,232,196" : "255,255,255",
        });
        if (rand() < 0.62) {
          stars.push({
            x: col * cellW + rand() * cellW,
            y: row * cellH + rand() * cellH,
            r: 0.28 + rand() * 0.45,
            phase: rand() * Math.PI * 2,
            speed: 0.3 + rand() * 1.4,
            tint: "255,255,255",
          });
        }
      }
    }
    const galaxy = [];
    for (let i = 0; i < 90; i += 1) {
      const along = rand();
      galaxy.push({
        x: -16 + along * (W + 32) + (rand() - 0.5) * 54,
        y: 590 - along * 450 + (rand() - 0.5) * 48,
        r: 0.4 + rand() * 1.15,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 1.6,
      });
    }
    this.stars = stars;
    this.galaxyStars = galaxy;
  }

  nowMs() {
    return globalThis.performance?.now?.() ?? Date.now();
  }

  emit(name, payload) {
    const hook = this.hooks?.[name];
    if (!hook) return;
    try {
      hook(payload);
    } catch (error) {
      console.error(error);
    }
  }

  chromeShift() {
    const scale = this.viewScale || 1;
    const gap = (this.viewOffsetY || 0) / scale;
    let occupiedPx = 48;
    try {
      const info = globalThis.wx?.getWindowInfo?.() || globalThis.wx?.getSystemInfoSync?.() || null;
      const screenH = info?.windowHeight || this.screenHeight || 0;
      if (info?.safeArea?.top) occupiedPx = info.safeArea.top;
      else if (info?.statusBarHeight) occupiedPx = info.statusBarHeight + 6;
      const rect = globalThis.wx?.getMenuButtonBoundingClientRect?.();
      if (rect && Number.isFinite(rect.bottom) && rect.bottom > occupiedPx && (!screenH || rect.bottom < screenH * 0.34)) {
        occupiedPx = rect.bottom + 4;
      }
    } catch {
      // 读不到胶囊时按常见高度留空。
    }
    return topChromeShift(gap, (occupiedPx + 6) / scale);
  }

  scheduleFrame(callback) {
    let fired = false;
    let timer = 0;
    const run = () => {
      if (fired) return;
      fired = true;
      clearTimeout(timer);
      callback();
    };
    timer = setTimeout(run, 32);
    try {
      const raf = this.canvas?.requestAnimationFrame
        ? this.canvas.requestAnimationFrame.bind(this.canvas)
        : globalThis.requestAnimationFrame;
      if (typeof raf === "function") {
        // 真机若同步调用刷新回调，先让出主线程，避免落箱时递归把循环撑死。
        raf(() => {
          if (!fired) setTimeout(run, 0);
        });
      }
    } catch {
      // 真机没有可用的刷新回调时，上面的定时器会继续画。
    }
  }

  beginLoop() {
    this.running = true;
    this.lastTime = this.nowMs();
    this.loopToken = (this.loopToken || 0) + 1;
    const token = this.loopToken;
    this.scheduleFrame(() => this.frame(this.nowMs(), token));
  }

  start() {
    this.reset();
    this.state = "swing";
    this.message = "点一下，把箱子放正";
    this.messageTime = 2.8;
    this.emit("onStart");
    this.beginLoop();
  }

  startDemo() {
    this.start();
    this.demoMode = true;
    this.assisted = true;
    this.demoTimer = 0.22;
    this.message = "演示模式：城市、云海、太空全景巡航";
    this.messageTime = 2;
  }

  // 自动演示：完美居中落箱，连击持续累积，从而完整展示每套塔吊的主题连击特效、
  // 命中升级层与各高度场景。只设置运行标志，不改任何判定公式；奖励与战绩照旧受 demoMode 抑制。
  startAuto() {
    this.start();
    this.demoMode = true;
    this.autoMode = true;
    this.assisted = true;
    this.demoTimer = AUTO_DROP_DELAY;
    this.message = "自动演示：连续完美落箱，巡航全部场景";
    this.messageTime = 2.4;
  }

  stopAuto() {
    this.autoMode = false;
    this.demoTimer = 0.5;
    this.message = "已切回手动操作";
    this.messageTime = 1.6;
    this.render();
  }

  toggleAuto() {
    if (this.autoMode) this.stopAuto();
    else this.startAuto();
    return this.autoMode;
  }

  // 跳到指定高度的演示档位：直接铺好对应层数的箱子与镜头，供快速检视高空/各场景的视觉效果。
  // 纯演示用途，设置的是初始状态；进入后仍由正常的落箱/判定循环驱动。
  jumpToScene(height) {
    const target = Math.max(0, Math.round(Number(height) || 0));
    if (!this.autoMode) this.startAuto();
    const blocks = [];
    for (let level = 0; level <= target; level += 1) {
      blocks.push({ x: 0, level, material: getZone(level).material });
    }
    this.blocks = blocks;
    this.height = target;
    this.cleanHeight = target;
    this.runScore = target * 150;
    this.angle = 0;
    this.hookAngularSpeed = 0;
    this.targetAngle = 0;
    this.camera = Math.max(0, this.blocks.length * BOX_H - 82);
    this.cameraX = this.towerTopWorldX() - W / 2;
    this.dropBox = null;
    this.craneFx = null;
    this.chainEcho = null;
    this.airCannon = null;
    this.perfectChain = 0;
    this.feedback = null;
    this.zoneBanner = null;
    this.zoneName = getZone(target).name;
    // 演示跳到太空场景时也重放一次 UFO 接触，方便直接查看这段特效。
    if (target >= ALTITUDE.orbit) this.startUfoEncounter();
    this.state = "swing";
    this.swingTime = -Math.PI / 2;
    this.demoTimer = this.autoMode ? AUTO_DROP_DELAY : 0.16;
    this.message = `演示跳转 · ${this.zoneName} ${target} 层`;
    this.messageTime = 2;
    this.emit("onScore", this.snapshot());
    this.render();
  }

  setSkin(id) {
    this.skin = skinById(id);
    this.render();
  }

  setCrane(id) {
    this.craneStyle = craneById(id);
    this.render();
  }

  setBackground(id) {
    this.backgroundStyle = backgroundById(id);
    this.render();
  }

  releaseCargo() {
    if (this.state !== "swing") return;
    const position = this.hookPosition();
    let velocityX = position.velocityX;
    if (this.autoMode) {
      // 自动演示瞄准塔顶正中，保证 PERFECT 连击持续累积，完整展示连击主题特效。
      const targetX = this.towerTopX();
      const targetY = this.towerTopScreenY() - BOX_H / 2;
      const distance = Math.max(1, targetY - position.boxY);
      const flightTime = (-position.velocityY + Math.sqrt(position.velocityY ** 2 + 2 * 1150 * distance)) / 1150;
      velocityX = (targetX - position.x) / Math.max(0.2, flightTime);
    } else if (this.demoMode) {
      const feedbackOffsets = [0.5, 3.5, 8, 15];
      const showcaseOffset = this.height < 8
        ? feedbackOffsets[this.height % feedbackOffsets.length]
        : 0.5;
      const targetX = this.towerTopX() + (this.height % 2 === 0 ? showcaseOffset : -showcaseOffset);
      const targetY = this.towerTopScreenY() - BOX_H / 2;
      const distance = Math.max(1, targetY - position.boxY);
      const flightTime = (-position.velocityY + Math.sqrt(position.velocityY ** 2 + 2 * 1150 * distance)) / 1150;
      velocityX = (targetX - position.x) / Math.max(0.2, flightTime);
    }
    this.dropBox = {
      x: position.x,
      y: position.boxY,
      velocityX,
      velocityY: position.velocityY,
      material: getZone(this.height).material,
    };
    // 下落轨迹快照：只记录位置供渲染画尾迹，不参与任何判定。
    this.dropTrail = [{ x: position.x, y: position.boxY }];
    const movingRight = Math.cos(this.swingTime) > 0.02
      || (Math.cos(this.swingTime) >= -0.02 && Math.sin(this.swingTime) > 0);
    this.pendingSwingTime = movingRight ? Math.PI / 2 : -Math.PI / 2;
    this.state = "falling";
    this.emit("onDrop");
  }

  period() {
    if (this.height < 13) return 2.6;
    if (this.height < 35) return 2.2;
    return 1.7;
  }

  swingAngle() {
    return Math.sin(this.swingTime) * HOOK_ARC_LIMIT_RAD;
  }

  hookX() {
    return this.hookPosition().x;
  }

  hookPosition() {
    const angle = this.swingAngle();
    const lift = this.chromeShift();
    const phaseVelocity = (Math.PI * 2) / this.period();
    const hookAngularSpeed = Math.cos(this.swingTime) * HOOK_ARC_LIMIT_RAD * phaseVelocity;
    return {
      x: ROPE_ANCHOR_X + Math.sin(angle) * ROPE_LENGTH,
      hookY: ROPE_ANCHOR_Y + lift + Math.cos(angle) * ROPE_LENGTH,
      boxY: ROPE_ANCHOR_Y + lift + Math.cos(angle) * ROPE_LENGTH + BOX_H / 2 + 7,
      velocityX: Math.cos(angle) * hookAngularSpeed * ROPE_LENGTH * 0.82,
      velocityY: -Math.sin(angle) * hookAngularSpeed * ROPE_LENGTH * 0.28,
    };
  }

  towerTopScreenY() {
    return GROUND - this.blocks.length * BOX_H + this.camera;
  }

  towerTopX() {
    return this.towerTopWorldX() - this.cameraX;
  }

  towerTopWorldX() {
    const top = this.blocks[this.blocks.length - 1];
    const heightPx = this.blocks.length * BOX_H;
    return W / 2 + top.x + Math.sin(this.angle) * heightPx;
  }

  update(dt) {
    this.worldTime += dt;
    if (this.craneFx) {
      this.craneFx.life -= dt;
      if (this.craneFx.life <= 0) this.craneFx = null;
    }
    if (this.chainEcho) {
      this.chainEcho.life -= dt;
      if (this.chainEcho.life <= 0) this.chainEcho = null;
    }
    if (this.airCannon) {
      this.airCannon.life += dt;
      if (this.airCannon.life >= this.airCannon.total) this.airCannon = null;
    }
    if (this.ufoEncounter) {
      this.ufoEncounter.life += dt;
      if (this.ufoEncounter.life >= this.ufoEncounter.total) this.ufoEncounter = null;
    }
    if (this.landingTextTime > 0) this.landingTextTime = Math.max(0, this.landingTextTime - dt);
    if (this.frostShield > 0) this.frostShield = Math.max(0, this.frostShield - dt);
    this.messageTime = Math.max(0, this.messageTime - dt);
    this.updateTower(dt);
    this.updateCamera(dt);
    this.updateCelebrations(dt);

    if (this.demoMode && this.state === "swing") {
      this.demoTimer -= dt;
      if (this.demoTimer <= 0) {
        this.releaseCargo();
        return;
      }
    }

    if (this.state === "swing" || this.state === "falling" || this.state === "settle") {
      this.swingTime += ((Math.PI * 2) / this.period()) * dt;
    }

    if (this.state === "swing") {
      return;
    }

    if (this.state === "falling") {
      const box = this.dropBox;
      box.velocityY += 1150 * dt;
      box.x += box.velocityX * dt;
      box.y += box.velocityY * dt;
      this.dropTrail.push({ x: box.x, y: box.y });
      if (this.dropTrail.length > 18) this.dropTrail.shift();
      const landingY = this.towerTopScreenY();
      if (box.y + BOX_H / 2 >= landingY) this.settleCargo();
    }
  }

  updateTower(dt) {
    const spring = 12;
    const damping = 4.6;
    const acceleration = (this.targetAngle - this.angle) * spring - this.hookAngularSpeed * damping;
    this.hookAngularSpeed += acceleration * dt;
    this.angle += this.hookAngularSpeed * dt;

    if (this.state !== "idle" && Math.abs(this.angle) > 0.21) {
      this.endRun("塔倒了");
    }
  }

  updateCamera(dt) {
    const desired = Math.max(0, this.blocks.length * BOX_H - 82);
    this.camera = lerp(this.camera, desired, clamp(dt * 5.5, 0, 1));
    const horizontalTarget = this.towerTopWorldX() - W / 2;
    this.cameraX = lerp(this.cameraX, horizontalTarget, clamp(dt * 4.8, 0, 1));
  }

  updateCelebrations(dt) {
    if (this.feedback) {
      this.feedback.time -= dt;
      if (this.feedback.time <= 0) this.feedback = null;
    }
    if (this.zoneBanner) {
      this.zoneBanner.time -= dt;
      if (this.zoneBanner.time <= 0) this.zoneBanner = null;
    }
    if (this.arrival) {
      this.arrival.time -= dt;
      if (this.arrival.time <= 0) this.arrival = null;
    }
    if (!this.feedback) this.mascotText = "";
  }

  nudgeTower(direction, strength, softened) {
    const heightFactor = Math.min(this.height, 28);
    this.targetAngle = clamp(
      this.targetAngle + direction * strength * (0.05 + heightFactor * 0.0018) * softened,
      -0.16,
      0.16,
    );
    this.hookAngularSpeed += direction * strength * (1.05 + heightFactor * 0.016) * softened;
  }

  settleCargo() {
    const box = this.dropBox;
    const topX = this.towerTopX();
    // 自动演示：落点吸附塔顶正中，抵消箱子飞行期间塔身晃动带来的偏移，
    // 保证 perfectChain 持续累积以展示主题连击环与命中升级层。仅演示模式生效，不改真实判定。
    if (this.autoMode) box.x = topX;
    if (this.height === 1) box.x = lerp(box.x, topX, 0.38);
    const offset = box.x - topX;
    const ratio = Math.abs(offset) / BOX;

    if (ratio > (this.height > 0 && this.height < 3 ? 0.58 : 0.45)) {
      this.craneFx = { mode: "break", life: 0.42, x: box.x, y: box.y };
      this.dropBox = null;
      this.endRun("没接住");
      return;
    }

    const softened = this.height < 3 ? 0.5 : 1;
    if (ratio <= 0.08) box.x = topX;
    const localX = box.x + this.cameraX - W / 2 - Math.sin(this.angle) * this.blocks.length * BOX_H;
    const blockIndex = this.blocks.length;
    this.blocks.push({ x: localX, level: blockIndex, material: box.material });
    this.craneFx = {
      mode: "hit",
      life: 1,
      x: box.x,
      y: box.y,
      // 落稳后的箱子会继续随相机、塔身倾斜移动；特效锚定到这块箱子，
      // 否则镜头跟随时特效会留在空中，看起来像浮在箱子上方。
      blockIndex,
      blockX: localX,
    };
    if (this.skin.id === "frost") this.frostShield = 0.72;
    this.height += 1;
    if (!this.assisted) this.cleanHeight = this.height;
    this.dropBox = null;
    // 首次叠出地球（进入近地轨道）：触发一次性 UFO 接触大事件。
    if (!this.ufoEncounterDone && this.height >= ALTITUDE.orbit) this.startUfoEncounter();

    if (ratio <= 0.08) {
      this.perfectChain += 1;
      // 大招强化判定固化在「箱子叠好这一瞬间」：只要这一发是完美落箱、
      // 且连续完美已达 5 次以上（perfectChain>=5，之后每一发完美都算），
      // 就给本次命中特效打上 ultimate 标记，呈现一次超级大招。
      // 断连（下一发不完美→perfectChain 归零）或失败后，自然不再触发。
      // 渲染只读这个一次性标记，不在每帧读 perfectChain 重复触发。
      if (this.perfectChain >= 5) this.craneFx.ultimate = true;
      // 每满一个里程碑触发专属虚影；独立生命周期保证下一次落箱也不会立刻抹掉它。
      // 冰凤凰/烈焰凤凰门槛降到每满 5 连：10 连连续完美太难，幻影做了却很难看到；
      // 5 连正好是塔身充能档，幻影作为这一档的视觉高潮，静止不动、只忽隐忽现。
      // 其余塔吊仍是每满 10 连触发 0.85 秒的主题虚影。
      const backgroundTheme = this.craneStyle.id === "glacier" || this.craneStyle.id === "phoenix";
      const milestone = backgroundTheme ? 5 : 10;
      if (this.perfectChain >= milestone && this.perfectChain % milestone === 0) {
        const span = backgroundTheme ? 4 : 0.85;
        this.chainEcho = { id: this.craneStyle.id, life: span, total: span, background: backgroundTheme };
      }
      this.runScore += Math.round(150 * Math.min(1 + this.perfectChain * 0.1, 3));
      const calm = this.perfectChain >= 4 ? 0.42 : 0.7;
      this.targetAngle *= calm;
      this.hookAngularSpeed *= this.perfectChain >= 4 ? 0.35 : 0.62;
    } else if (ratio <= 0.2) {
      this.perfectChain = 0;
      this.runScore += 100;
      this.nudgeTower(Math.sign(offset) || 1, ratio * 0.55, softened);
    } else {
      this.perfectChain = 0;
      this.runScore += 100;
      this.nudgeTower(Math.sign(offset) || 1, ratio, softened);
    }
    if (this.challenge && !this.challenge.complete) {
      if (ratio <= 0.08) this.challenge.progress += 1;
      else if (ratio > 0.2) this.challenge.progress = 0;
      if (this.challenge.progress >= this.challenge.target) {
        this.challenge.complete = true;
        this.runScore += 220 + this.challenge.target * 80;
        this.message = "高度目标完成";
        this.emit("onChallenge", { ...this.challenge, score: this.runScore });
      }
    }
    // 蒸汽铁师：每次落箱发一枚小气压炮；五连完美升级为「锁定」超级大炮。
    // 大炮替代同一次小炮，不叠加两发，避免同帧互相盖住。
    if (this.craneStyle.id === "steampunk") {
      const superShot = ratio <= 0.08 && this.perfectChain >= 5;
      this.airCannon = {
        life: 0,
        total: superShot ? 1.6 : 0.72,
        kind: superShot ? "super" : "small",
        blockIndex: this.craneFx.blockIndex,
        blockX: this.craneFx.blockX,
      };
    }
    this.showLandingFeedback(ratio);
    if (this.height === 1) this.message = "落得越准，塔身越稳";
    else if (ratio <= 0.08 && this.perfectChain >= 3) this.message = this.perfectChain >= 5 ? "塔身稳住了" : "正在稳住";
    else this.message = "";
    if (this.challenge?.complete) this.message = "高度目标完成";
    this.messageTime = this.message ? (this.height === 1 ? 2.2 : 1.2) : 0;
    this.checkZoneChange();
    this.state = "settle";
    setTimeout(() => {
      if (this.state === "settle") {
        this.swingTime = this.pendingSwingTime ?? -Math.PI / 2;
        this.state = "swing";
        this.demoTimer = this.autoMode ? AUTO_DROP_DELAY : this.demoMode ? 0.2 : 0.5;
      }
    }, this.autoMode ? AUTO_SETTLE_MS : this.demoMode ? 130 : 360);
    this.emit("onScore", this.snapshot());
  }

  showLandingFeedback(ratio) {
    let rating;
    if (ratio <= 0.03) {
      rating = { key: "perfect", title: "PERFECT", subtitle: "严丝合缝", color: "#ffd56a" };
    } else if (ratio <= 0.08) {
      rating = { key: "great", title: "GREAT", subtitle: "漂亮", color: "#6fe4ef" };
    } else if (ratio <= 0.2) {
      rating = { key: "good", title: "GOOD", subtitle: "稳稳接住", color: "#70d495" };
    } else {
      rating = { key: "risky", title: "险住了", subtitle: "下一箱把重心拉回来", color: "#ff9b63" };
    }
    this.landingText = ratio <= 0.03 ? "Perfect" : ratio <= 0.08 ? "Great" : ratio <= 0.2 ? "Good" : "";
    this.landingTextTime = this.landingText ? 0.8 : 0;
    this.feedback = rating.key === "risky"
      ? { ...rating, time: 1.05, duration: 1.05, x: this.towerTopX(), y: this.towerTopScreenY() }
      : null;
    if (rating.key === "perfect") this.mascotText = "像尺子量过一样";
    else if (rating.key === "great") this.mascotText = "漂亮！";
    else if (rating.key === "good" && this.height % 4 === 0) this.mascotText = "稳住节奏";
    else if (rating.key === "risky") this.mascotText = "下一箱把重心拉回来";

    this.emit("onFeedback", { rating: rating.key, perfectChain: this.perfectChain });
  }

  // 首次突破地球的一次性 UFO 接触：约 11 秒，从宇宙深处飞近→放大占屏→若隐若现缓慢自转
  // （玻璃罩里的两个外星人正在交谈）→冒出幽默气泡夸玩家→停留片刻→飞走。
  // 纯视觉状态，只写 ufoEncounter，不读写任何判定数值。
  startUfoEncounter() {
    this.ufoEncounterDone = true;
    this.ufoEncounter = { life: 0, total: 11 };
  }

  checkZoneChange() {
    const zone = getZone(this.height);
    if (zone.name === this.zoneName) return;
    this.zoneName = zone.name;
    this.zoneBanner = { title: zone.name, caption: zone.caption, time: 1.6, duration: 1.6 };
    this.arrival = { time: 1.2, duration: 1.2, color: zone.flash };
    const challenge = ZONE_CHALLENGES[zone.name];
    this.challenge = challenge
      ? { title: challenge[0], subtitle: challenge[1], target: challenge[2], progress: 0, complete: false }
      : null;
  }

  endRun(reason) {
    if (this.state === "over" || this.state === "idle") return;
    this.state = "over";
    this.message = reason;
    this.messageTime = 4;
    this.emit("onGameOver", {
      ...this.snapshot(),
      reason,
      canContinue: !this.usedContinue,
      canAdContinue: this.usedContinue && !this.adContinueUsed,
    });
  }

  // rewarded=true 表示看完激励视频后的续吊；每局免费用完才可用，且只能看一次。
  continueGame({ rewarded = false } = {}) {
    if (this.state !== "over") return;
    if (rewarded) {
      if (!this.usedContinue || this.adContinueUsed) return;
      this.adContinueUsed = true;
    } else {
      if (this.usedContinue) return;
      this.usedContinue = true;
    }
    this.assisted = true;
    this.angle *= 0.35;
    this.targetAngle *= 0.25;
    this.hookAngularSpeed = 0;
    this.dropBox = null;
    this.state = "swing";
    this.message = rewarded ? "看完广告，继续爬！好友榜已定格" : "继续爬，好友榜已定格";
    this.messageTime = 2.2;
    this.emit("onContinue", this.snapshot());
  }

  snapshot() {
    return {
      height: this.height,
      cleanHeight: this.cleanHeight,
      score: this.runScore,
      zone: getZone(this.height).name,
      assisted: this.assisted,
      demoMode: this.demoMode,
    };
  }

  frame(_now, token = this.loopToken) {
    if (!this.running || token !== this.loopToken) return;
    try {
      const now = this.nowMs();
      const dt = Math.min(Math.max(0, (now - this.lastTime) / 1000), 0.033);
      this.lastTime = now;
      // 暂停时冻结一切更新（塔身摆动、箱子下落、计时），但仍渲染暂停面板。
      if (!this.paused) this.update(dt);
      this.render();
    } catch (error) {
      console.error(error);
    }
    if (this.running && token === this.loopToken) {
      this.scheduleFrame(() => this.frame(this.nowMs(), token));
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 不透明二级页面（工坊/榜单/设置/成就）让最底层背景同色铺满整块画布。
    // 真机为避开胶囊会把画面下移（viewOffsetY>0），UI 的 fillRect(0,0,W,H) 只覆盖
    // 设计坐标范围，设备顶部那条缝隙靠这层纯色盖住。solid 同时作为「跳过游戏场景」
    // 的开关：二级页面不需要塔吊/箱子，画了就可能从缝隙透出来，直接不画最干净。
    const solid = this.hooks?.backdropColor?.();
    this.paintFullBackdrop(ctx, solid);
    this.applyTransform();
    if (solid) {
      // 纯色底已在单位矩阵下铺满整块画布；直接应用设计变换画 UI，跳过全部场景绘制。
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      if (this.hooks.onPaint) {
        try {
          this.hooks.onPaint(ctx);
        } catch (error) {
          console.error(error);
        }
      }
      ctx.restore();
      return;
    }
    const chrome = this.chromeShift();
    ctx.beginPath();
    ctx.rect(0, chrome - 24, W, H - chrome + 24);
    ctx.clip();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    if ("filter" in ctx) ctx.filter = "none";
    this.drawSky(ctx);
    this.drawWeather(ctx);
    this.drawScenery(ctx);
    // 冰/火凤凰每满 5 连：整幅背景里的巨大幻影，压在场景之上、塔吊之下。
    this.drawBackgroundPhantom(ctx);
    // 首次突破地球的一次性 UFO 接触，同样压在场景之上、塔吊之下。
    this.drawUfoEncounter(ctx);
    this.drawCrane(ctx);
    this.drawCraneFlair(ctx);
    this.drawCraneAmbient(ctx);
    this.drawTower(ctx);
    // 塔顶连击环（drawCelebration）已停用：它与落箱命中升级层重复，且光环+光柱
    // 会和签名特效叠成白圈/白三角。连击反馈统一由落箱处的 drawComboImpactBoost 承担。
    this.drawDropTrail(ctx);
    if (this.dropBox) this.drawBox(ctx, this.dropBox.x, this.dropBox.y, this.dropBox.material);
    // 冰晶箱皮的霜框/冰环先画，塔吊皮肤特效后画：两套效果共存，塔吊主题不会被盖住。
    this.drawFrostAim(ctx);
    this.drawCraneAim(ctx);
    this.drawFrostShield(ctx);
    this.drawCraneFx(ctx);
    // 蒸汽铁师的气压炮：压在塔吊/箱子上、HUD 之下。
    this.drawAirCannon(ctx);
    this.drawComboPhantomSweep(ctx);
    this.drawLandingWord(ctx);
    this.drawHud(ctx);
    // 外星人幽默气泡置于 HUD 之上，确保文字不被塔吊/箱子遮挡。
    this.drawUfoBubble(ctx);
    this.drawArrival(ctx);
    this.drawZoneBanner(ctx);
    this.drawLandingFeedback(ctx);
    if (this.hooks.onPaint) {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      try {
        this.hooks.onPaint(ctx);
      } catch (error) {
        console.error(error);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  paintFullBackdrop(ctx, solidColor) {
    if (solidColor) {
      ctx.fillStyle = solidColor;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }
    const artwork = this.assets[`background${this.backgroundStyle.spriteIndex}`];
    const dpr = this.pixelRatio || 1;
    const destX = Math.round((this.viewOffsetX || 0) * dpr);
    const destW = Math.max(1, Math.round(W * (this.viewScale || 1) * dpr));
    const destH = Math.max(1, Math.round(((this.viewOffsetY || 0) + H * (this.viewScale || 1)) * dpr));
    if (artwork?.width && artwork?.height && this.height < ALTITUDE.clouds) {
      ctx.fillStyle = "#94b6db";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.drawImage(artwork, 0, 0, artwork.width, artwork.height, destX, 0, destW, destH);
      ctx.fillStyle = "rgba(7,16,24,.14)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }
    // 高空：胶囊安全区与宽高比留白原本只填一层纯色，和下方渐变星空形成硬分界
    // （真机看起来就是顶部一块黑）。这里用与 drawAltitudeSky 同一组颜色和同一段
    // 屏幕映射铺满整块画布，视口上方先铺起始色，保证逻辑 y=0 处无缝衔接。
    const zone = getZone(this.height);
    const inSpace = this.height >= ALTITUDE.orbit;
    const usePurchasedSky = !inSpace && this.height < ALTITUDE.clouds && this.backgroundStyle?.id !== "daybreak";
    const topColor = usePurchasedSky ? this.backgroundStyle?.top : zone.top;
    const bottomColor = inSpace ? "#05070f" : zone.bottom;
    const viewTopPx = (this.viewOffsetY || 0) * dpr;
    if (viewTopPx > 0) {
      ctx.fillStyle = topColor;
      ctx.fillRect(0, 0, this.canvas.width, viewTopPx);
    }
    const gradient = ctx.createLinearGradient(0, viewTopPx, 0, this.canvas.height);
    gradient.addColorStop(0, topColor);
    gradient.addColorStop(0.58, usePurchasedSky ? this.backgroundStyle?.bottom : zone.bottom);
    gradient.addColorStop(1, bottomColor);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, viewTopPx, this.canvas.width, this.canvas.height - viewTopPx);
  }

  drawSky(ctx) {
    const zone = getZone(this.height);
    const purchasedArtwork = this.assets[`background${this.backgroundStyle.spriteIndex}`];
    const fadeStart = ALTITUDE.clouds - 8;
    const fadeEnd = ALTITUDE.clouds + 8;
    let photoAlpha = 0;
    if (purchasedArtwork) {
      if (this.height <= fadeStart) photoAlpha = 1;
      else if (this.height < fadeEnd) photoAlpha = 1 - (this.height - fadeStart) / (fadeEnd - fadeStart);
    }
    if (photoAlpha < 0.98) this.drawAltitudeSky(ctx, zone);
    if (purchasedArtwork && photoAlpha > 0.02 && photoAlpha < 0.98) {
      ctx.save();
      ctx.globalAlpha = photoAlpha;
      const scale = this.viewScale || 1;
      const top = -((this.viewOffsetY || 0) / scale);
      const height = H + (this.viewOffsetY || 0) / scale;
      ctx.drawImage(purchasedArtwork, 0, 0, purchasedArtwork.width, purchasedArtwork.height, 0, top, W, height);
      ctx.restore();
    }
  }

  drawAltitudeSky(ctx, zone) {
    const inSpace = this.height >= ALTITUDE.orbit;
    const usePurchasedSky = !inSpace && this.height < ALTITUDE.clouds && this.backgroundStyle.id !== "daybreak";
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, usePurchasedSky ? this.backgroundStyle.top : zone.top);
    gradient.addColorStop(0.58, usePurchasedSky ? this.backgroundStyle.bottom : zone.bottom);
    gradient.addColorStop(1, inSpace ? "#05070f" : zone.bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    if (!inSpace && this.height >= ALTITUDE.clouds) {
      const atmosphereAmount = clamp((this.height - ALTITUDE.clouds) / (ALTITUDE.orbit - ALTITUDE.clouds), 0, 1);
      const skinGradient = ctx.createLinearGradient(0, 0, 0, H);
      skinGradient.addColorStop(0, this.backgroundStyle.top);
      skinGradient.addColorStop(0.72, this.backgroundStyle.bottom);
      skinGradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.save();
      ctx.globalAlpha = 0.28 + atmosphereAmount * 0.3;
      ctx.fillStyle = skinGradient;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    if (inSpace) {
      this.drawStars(ctx);
      this.drawWorldStage(ctx);
      return;
    }

    const sun = ctx.createRadialGradient(318, 108, 6, 318, 108, 78);
    sun.addColorStop(0, "#fff6cf");
    sun.addColorStop(0.28, this.backgroundStyle.accent);
    sun.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(318, 108, 78, 0, Math.PI * 2);
    ctx.fill();
    if (this.height < ALTITUDE.clouds) {
      this.drawCloud(ctx, 70, 190, 0.9, 0.42);
      this.drawCloud(ctx, 300, 250, 1.1, 0.34);
    }
    if (this.backgroundStyle.id === "aurora") this.drawAurora(ctx);
  }

  prepareWeather() {
    if (this.weatherReady) return;
    this.weatherReady = true;
    this.rainDrops = Array.from({ length: 128 }, (_, index) => ({
      x: (index * 97) % 410,
      y: (index * 53) % 680,
      layer: index % 7 === 0 ? 2 : index % 3 === 0 ? 1 : 0,
      drift: 0.14 + (index % 5) * 0.035,
    }));
    this.splashes = [];
    this.petals = Array.from({ length: 20 }, (_, index) => ({
      x: (index * 79) % 400,
      y: (index * 47) % 660,
      speed: 18 + (index % 6) * 7,
      sway: 14 + (index % 4) * 6,
      phase: index * 1.17,
      spin: (index % 2 ? 1 : -1) * (1.1 + (index % 3) * 0.45),
      size: 0.72 + (index % 5) * 0.16,
      pink: index % 3 !== 1,
    }));
    this.weatherTime = this.worldTime || 0;
  }

  weatherStep() {
    this.prepareWeather();
    const now = this.worldTime || 0;
    const dt = Math.min(0.05, Math.max(0, now - this.weatherTime));
    this.weatherTime = now;
    return dt;
  }

  drawWeather(ctx) {
    if (this.height >= ALTITUDE.aviation) return;
    const id = this.backgroundStyle?.id;
    if (id === "rain" || id === "cyber") this.drawFallingRain(ctx, id === "cyber");
    else if (id === "sakura") this.drawPetals(ctx);
  }

  drawFallingRain(ctx, neon) {
    const dt = this.weatherStep();
    const speeds = [150, 250, 380];
    const lengths = [10, 18, 30];
    const alphas = neon ? [0.16, 0.32, 0.55] : [0.2, 0.38, 0.62];
    const color = neon ? "226,232,255" : "236,242,246";
    ctx.save();
    ctx.lineCap = "round";
    for (const rainDrop of this.rainDrops) {
      const speed = speeds[rainDrop.layer];
      const length = lengths[rainDrop.layer];
      rainDrop.y += speed * dt;
      rainDrop.x -= speed * rainDrop.drift * dt;
      if (rainDrop.y > 700) {
        if (rainDrop.layer === 2 && this.splashes.length < 18) {
          this.splashes.push({ x: rainDrop.x, life: 0.22 });
        }
        rainDrop.y = -length;
        rainDrop.x = (rainDrop.x + 137) % 410;
      }
      if (rainDrop.x < -20) rainDrop.x += 430;
      ctx.strokeStyle = `rgba(${color},${alphas[rainDrop.layer]})`;
      ctx.lineWidth = rainDrop.layer === 2 ? 1.45 : 1;
      ctx.beginPath();
      ctx.moveTo(rainDrop.x, rainDrop.y);
      ctx.lineTo(rainDrop.x - length * rainDrop.drift, rainDrop.y + length);
      ctx.stroke();
    }
    this.splashes = this.splashes.filter((splash) => {
      splash.life -= dt;
      if (splash.life <= 0) return false;
      const spread = (0.22 - splash.life) * 46;
      ctx.globalAlpha = splash.life / 0.22;
      ctx.strokeStyle = `rgba(${color},.7)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(splash.x, 586, 2 + spread, 1.1 + spread * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    });
    ctx.restore();
  }

  drawPetals(ctx) {
    const dt = this.weatherStep();
    const time = this.worldTime || 0;
    ctx.save();
    for (const petal of this.petals) {
      petal.y += petal.speed * dt;
      petal.x += Math.sin(time * petal.sway * 0.08 + petal.phase) * 18 * dt;
      if (petal.y > 700) {
        petal.y = -12;
        petal.x = (petal.x + 90) % 400;
      }
      if (petal.x < -16) petal.x += 420;
      if (petal.x > 420) petal.x -= 420;
      const angle = time * petal.spin + petal.phase;
      ctx.save();
      ctx.translate(petal.x, petal.y);
      ctx.rotate(angle);
      ctx.scale(petal.size, petal.size);
      ctx.fillStyle = petal.pink ? "rgba(255,176,196,.86)" : "rgba(255,228,234,.9)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.2, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = petal.pink ? "rgba(255,214,224,.75)" : "rgba(255,244,246,.8)";
      ctx.beginPath();
      ctx.ellipse(1.4, 0.3, 3.4, 1.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawStars(ctx) {
    if (!this.stars) this.buildStarfield();
    for (const star of this.stars) {
      const pulse = 0.28 + (0.5 + 0.5 * Math.sin(this.worldTime * star.speed + star.phase)) * 0.72;
      ctx.fillStyle = `rgba(${star.tint},${pulse})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWorldStage(ctx) {
    ctx.save();
    if (this.height < ALTITUDE.moon) this.drawEarthLimb(ctx);
    else if (this.height < ALTITUDE.mars) {
      this.drawMiniEarth(ctx, 78, 608, 26);
      this.drawMoonBody(ctx);
    } else if (this.height < ALTITUDE.deep) this.drawMarsBody(ctx);
    else if (this.height < ALTITUDE.rings) this.drawDeepNebula(ctx);
    else if (this.height < ALTITUDE.galaxy) this.drawRingedPlanet(ctx);
    else this.drawGalaxy(ctx);
    ctx.restore();
  }

  drawEarthLimb(ctx) {
    const cx = W / 2;
    const cy = 860;
    const radius = 400;
    ctx.save();
    const air = ctx.createRadialGradient(cx, cy, radius - 6, cx, cy, radius + 36);
    air.addColorStop(0, "rgba(130,196,255,0)");
    air.addColorStop(0.62, "rgba(166,214,255,.5)");
    air.addColorStop(1, "rgba(166,214,255,0)");
    ctx.fillStyle = air;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 36, 0, Math.PI * 2);
    ctx.fill();

    this.drawPlanetDisk(ctx, this.assets.planetEarth, cx, cy, radius, "#1d6ea8", 1.28);
    ctx.restore();
  }

  drawMiniEarth(ctx, x, y, radius) {
    ctx.save();
    const air = ctx.createRadialGradient(x, y, radius * 0.8, x, y, radius * 1.8);
    air.addColorStop(0, "rgba(140,200,255,.35)");
    air.addColorStop(1, "rgba(140,200,255,0)");
    ctx.fillStyle = air;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.8, 0, Math.PI * 2);
    ctx.fill();
    this.drawPlanetDisk(ctx, this.assets.planetEarth, x, y, radius, "#1d6ea8", 1.28);
    ctx.restore();
  }

  drawMoonBody(ctx) {
    const cx = 214;
    const cy = 340;
    const radius = 158;
    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius + 28);
    glow.addColorStop(0, "rgba(232,236,240,0)");
    glow.addColorStop(0.7, "rgba(214,222,230,.28)");
    glow.addColorStop(1, "rgba(214,222,230,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 28, 0, Math.PI * 2);
    ctx.fill();
    this.drawPlanetDisk(ctx, this.assets.planetMoon, cx, cy, radius, "#c5c8ce");
    ctx.restore();
  }

  drawMarsBody(ctx) {
    const cx = 206;
    const cy = 338;
    const radius = 172;
    ctx.save();
    const air = ctx.createRadialGradient(cx, cy, radius * 0.94, cx, cy, radius + 12);
    air.addColorStop(0, "rgba(255,168,120,0)");
    air.addColorStop(0.72, "rgba(255,150,96,.32)");
    air.addColorStop(1, "rgba(255,150,96,0)");
    ctx.fillStyle = air;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
    ctx.fill();
    this.drawPlanetDisk(ctx, this.assets.planetMars, cx, cy, radius, "#c45a38");
    ctx.restore();
  }

  drawDeepNebula(ctx) {
    const nebula = ctx.createRadialGradient(292, 250, 16, 292, 250, 210);
    nebula.addColorStop(0, "rgba(92,118,255,.42)");
    nebula.addColorStop(0.5, "rgba(255,92,196,.16)");
    nebula.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, W, H);
    const gold = ctx.createRadialGradient(330, 470, 8, 330, 470, 130);
    gold.addColorStop(0, "rgba(255,196,92,.22)");
    gold.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, W, H);
  }

  drawRingedPlanet(ctx) {
    const cx = 214;
    const cy = 548;
    const radius = 102;
    const ring = (front) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.4);
      ctx.scale(1, 0.34);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.78, front ? Math.PI * 1.02 : 0.08, front ? Math.PI * 1.98 : Math.PI * 0.92);
      ctx.strokeStyle = front ? "rgba(244,226,186,.92)" : "rgba(186,156,112,.5)";
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.48, front ? Math.PI * 1.02 : 0.08, front ? Math.PI * 1.98 : Math.PI * 0.92);
      ctx.strokeStyle = "rgba(112,74,46,.55)";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.restore();
    };
    ring(false);
    const body = ctx.createRadialGradient(cx - 28, cy - 30, 10, cx, cy, radius);
    body.addColorStop(0, "#f6e2b8");
    body.addColorStop(0.42, "#e2b56a");
    body.addColorStop(1, "#9a6236");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = "rgba(128,74,38,.38)";
    ctx.lineWidth = 9;
    for (const dy of [-30, 4, 34]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + dy, radius, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ring(true);
  }

  drawGalaxy(ctx) {
    ctx.save();
    ctx.translate(W * 0.58, 390);
    ctx.rotate(-0.62);
    const glow = ctx.createRadialGradient(0, 0, 18, 0, 0, 260);
    glow.addColorStop(0, "rgba(255,214,170,.2)");
    glow.addColorStop(0.4, "rgba(168,142,255,.14)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.scale(1.55, 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const core = ctx.createRadialGradient(300, 210, 10, 300, 210, 150);
    core.addColorStop(0, "rgba(255,186,120,.2)");
    core.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, W, H);
    for (const star of this.galaxyStars || []) {
      const pulse = 0.35 + (0.5 + 0.5 * Math.sin(this.worldTime * star.speed + star.phase)) * 0.65;
      ctx.fillStyle = `rgba(255,244,230,${pulse})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlanetDisk(ctx, photo, cx, cy, radius, fallback, cover = 1.06) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    if (photo) {
      const size = radius * 2 * cover;
      ctx.drawImage(photo, cx - size / 2, cy - size / 2, size, size);
    } else {
      ctx.fillStyle = fallback;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }
    const limb = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius);
    limb.addColorStop(0, "rgba(0,0,0,0)");
    limb.addColorStop(1, "rgba(0,0,0,.28)");
    ctx.fillStyle = limb;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  drawAurora(ctx) {
    const time = this.worldTime || 0;
    const sway = Math.sin(time * 0.22) * 28;
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = this.backgroundStyle.accent;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-30, 168 + sway * 0.3);
    ctx.bezierCurveTo(80, 74 + sway, 210, 226 - sway, 430, 102 + sway * 0.45);
    ctx.stroke();
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-20, 210 - sway * 0.4);
    ctx.bezierCurveTo(120, 150 + sway, 250, 250 - sway * 0.5, 420, 160);
    ctx.stroke();
    ctx.restore();
  }

  drawCloud(ctx, x, y, scale, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale * 0.46);
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(-46, 8, 28, 0, Math.PI * 2);
    ctx.arc(-8, -10, 40, 0, Math.PI * 2);
    ctx.arc(36, 6, 30, 0, Math.PI * 2);
    ctx.arc(68, 12, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawScenery(ctx) {
    const photoStillVisible = this.height < ALTITUDE.clouds + 8
      && this.assets[`background${this.backgroundStyle.spriteIndex}`];
    if (!photoStillVisible && this.height < ALTITUDE.aviation) this.drawDistantSkyline(ctx);
    if (this.height >= ALTITUDE.clouds - 6 && this.height < ALTITUDE.orbit) this.drawCloudSea(ctx);
    this.drawTraffic(ctx);
  }

  drawDistantSkyline(ctx) {
    const fade = clamp(
      1 - Math.max(0, this.height - ALTITUDE.clouds) / 6,
      0,
      1,
    );
    ctx.save();
    ctx.globalAlpha = fade * 0.24;
    ctx.shadowColor = "#5f8190";
    ctx.shadowBlur = 12;
    const base = 646;
    const distant = [72, 112, 84, 138, 96, 124, 78, 108, 66, 94, 76];
    distant.forEach((height, index) => {
      const x = index * 38 - 10;
      ctx.fillStyle = index % 3 === 0 ? "#6d8993" : "#587681";
      ctx.fillRect(x, base - height, 31, height);
    });
    ctx.shadowBlur = 0;
    ctx.globalAlpha = fade * 0.12;
    ctx.fillStyle = "#d9edf0";
    ctx.fillRect(0, base - 5, W, 9);
    ctx.globalAlpha = fade * 0.18;
    ctx.strokeStyle = "#aacbd1";
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i += 1) {
      const x = 18 + i * 61;
      ctx.beginPath();
      ctx.moveTo(x, base - distant[i % distant.length] - 8);
      ctx.lineTo(x, base - distant[i % distant.length] - 20 - (i % 2) * 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCity(ctx) {
    const skylineY = Math.min(650, 548 + this.camera * 0.08);
    const future = this.backgroundStyle.id === "imperialStorm";
    ctx.fillStyle = future ? "rgba(18,48,72,.28)" : "rgba(59,91,101,.18)";
    ctx.beginPath();
    ctx.moveTo(0, skylineY - 90);
    ctx.lineTo(80, skylineY - 170);
    ctx.lineTo(170, skylineY - 108);
    ctx.lineTo(270, skylineY - 196);
    ctx.lineTo(390, skylineY - 86);
    ctx.lineTo(390, skylineY);
    ctx.lineTo(0, skylineY);
    ctx.fill();
    for (let i = 0; i < 9; i += 1) {
      const x = i * 48 - 18;
      const buildingH = (future ? 110 : 70) + ((i * 37) % (future ? 180 : 120));
      ctx.fillStyle = future
        ? ["#12384d", "#1c4d68", "#0d2c3d"][i % 3]
        : ["#547681", "#456873", "#66838a"][i % 3];
      ctx.fillRect(x, skylineY - buildingH, future ? 34 : 40, buildingH);
      ctx.fillStyle = future ? "rgba(98,232,255,.72)" : "rgba(237,224,158,.48)";
      for (let row = 0; row < Math.floor(buildingH / 24); row += 1) {
        for (let col = 0; col < 2; col += 1) {
          if ((row + col + i + Math.floor(this.swingTime)) % 3 !== 0) {
            ctx.fillRect(x + 7 + col * 13, skylineY - buildingH + 10 + row * 22, 5, 7);
          }
        }
      }
    }
    if (!future) return;
    ctx.strokeStyle = "rgba(86,232,255,.55)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const x = ((this.swingTime * (50 + i * 18) + i * 90) % (W + 120)) - 80;
      ctx.beginPath();
      ctx.moveTo(x, 168 + i * 42);
      ctx.lineTo(x + 64, 168 + i * 42);
      ctx.stroke();
    }
  }

  drawCloudSea(ctx) {
    const begin = ALTITUDE.clouds - 6;
    const settled = ALTITUDE.clouds + 2;
    const amount = clamp((this.height - begin) / (settled - begin), 0, 1);
    if (amount <= 0.02) return;
    const high = this.height >= ALTITUDE.aviation;
    const depth = (high ? 0.7 : 0.92) * (0.22 + amount * 0.78);
    const lift = (1 - amount) * 130;
    const flight = this.worldTime;
    ctx.save();
    const horizon = ctx.createLinearGradient(0, 500 + lift, 0, H);
    horizon.addColorStop(0, "rgba(255,255,255,0)");
    horizon.addColorStop(0.28, `rgba(245,252,255,${0.22 * depth})`);
    horizon.addColorStop(1, `rgba(225,242,249,${0.62 * depth})`);
    ctx.fillStyle = horizon;
    ctx.fillRect(0, 490 + lift, W, H);
    if (amount > 0.55) {
      ctx.globalAlpha = clamp((amount - 0.4) / 0.35, 0, 1);
      ctx.strokeStyle = `rgba(255,255,255,${0.1 * depth})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 500 + lift);
      ctx.bezierCurveTo(80, 482 + lift, 132, 510 + lift, 205, 494 + lift);
      ctx.bezierCurveTo(278, 478 + lift, 326, 508 + lift, W, 491 + lift);
      ctx.stroke();
    }
    ctx.restore();
    const count = 2 + Math.round(amount * 4);
    for (let i = 0; i < count; i += 1) {
      const speed = 7 + (i % 3) * 3;
      const x = ((flight * speed + i * 180) % (W + 280)) - 120;
      const y = 548 + lift * 0.55 + (i % 3) * 34 + Math.sin(flight * 0.35 + i) * 4;
      const scale = 0.9 + amount * 0.85 + (i % 3) * 0.16;
      const alpha = (0.16 + amount * 0.42 + (i % 2) * 0.08) * (high ? 0.82 : 1);
      this.drawCloud(ctx, x, y, scale, alpha);
    }
  }

  drawTraffic(ctx) {
    if (this.height >= ALTITUDE.city && this.height < ALTITUDE.aviation) this.drawBirdFlock(ctx);
    if (this.height >= ALTITUDE.aviation && this.height < ALTITUDE.stratosphere) this.drawAirliner(ctx);
    if (this.height >= ALTITUDE.stratosphere && this.height < ALTITUDE.orbit) this.drawWeatherBalloon(ctx);
    if (this.height >= ALTITUDE.orbit && this.height < ALTITUDE.moon) this.drawSatellite(ctx);
    if (this.height >= ALTITUDE.moon && this.height < ALTITUDE.mars) this.drawLander(ctx);
    if (this.height >= ALTITUDE.mars && this.height < ALTITUDE.deep) this.drawProbe(ctx);
    // 旧版固定在深空段的常驻 UFO 已移除：大部分玩家达不到那个高度。
    // 改为进入太空后每隔一段时间就有带彗尾的 UFO 从宇宙深处掠过（见 drawCometUfo）。
    if (this.height >= ALTITUDE.orbit) this.drawCometUfo(ctx);
    if (this.height >= ALTITUDE.comet && this.height < ALTITUDE.rings) this.drawComet(ctx);
    if (this.height >= ALTITUDE.galaxy) this.drawMeteors(ctx);
  }

  travelX(speed, offset = 0) {
    return ((this.worldTime * speed + offset) % (W + 280)) - 140;
  }

  drawBirdFlock(ctx) {
    const bird = this.assets.trafficBird;
    for (let i = 0; i < 4; i += 1) {
      const x = this.travelX(34 + (i % 3) * 6, i * 140);
      const y = 156 + (i % 3) * 28 + Math.sin(this.worldTime * 1.4 + i) * 8;
      const width = 46 + (i % 3) * 10;
      if (bird) {
        const flap = Math.sin(this.worldTime * 8 + i * 1.7);
        const tilt = Math.sin(this.worldTime * 3 + i) * 0.06;
        const height = width * (bird.height / bird.width);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);
        ctx.scale(1, 0.9 + Math.abs(flap) * 0.16);
        ctx.drawImage(bird, -width / 2, -height / 2, width, height);
        ctx.restore();
        ctx.save();
        ctx.translate(x, y - height * 0.16);
        ctx.strokeStyle = `rgba(220,245,255,${0.16 + Math.abs(flap) * 0.2})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-width * 0.48, flap * 2);
        ctx.quadraticCurveTo(-width * 0.2, -8 - flap * 5, 0, flap * 1.5);
        ctx.moveTo(0, flap * 1.5);
        ctx.quadraticCurveTo(width * 0.2, -8 + flap * 5, width * 0.48, flap * 2);
        ctx.stroke();
        ctx.restore();
      }
      else this.drawBird(ctx, x, y, 0.55, i, "#24343d");
    }
  }

  drawTrafficSprite(ctx, image, x, y, width, flip) {
    const height = width * (image.height / image.width);
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(image, -width / 2, -height / 2, width, height);
    ctx.restore();
  }

  drawBird(ctx, x, y, scale, phase, color) {
    const flap = Math.sin(this.swingTime * 13 + phase);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 4.5, flap * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(11, -1, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f0a14a";
    ctx.beginPath();
    ctx.moveTo(14, -1);
    ctx.lineTo(19, 0);
    ctx.lineTo(14, 2);
    ctx.fill();
    ctx.fillStyle = color;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(-1, 0);
      ctx.rotate(side * (0.55 - flap * 0.95));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(18, side * -22, 34, side * -4);
      ctx.quadraticCurveTo(16, side * 4, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawAirliner(ctx) {
    const x = this.travelX(48, 40);
    const y = 188 + Math.sin(this.worldTime * 0.35) * 8;
    const plane = this.assets.trafficPlane;
    if (plane) {
      ctx.save();
      const trail = ctx.createLinearGradient(x - 210, y, x - 70, y);
      trail.addColorStop(0, "rgba(255,255,255,0)");
      trail.addColorStop(1, "rgba(255,255,255,.55)");
      ctx.strokeStyle = trail;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 200, y + 4);
      ctx.lineTo(x - 78, y + 2);
      ctx.stroke();
      ctx.restore();
      this.drawTrafficSprite(ctx, plane, x, y, 168, false);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    const trail = ctx.createLinearGradient(-190, 0, -60, 0);
    trail.addColorStop(0, "rgba(255,255,255,0)");
    trail.addColorStop(1, "rgba(255,255,255,.7)");
    ctx.strokeStyle = trail;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-188, 14);
    ctx.quadraticCurveTo(-120, 8, -68, 5);
    ctx.stroke();
    ctx.fillStyle = "#f7fbff";
    ctx.strokeStyle = "#31556d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 0);
    ctx.quadraticCurveTo(30, -18, -62, -9);
    ctx.lineTo(-70, 9);
    ctx.quadraticCurveTo(28, 18, 86, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d7e1ec";
    ctx.beginPath();
    ctx.moveTo(6, -2);
    ctx.lineTo(-8, -42);
    ctx.lineTo(18, -2);
    ctx.lineTo(-16, 34);
    ctx.lineTo(8, 2);
    ctx.fill();
    ctx.fillStyle = "#de3d3d";
    ctx.beginPath();
    ctx.moveTo(-54, -8);
    ctx.lineTo(-76, -32);
    ctx.lineTo(-46, -2);
    ctx.fill();
    ctx.fillStyle = "#78c7ef";
    for (let i = 0; i < 8; i += 1) ctx.fillRect(-42 + i * 12, -4, 6, 3);
    ctx.fillStyle = Math.sin(this.swingTime * 9) > 0 ? "#ff5d5d" : "#9ad8ff";
    ctx.beginPath();
    ctx.arc(84, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawWeatherBalloon(ctx) {
    const flight = this.worldTime;
    const x = 332 + Math.sin(flight * 0.22) * 8;
    const y = 164 + Math.sin(flight * 0.36) * 4;
    const sway = Math.sin(flight * 0.9) * 2;
    ctx.save();
    ctx.translate(x, y);
    const shade = ctx.createRadialGradient(-12, -14, 3, 2, 2, 38);
    shade.addColorStop(0, "#ffffff");
    shade.addColorStop(0.42, "#e7eef5");
    shade.addColorStop(0.78, "#b7c6d4");
    shade.addColorStop(1, "#7f93a6");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    const limb = ctx.createRadialGradient(-8, -10, 14, 4, 4, 34);
    limb.addColorStop(0, "rgba(255,255,255,0)");
    limb.addColorStop(1, "rgba(62,82,102,.28)");
    ctx.fillStyle = limb;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.72)";
    ctx.beginPath();
    ctx.ellipse(-10, -11, 8, 11, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d5e0ea";
    ctx.beginPath();
    ctx.moveTo(-3, 29);
    ctx.lineTo(3, 29);
    ctx.lineTo(1.5, 36);
    ctx.lineTo(-1.5, 36);
    ctx.fill();
    ctx.strokeStyle = "rgba(52,68,84,.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 36);
    ctx.lineTo(sway, 62);
    ctx.stroke();
    const pod = ctx.createLinearGradient(sway - 7, 62, sway + 7, 74);
    pod.addColorStop(0, "#f7fafc");
    pod.addColorStop(0.55, "#9aafbe");
    pod.addColorStop(1, "#4c6272");
    ctx.fillStyle = pod;
    ctx.fillRect(sway - 7, 62, 14, 10);
    ctx.fillStyle = "#8fd7ea";
    ctx.fillRect(sway - 3, 65, 6, 2);
    ctx.restore();
  }

  drawSatellite(ctx) {
    const flight = this.worldTime;
    const x = 246 + Math.sin(flight * 0.22) * 8;
    const y = 164 + Math.cos(flight * 0.18) * 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.08);
    const panel = (origin) => {
      const cells = ctx.createLinearGradient(origin, -16, origin, 16);
      cells.addColorStop(0, "#0c1830");
      cells.addColorStop(0.45, "#1d3f78");
      cells.addColorStop(1, "#091222");
      ctx.fillStyle = cells;
      ctx.fillRect(origin, -16, 52, 32);
      ctx.strokeStyle = "rgba(150,190,230,.22)";
      ctx.lineWidth = 0.6;
      for (let col = 1; col < 7; col += 1) {
        ctx.beginPath();
        ctx.moveTo(origin + col * 7.4, -16);
        ctx.lineTo(origin + col * 7.4, 16);
        ctx.stroke();
      }
      for (let row = 1; row < 4; row += 1) {
        ctx.beginPath();
        ctx.moveTo(origin, -16 + row * 8);
        ctx.lineTo(origin + 52, -16 + row * 8);
        ctx.stroke();
      }
      ctx.strokeStyle = "#8d7344";
      ctx.lineWidth = 1.1;
      ctx.strokeRect(origin, -16, 52, 32);
    };
    panel(-90);
    panel(38);
    ctx.fillStyle = "#6d5a34";
    ctx.fillRect(-38, -1.2, 22, 2.4);
    ctx.fillRect(16, -1.2, 22, 2.4);
    const bus = ctx.createLinearGradient(-16, -12, 16, 12);
    bus.addColorStop(0, "#f4efe4");
    bus.addColorStop(0.4, "#c6b89a");
    bus.addColorStop(1, "#3e4550");
    ctx.fillStyle = bus;
    this.roundRect(ctx, -16, -11, 32, 22, 5);
    ctx.fill();
    ctx.strokeStyle = "#d9c7a2";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(28, -10);
    ctx.stroke();
    ctx.strokeStyle = "rgba(230,236,240,.85)";
    ctx.beginPath();
    ctx.ellipse(32, -12, 8, 5, -0.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawLander(ctx) {
    const photo = this.assets.trafficLander;
    if (!photo) return;
    const x = 308 + Math.sin(this.worldTime * 0.16) * 4;
    const y = 198 + Math.cos(this.worldTime * 0.12) * 3;
    this.drawTrafficSprite(ctx, photo, x, y, 124, false);
  }

  drawProbe(ctx) {
    const flight = this.worldTime;
    const x = 176 + ((flight * 22) % 180);
    const y = 190 + Math.sin(flight * 0.55) * 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(flight * 0.5) * 0.04);
    const panel = ctx.createLinearGradient(-78, -16, 78, 16);
    panel.addColorStop(0, "#163252");
    panel.addColorStop(0.5, "#3c74b0");
    panel.addColorStop(1, "#122844");
    ctx.fillStyle = panel;
    ctx.fillRect(-78, -14, 36, 28);
    ctx.fillRect(30, -14, 36, 28);
    ctx.strokeStyle = "rgba(198,220,238,.4)";
    ctx.lineWidth = 1;
    for (const side of [-1, 1]) {
      for (let i = 1; i < 4; i += 1) {
        const px = side < 0 ? -78 + i * 9 : 30 + i * 9;
        ctx.beginPath();
        ctx.moveTo(px, -14);
        ctx.lineTo(px, 14);
        ctx.stroke();
      }
    }
    const body = ctx.createLinearGradient(-22, -16, 26, 16);
    body.addColorStop(0, "#f5f8f8");
    body.addColorStop(0.5, "#b7c6ce");
    body.addColorStop(1, "#546874");
    ctx.fillStyle = body;
    this.roundRect(ctx, -22, -15, 44, 30, 4);
    ctx.fill();
    ctx.fillStyle = "#24343c";
    ctx.fillRect(-8, -7, 18, 9);
    ctx.strokeStyle = "#e7eef2";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, -4);
    ctx.lineTo(38, -18);
    ctx.stroke();
    ctx.fillStyle = "#f6f3ea";
    ctx.beginPath();
    ctx.ellipse(40, -18, 9, 5.5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c8b896";
    ctx.stroke();
    ctx.restore();
  }

  drawComet(ctx) {
    const cycle = 20;
    const local = this.worldTime % cycle;
    if (local > 8) return;
    const progress = local / 8;
    const x = 150 + progress * (W - 40);
    const y = 392 - Math.sin(progress * Math.PI) * 18;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.22);
    const dust = ctx.createLinearGradient(4, 0, -150, 6);
    dust.addColorStop(0, "rgba(255,246,230,.7)");
    dust.addColorStop(0.4, "rgba(255,214,160,.18)");
    dust.addColorStop(1, "rgba(255,214,160,0)");
    ctx.fillStyle = dust;
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.quadraticCurveTo(-70, 5, -148, 7);
    ctx.quadraticCurveTo(-72, -3, 3, 0);
    ctx.fill();
    const ion = ctx.createLinearGradient(2, 0, -96, -4);
    ion.addColorStop(0, "rgba(186,216,255,.45)");
    ion.addColorStop(1, "rgba(186,216,255,0)");
    ctx.fillStyle = ion;
    ctx.beginPath();
    ctx.moveTo(1, -0.5);
    ctx.lineTo(-96, -5);
    ctx.lineTo(-96, -3.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fffaf2";
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawMeteors(ctx) {
    for (let i = 0; i < 3; i += 1) {
      const cycle = 5.2 + i * 1.6;
      const local = (this.worldTime + i * 1.4) % cycle;
      if (local > 0.48) continue;
      const progress = local / 0.48;
      const x = 150 + i * 60 + progress * 170;
      const y = 180 + (i % 3) * 70 + progress * 96;
      ctx.save();
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - progress)})`;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(x - 26, y - 14);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,244,220,${1 - progress})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 太空区域周期飞过的带彗尾 UFO：每 18 秒从宇宙深处掠过一次，约 5 秒划完，
  // 尾巴由冷蓝尘埃＋亮青离子尾组成，飞碟随进度由小变大再淡出。纯渲染，不读写判定。
  drawCometUfo(ctx) {
    const cycle = 18;
    const local = this.worldTime % cycle;
    if (local > 5) return;
    const progress = local / 5;
    const ufo = this.assets?.ufoAliens || this.assets?.trafficUfo;
    const x = -70 + progress * (W + 150);
    const y = 188 - Math.sin(progress * Math.PI) * 26;
    const scale = 0.42 + Math.sin(progress * Math.PI) * 0.5;
    const fade = Math.min(1, progress / 0.12, (1 - progress) / 0.14);
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade) * 0.9;
    ctx.translate(x, y);
    ctx.rotate(-0.16);
    // 彗尾：从飞碟后方拖出的两段渐变，越远越淡。
    const tail = ctx.createLinearGradient(0, 0, -150, 10);
    tail.addColorStop(0, "rgba(196,238,255,.55)");
    tail.addColorStop(0.42, "rgba(122,190,255,.2)");
    tail.addColorStop(1, "rgba(90,140,255,0)");
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(-72, 6, -152, 12);
    ctx.quadraticCurveTo(-74, -4, 2, 0);
    ctx.fill();
    const ion = ctx.createLinearGradient(2, 0, -108, -6);
    ion.addColorStop(0, "rgba(226,252,255,.55)");
    ion.addColorStop(1, "rgba(160,220,255,0)");
    ctx.fillStyle = ion;
    ctx.beginPath();
    ctx.moveTo(1, -1);
    ctx.lineTo(-108, -7);
    ctx.lineTo(-108, -3.5);
    ctx.closePath();
    ctx.fill();
    if (ufo?.width) {
      this.drawTrafficSprite(ctx, ufo, 0, 0, 92 * scale, false);
    } else this.drawUfoGlyph(ctx, scale);
    ctx.restore();
  }

  // 兜底飞碟剪影（素材未加载时）。
  drawUfoGlyph(ctx, scale = 1) {
    ctx.save();
    ctx.shadowColor = "#9fe8ff";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#d9fbff";
    ctx.beginPath();
    ctx.ellipse(0, 2, 42 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6d63ff";
    ctx.beginPath();
    ctx.ellipse(0, -3 * scale, 17 * scale, 11 * scale, 0, Math.PI, 0);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#73fff2";
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(-26 * scale + i * 13 * scale, 6 * scale, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 首次突破地球的一次性 UFO 大事件：从宇宙深处飞近 → 放大到占屏一大半 →
  // 若隐若现（明暗呼吸＋闪烁）缓慢自转，玻璃罩里的两个外星人正在交谈 →
  // 冒出幽默气泡夸玩家叠得好 → 停留片刻 → 飞走。只消费 ufoEncounter 生命周期。
  drawUfoEncounter(ctx) {
    const fx = this.ufoEncounter;
    if (!fx) return;
    const q = Math.max(0, Math.min(1, fx.life / fx.total));
    const smooth = (v) => {
      const c = Math.max(0, Math.min(1, v));
      return c * c * (3 - 2 * c);
    };
    const ufo = this.assets?.ufoAliens || this.assets?.trafficUfo;
    if (!ufo?.width) return;
    const t = this.worldTime;
    // 入场 0~0.24：从右上角宇宙深处的小点飞近放大；离场 0.82~1：向左上飞走缩小。
    const enter = smooth(q / 0.24);
    const leave = smooth((q - 0.82) / 0.18);
    const presence = enter * (1 - leave);
    if (presence <= 0.002) return;
    const cx = W * 0.94 - enter * W * 0.44 - leave * W * 0.18;
    const cy = H * 0.16 + enter * H * 0.27 - leave * H * 0.1 + Math.sin(t * 0.9) * 5;
    // 占屏一大半：飞碟宽度接近 W*0.84，外星人特写清晰可见。
    const scale = 0.08 + presence * (0.76 + Math.sin(t * 1.1) * 0.015);
    const width = W * scale;
    // 若隐若现：低频呼吸 + 高频闪烁，最低留一层微光不硬切。
    const breathe = 0.5 + 0.5 * Math.sin(t * 1.7 + Math.sin(t * 0.6));
    const shimmer = 0.86 + 0.14 * Math.sin(t * 7.3);
    const alpha = presence * (0.28 + 0.62 * breathe) * shimmer;
    // 缓慢自转：飞碟本体绕垂直轴轻微摆动（scaleX 压缩）＋整体缓慢倾斜。
    const spin = Math.sin(t * 0.55) * 0.16;
    const tilt = Math.sin(t * 0.38) * 0.05;

    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    // 飞碟背后的冷光雾，像从宇宙深处浮出。
    const veil = ctx.createRadialGradient(cx, cy, 6, cx, cy, width * 0.7);
    veil.addColorStop(0, `rgba(150,224,255,${alpha * 0.16})`);
    veil.addColorStop(1, "rgba(110,170,255,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = veil;
    ctx.beginPath();
    ctx.ellipse(cx, cy, width * 0.7, width * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.scale(Math.cos(spin), 1);
    const height = width * (ufo.height / ufo.width);
    ctx.drawImage(ufo, -width / 2, -height / 2, width, height);
    ctx.restore();
    ctx.restore();
  }

  // 飞碟里两个外星人的幽默夸赞气泡：置于外星人右上方，尖角指向玻璃罩，
  // 双行渐变卡片＋外星头像徽章，只在停留阶段冒出，随呼吸淡入淡出。
  drawUfoBubble(ctx) {
    const fx = this.ufoEncounter;
    if (!fx) return;
    const q = Math.max(0, Math.min(1, fx.life / fx.total));
    if (q < 0.3 || q > 0.78) return;
    const lines = [
      ["Nice塔！我们星系", "刚给它让了条航道。"],
      ["报告总部：这人叠得", "比我们的信号塔还高。"],
      ["再叠两层，我们就得", "收星际过路费啦。"],
    ];
    const index = Math.min(lines.length - 1, Math.floor((q - 0.3) / 0.16));
    const text = lines[index];
    const t = this.worldTime;
    const alpha = Math.min(1, (q - 0.3) / 0.05, (0.78 - q) / 0.08)
      * (0.82 + 0.18 * Math.sin(t * 2.4));
    const cx = W * 0.5;
    const cy = H * 0.43;
    const bw = 186;
    const bh = 66;
    const bx = clamp(cx + W * 0.16, 8, W - bw - 8);
    const by = clamp(cy - 172 + Math.sin(t * 0.8) * 4, 72, 214);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.shadowColor = "rgba(76,194,255,.5)";
    ctx.shadowBlur = 16;
    const bg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    bg.addColorStop(0, "rgba(24,58,96,.96)");
    bg.addColorStop(1, "rgba(28,22,74,.96)");
    ctx.fillStyle = bg;
    this.roundRect(ctx, bx, by, bw, bh, 15);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(138,226,255,.85)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // 顶部高光：细亮线让卡片像半透明星际通讯屏。
    ctx.strokeStyle = "rgba(224,250,255,.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + 16, by + 5);
    ctx.lineTo(bx + bw - 16, by + 5);
    ctx.stroke();
    // 尖角指向左下方的玻璃罩外星人。
    ctx.fillStyle = "rgba(24,58,96,.96)";
    ctx.beginPath();
    ctx.moveTo(bx + 24, by + bh - 2);
    ctx.lineTo(cx + 26, cy - 34);
    ctx.lineTo(bx + 56, by + bh - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(138,226,255,.85)";
    ctx.beginPath();
    ctx.moveTo(bx + 24, by + bh - 2);
    ctx.lineTo(cx + 26, cy - 34);
    ctx.lineTo(bx + 56, by + bh - 2);
    ctx.stroke();
    // 左侧外星头像徽章。
    ctx.fillStyle = "rgba(126,232,214,.18)";
    ctx.beginPath();
    ctx.arc(bx + 26, by + 34, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(150,244,226,.7)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#bff6e6";
    ctx.beginPath();
    ctx.ellipse(bx + 26, by + 32, 8.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#183a4e";
    ctx.beginPath();
    ctx.ellipse(bx + 22.5, by + 31, 2.1, 3.2, -0.3, 0, Math.PI * 2);
    ctx.ellipse(bx + 29.5, by + 31, 2.1, 3.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // 双行对白。
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = "700 13px sans-serif";
    ctx.fillStyle = "#e7fbff";
    ctx.fillText(text[0], bx + 52, by + 24);
    ctx.fillText(text[1], bx + 52, by + 45);
    ctx.restore();
  }

  drawComboMotif(ctx, motif, x, y, size) {
    const s = size;
    ctx.beginPath();
    if (motif === "petal") {
      ctx.moveTo(x, y - s);
      ctx.quadraticCurveTo(x + s * 0.9, y, x, y + s);
      ctx.quadraticCurveTo(x - s * 0.9, y, x, y - s);
      ctx.fill();
    } else if (motif === "wave") {
      ctx.arc(x, y, s, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + s * 0.6, s * 0.7, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    } else if (motif === "leaf") {
      ctx.moveTo(x - s, y + s);
      ctx.quadraticCurveTo(x, y - s, x + s, y + s);
      ctx.quadraticCurveTo(x, y + s * 0.3, x - s, y + s);
      ctx.fill();
    } else if (motif === "ice") {
      for (let k = 0; k < 3; k += 1) {
        const a = (Math.PI * k) / 3;
        ctx.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s);
        ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
      }
      ctx.stroke();
    } else if (motif === "star") {
      for (let k = 0; k < 4; k += 1) {
        const a = (Math.PI * 2 * k) / 4;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * s * 1.6, y + Math.sin(a) * s * 1.6);
      }
      ctx.stroke();
    } else if (motif === "gear") {
      ctx.arc(x, y, s * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (motif === "hex") {
      for (let k = 0; k <= 6; k += 1) {
        const a = (Math.PI * 2 * k) / 6 - Math.PI / 2;
        const px = x + Math.cos(a) * s;
        const py = y + Math.sin(a) * s;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (motif === "bolt") {
      ctx.moveTo(x + s * 0.3, y - s * 1.5);
      ctx.lineTo(x - s * 0.7, y + s * 0.2);
      ctx.lineTo(x + s * 0.1, y + s * 0.2);
      ctx.lineTo(x - s * 0.3, y + s * 1.5);
      ctx.lineTo(x + s * 0.8, y - s * 0.2);
      ctx.lineTo(x, y - s * 0.2);
      ctx.closePath();
      ctx.fill();
    } else if (motif === "feather") {
      ctx.moveTo(x, y - s * 1.5);
      ctx.quadraticCurveTo(x + s, y - s * 0.2, x, y + s);
      ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.2, x, y - s * 1.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x, y + s);
      ctx.stroke();
    } else if (motif === "spark") {
      // 锻打火星：四芒火花，中心留一点白热。
      ctx.moveTo(x, y - s * 1.5); ctx.lineTo(x + s * 0.32, y - s * 0.3);
      ctx.lineTo(x + s * 1.5, y); ctx.lineTo(x + s * 0.32, y + s * 0.3);
      ctx.lineTo(x, y + s * 1.5); ctx.lineTo(x - s * 0.32, y + s * 0.3);
      ctx.lineTo(x - s * 1.5, y); ctx.lineTo(x - s * 0.32, y - s * 0.3);
      ctx.closePath(); ctx.fill();
    } else if (motif === "crown") {
      // 圣殿冠冕：三尖冠＋底缘，金辉主题。
      ctx.moveTo(x - s, y + s * 0.7);
      ctx.lineTo(x - s, y - s * 0.6);
      ctx.lineTo(x - s * 0.4, y - s * 0.05);
      ctx.lineTo(x, y - s * 1.1);
      ctx.lineTo(x + s * 0.4, y - s * 0.05);
      ctx.lineTo(x + s, y - s * 0.6);
      ctx.lineTo(x + s, y + s * 0.7);
      ctx.closePath(); ctx.fill();
    } else if (motif === "air") {
      // 压缩空气涡环：侧向椭圆环＋中心留空，白色气旋主题。
      ctx.ellipse(x, y, s, s * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, s * 0.55, s * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.arc(x, y, s * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 温度插值：heat=1 白热 → heat=0 淬火后的青黑钢，供黑钢锻造叙事共用。
  forgeHeatColor(hot, cold, heat) {
    const h = Math.max(0, Math.min(1, heat));
    const r = Math.round(cold[0] + (hot[0] - cold[0]) * h);
    const g = Math.round(cold[1] + (hot[1] - cold[1]) * h);
    const b = Math.round(cold[2] + (hot[2] - cold[2]) * h);
    return `rgb(${r},${g},${b})`;
  }

  // 锤头砸中箱面的撞击火花：白热接触闪光 + 放射状火星，一眼看懂是「锤子砸下去」。
  // 刻意不画横向弧线（旧版像一条凭空冒出的橙线）。heat 控制火星亮度与冷却。
  drawForgeWeldMark(ctx, x, y, size, alpha, spread = 1, heat = 1) {
    if (alpha <= 0.002) return;
    const h = Math.max(0, Math.min(1, heat));
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalAlpha = alpha;
    // 接触点白热闪光：一小团亮斑，不是一条线。
    const flash = ctx.createRadialGradient(x, y, 0.5, x, y, size * 1.25);
    flash.addColorStop(0, `rgba(255,255,246,${(0.98 * h).toFixed(3)})`);
    flash.addColorStop(0.3, `rgba(255,208,130,${(0.7 * h).toFixed(3)})`);
    flash.addColorStop(0.62, `rgba(255,112,40,${(0.3 * h).toFixed(3)})`);
    flash.addColorStop(1, "rgba(150,36,8,0)");
    ctx.fillStyle = flash;
    ctx.beginPath(); ctx.ellipse(x, y, size * 1.25 * spread, size * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    // 放射状火星：从接触点向外迸射，上半球为主（锤击溅射方向），末端带亮点。
    for (let i = 0; i < 9; i += 1) {
      const a = -Math.PI + (i / 8) * Math.PI;
      const r0 = size * (0.35 + (i % 3) * 0.12);
      const r1 = size * (1.1 + (i % 2) * 0.55) * spread;
      const ex = x + Math.cos(a) * r1;
      const ey = y + Math.sin(a) * r1 * 0.7;
      ctx.strokeStyle = this.forgeHeatColor([255, 140, 60], [90, 120, 130], h);
      ctx.lineWidth = Math.max(1, size * 0.09);
      ctx.globalAlpha = alpha * h * (0.55 + (i % 3) * 0.18);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * 0.7);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.fillStyle = "#fff3d0";
      ctx.beginPath(); ctx.arc(ex, ey, Math.max(1, size * 0.07), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 淬火蒸汽：白热钢遇冷的那一刻，两侧"滋"地喷出白色蒸汽刃，随后翻卷上升消散。
  // 用竖向拉长的软蒸汽团(scale 椭圆渐变)，而不是一团圆灰雾——其余塔吊都是"发光"，
  // 只有黑钢是"冒汽"，这是它独有的物理质感。
  drawForgeQuench(ctx, x, y, size, alpha, progress) {
    if (alpha <= 0.002) return;
    ctx.save();
    const rise = Math.max(0, Math.min(1, progress));
    // ① 淬火瞬间：钢口两侧横向喷出的两股蒸汽刃，快进快出。
    if (rise < 0.36) {
      const burst = Math.min(1, rise / 0.1) * Math.max(0, (0.36 - rise) / 0.26);
      for (const dir of [-1, 1]) {
        const px = x + dir * size * (0.45 + rise * 1.6);
        const py = y - size * 0.12 - rise * size * 0.34;
        const rx = size * (0.7 + rise * 1.3);
        const ry = size * (0.16 + rise * 0.16);
        const a = alpha * burst * 0.72;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(250,253,255,${a.toFixed(3)})`);
        g.addColorStop(0.5, `rgba(224,238,248,${(a * 0.4).toFixed(3)})`);
        g.addColorStop(1, "rgba(210,230,242,0)");
        ctx.fillStyle = g;
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    // ② 上升蒸汽：八团竖向拉长的软蒸汽错落翻卷，越高越大越淡。
    const puffs = 8;
    for (let i = 0; i < puffs; i += 1) {
      const q = (i + 0.5) / puffs;
      const local = Math.max(0, Math.min(1, (rise - q * 0.24) / (1 - q * 0.24)));
      if (local <= 0) continue;
      const drift = Math.sin(i * 2.6 + rise * 3.2) * size * (0.22 + q * 0.7);
      const px = x + drift;
      const py = y - size * (0.12 + q * 1.9) - local * size * 1.4;
      const rx = size * (0.36 + q * 0.62 + local * 0.4);
      const ry = size * (0.5 + q * 0.85 + local * 0.65);
      const a = alpha * (1 - local) * (1 - local) * (0.52 - q * 0.2);
      if (a <= 0.004) continue;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(248,252,255,${a.toFixed(3)})`);
      g.addColorStop(0.5, `rgba(216,234,246,${(a * 0.45).toFixed(3)})`);
      g.addColorStop(1, "rgba(200,222,238,0)");
      ctx.fillStyle = g;
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // 蒸汽里未熄的余烬：随淬火推进向上飘、逐渐熄灭。
    ctx.fillStyle = "#ff9a4a";
    for (let i = 0; i < 4; i += 1) {
      const ember = Math.max(0, 1 - rise * 1.5);
      if (ember <= 0.02) break;
      const px = x + Math.sin(i * 3.1 + rise * 4) * size * 0.8;
      const py = y - size * (0.3 + rise * (0.8 + i * 0.25));
      ctx.globalAlpha = alpha * ember * 0.85;
      ctx.beginPath(); ctx.arc(px, py, 1 + (i % 2) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 每 5 次锤击的加强：一记重锤把箱面砸出一圈又粗又亮的强气浪，向四周扩散。
  // 12 段近连续的厚气流带（波锋白热→橙红→透明渐变）+ 波前厚弧 + 翻卷气流 + 径向推力线
  // + 触发瞬间白核 + 滞后余波 + 掀起的火星，做出"空气被锤头狠狠推开"的体积感。
  // 刻意不做细的均匀闭合发光环：靠厚度、翻卷、明暗与分段缺口区分于其他塔吊的"光圈"。
  // progress 0→1 扩散殆尽，alpha 由命中层按生命周期淡入淡出。只消费传入参数。
  drawForgePulse(ctx, x, y, progress, alpha) {
    if (alpha <= 0.002 || progress <= 0 || progress >= 1) return;
    const p = Math.max(0, Math.min(1, progress));
    const ease = 1 - (1 - p) * (1 - p);       // 先猛后缓的冲击波锋面
    const r = 16 + ease * 150;                // 波前半径 16 → 166，扩散更远
    const band = 62 * (1 - p * 0.48) + 12;    // 气浪厚度 74 → 42，粗大厚实
    const fade = alpha * (1 - p * 0.32);      // 消散更慢，后期仍明显
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.68);                       // 沿箱面透视压扁，但保留体积

    const rin = Math.max(3, r - band);
    const rout = r + band * 0.42;

    // ① 一圈粗厚的气流带：12 段近连续（每段留极小缺口），白热波锋在外、橙红在内。
    const segs = 12;
    for (let i = 0; i < segs; i += 1) {
      const a0 = (Math.PI * 2 * i) / segs + 0.012 + p * 0.1;
      const a1 = a0 + (Math.PI * 2 / segs) * 0.94;
      const wob = 1 + Math.sin(i * 2.1 + p * 4) * 0.06;
      const rinI = rin * wob;
      const routI = rout * wob;
      const g = ctx.createRadialGradient(0, 0, rinI, 0, 0, routI);
      g.addColorStop(0, `rgba(255,96,32,${(fade * 0.18).toFixed(3)})`);
      g.addColorStop(0.28, `rgba(255,140,56,${(fade * 0.78).toFixed(3)})`);
      g.addColorStop(0.62, `rgba(255,226,170,${(fade * 0.96).toFixed(3)})`);
      g.addColorStop(0.86, `rgba(255,252,240,${fade.toFixed(3)})`);
      g.addColorStop(1, "rgba(255,246,222,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, routI, a0, a1);
      ctx.arc(0, 0, rinI, a1, a0, true);
      ctx.closePath();
      ctx.fill();
    }

    // ② 波前锋面：厚白热弧压在外缘，是空气壁最亮的部分。
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i += 1) {
      const a0 = (Math.PI * 2 * i) / 9 + 0.06 + p * 0.16;
      const a1 = a0 + (Math.PI * 2 / 9) * 0.62;
      ctx.strokeStyle = `rgba(255,253,246,${(fade * 0.95).toFixed(3)})`;
      ctx.lineWidth = Math.max(2, 12 * (1 - p * 0.6));
      ctx.beginPath();
      ctx.arc(0, 0, rout - band * 0.08, a0, a1);
      ctx.stroke();
    }

    // ③ 翻卷气流：外缘厚弧向内回卷，制造翻滚层次，避免平滑光圈。
    for (let i = 0; i < 7; i += 1) {
      const a = (Math.PI * 2 * i) / 7 + p * 0.5;
      ctx.strokeStyle = `rgba(255,214,166,${(fade * 0.7).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 5 * (1 - p * 0.5));
      ctx.beginPath();
      ctx.arc(0, 0, rout + band * 0.14, a - 0.34, a + 0.18);
      ctx.stroke();
    }

    // ④ 径向推力线：只在气流段的后缘冲出细线，长短不齐，不做等距车轮辐条。
    for (let i = 0; i < 9; i += 1) {
      if (i % 3 === 1) continue; // 留空档，打散规整感
      const a = (Math.PI * 2 * i) / 9 + 0.1 + p * 0.2 + Math.sin(i * 4.3) * 0.09;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const reach = (0.45 + (i % 3) * 0.22) * band;
      ctx.strokeStyle = `rgba(255,190,120,${(fade * 0.5).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, 2.6 * (1 - p * 0.5));
      ctx.beginPath();
      ctx.moveTo(c * (r - reach * 0.5), s * (r - reach * 0.5));
      ctx.lineTo(c * (r + reach * 0.6), s * (r + reach * 0.6));
      ctx.stroke();
    }

    // ⑤ 触发瞬间白核：刚炸开时中心一团白热闪光，随后被气浪带推开。
    if (p < 0.32) {
      const k = 1 - p / 0.32;
      const rg = ctx.createRadialGradient(0, 0, 1, 0, 0, band * 1.5);
      rg.addColorStop(0, `rgba(255,255,250,${(alpha * k * 0.95).toFixed(3)})`);
      rg.addColorStop(0.5, `rgba(255,232,190,${(alpha * k * 0.5).toFixed(3)})`);
      rg.addColorStop(1, "rgba(255,180,110,0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, band * 1.5, 0, Math.PI * 2); ctx.fill();
    }

    // ⑥ 滞后余波：慢半拍的第二圈（分段），让这一锤很重、有余响。
    const p2 = Math.max(0, p - 0.2);
    if (p2 > 0) {
      const r2 = 16 + (1 - (1 - p2) * (1 - p2)) * 180;
      ctx.strokeStyle = `rgba(255,232,196,${(alpha * (1 - p2) * 0.5).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, 6 * (1 - p2));
      for (let i = 0; i < 8; i += 1) {
        const a0 = (Math.PI * 2 * i) / 8 + p2 * 0.25;
        ctx.beginPath(); ctx.arc(0, 0, r2, a0, a0 + 0.5); ctx.stroke();
      }
    }

    // ⑦ 被气浪掀起的火星：沿外缘抛出，说明气浪是砸出来的。
    ctx.fillStyle = `rgba(255,224,170,${(fade * 0.95).toFixed(3)})`;
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12 + p * 0.6;
      const rr = rout + Math.sin(i * 2.3) * band * 0.9;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, Math.max(1, 3.2 * (1 - p)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 打铁匠（黑钢熔炉专属）：站在箱子左侧，侧脸 profile 朝右方（对着箱子）抡大锤砸箱。
  // 可爱精致风：圆润身形、大眼高光、蓬松络腮胡、护目镜+红头巾、围裙口袋、金属高光大锤。
  // 统一深色描边 + 渐变 + 高光，避免粗糙色块。只消费传入参数，不读游戏状态。
  // x,y=脚底站位，size=身高，swing 0=举锤 1=砸到箱口。
  drawForgeSmith(ctx, x, y, size, alpha, swing) {
    if (alpha <= 0.002) return;
    const h = size;
    const s = Math.min(1, Math.max(0, swing));
    const ink = "#4a2c20";
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // 站桩固定：只让手臂挥锤，身体不位移，避免挥锤时整个人穿进箱子。
    ctx.translate(0, h * 0.012 * Math.sin(s * Math.PI));

    const skin = "#e0a473";
    const skinShade = "#c07f50";
    const skinLight = "#f5c9a0";
    const beard = "#8c4a2c";
    const beardLight = "#b46a40";
    const apronDark = "#6d4024";
    const shirt = "#7a4636";
    const pants = "#4a4a58";
    const boot = "#232028";
    const ironDark = "#39424c";
    const leather = "#8c5230";
    const gold = "#e8c46a";

    const skinGrad = ctx.createLinearGradient(-h * 0.3, -h * 0.7, h * 0.3, 0);
    skinGrad.addColorStop(0, skinLight);
    skinGrad.addColorStop(1, skin);
    const apronGrad = ctx.createLinearGradient(-h * 0.2, -h * 0.5, h * 0.2, -h * 0.1);
    apronGrad.addColorStop(0, "#c08048");
    apronGrad.addColorStop(1, "#a96a3c");
    const ironGrad = ctx.createLinearGradient(-h * 0.1, -h * 0.15, h * 0.16, h * 0.15);
    ironGrad.addColorStop(0, "#aeb8c2");
    ironGrad.addColorStop(0.4, "#5b6672");
    ironGrad.addColorStop(1, ironDark);

    // 远侧腿 + 靴（色深）；近侧腿 + 圆头靴（侧步站稳）
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, h * 0.018);
    ctx.fillStyle = "#3a3946";
    this.roundRect(ctx, -h * 0.23, -h * 0.28, h * 0.21, h * 0.28, h * 0.05); ctx.fill(); ctx.stroke();
    ctx.fillStyle = boot;
    this.roundRect(ctx, -h * 0.23, -h * 0.08, h * 0.24, h * 0.1, h * 0.035); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pants;
    this.roundRect(ctx, h * 0.0, -h * 0.28, h * 0.22, h * 0.28, h * 0.05); ctx.fill(); ctx.stroke();
    ctx.fillStyle = boot;
    this.roundRect(ctx, h * 0.0, -h * 0.08, h * 0.25, h * 0.1, h * 0.035); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    this.roundRect(ctx, h * 0.02, -h * 0.07, h * 0.12, h * 0.02, h * 0.01); ctx.fill();

    // 躯干侧视：背在左略弓、胸在右鼓起，圆润轮廓 + 深色描边
    ctx.fillStyle = shirt;
    ctx.lineWidth = Math.max(1, h * 0.02);
    ctx.beginPath();
    ctx.moveTo(-h * 0.2, -h * 0.62);
    ctx.quadraticCurveTo(h * 0.16, -h * 0.66, h * 0.3, -h * 0.58);
    ctx.quadraticCurveTo(h * 0.38, -h * 0.44, h * 0.29, -h * 0.26);
    ctx.lineTo(-h * 0.18, -h * 0.24);
    ctx.quadraticCurveTo(-h * 0.3, -h * 0.42, -h * 0.2, -h * 0.62);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.ellipse(h * 0.14, -h * 0.55, h * 0.13, h * 0.09, -0.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // 皮围裙侧视前片：圆角 + 口袋 + 缝线 + 铜扣腰带
    ctx.fillStyle = apronGrad;
    ctx.beginPath();
    ctx.moveTo(-h * 0.08, -h * 0.5);
    ctx.lineTo(h * 0.24, -h * 0.5);
    ctx.quadraticCurveTo(h * 0.3, -h * 0.32, h * 0.28, -h * 0.16);
    ctx.lineTo(-h * 0.16, -h * 0.16);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = apronDark; ctx.lineWidth = Math.max(1, h * 0.014);
    ctx.beginPath(); ctx.moveTo(0, -h * 0.46); ctx.lineTo(h * 0.02, -h * 0.18); ctx.stroke();
    ctx.fillStyle = "#c08248";
    this.roundRect(ctx, h * 0.04, -h * 0.36, h * 0.14, h * 0.12, h * 0.02); ctx.fill(); ctx.stroke();
    ctx.fillStyle = leather;
    this.roundRect(ctx, -h * 0.13, -h * 0.34, h * 0.38, h * 0.07, h * 0.02); ctx.fill(); ctx.stroke();
    ctx.fillStyle = gold;
    this.roundRect(ctx, h * 0.08, -h * 0.335, h * 0.06, h * 0.045, h * 0.01); ctx.fill(); ctx.stroke();

    // 侧脸 profile（朝右）：后脑在左、额头/鼻尖/下巴在右，只画近侧一只大眼。
    const hy = -h * 0.8;
    const r = h * 0.2;
    ctx.fillStyle = skinGrad;
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, h * 0.02);
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, hy - r * 0.35);
    ctx.quadraticCurveTo(-r * 1.05, hy - r * 1.1, -r * 0.1, hy - r * 1.12);
    ctx.quadraticCurveTo(r * 0.65, hy - r * 1.05, r * 0.8, hy - r * 0.5);
    ctx.quadraticCurveTo(r * 0.95, hy - r * 0.25, r * 0.92, hy - r * 0.08);
    ctx.lineTo(r * 1.15, hy + r * 0.22);   // 鼻尖
    ctx.lineTo(r * 0.88, hy + r * 0.36);   // 鼻下
    ctx.quadraticCurveTo(r * 0.8, hy + r * 0.45, r * 0.78, hy + r * 0.6);
    ctx.lineTo(r * 0.72, hy + r * 0.92);   // 下巴
    ctx.quadraticCurveTo(r * 0.3, hy + r * 1.08, -r * 0.25, hy + r * 0.95);
    ctx.quadraticCurveTo(-r * 0.95, hy + r * 0.75, -r * 1.0, hy + r * 0.05);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // 耳朵（侧视在头中部偏后）
    ctx.fillStyle = skinShade;
    ctx.beginPath(); ctx.ellipse(-r * 0.15, hy + r * 0.2, r * 0.22, r * 0.3, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = skinLight;
    ctx.beginPath(); ctx.ellipse(-r * 0.12, hy + r * 0.2, r * 0.1, r * 0.16, 0.2, 0, Math.PI * 2); ctx.fill();
    // 大眼（白底 + 瞳孔 + 高光点，可爱）
    ctx.fillStyle = "#fff9ee";
    ctx.beginPath(); ctx.ellipse(r * 0.5, hy + r * 0.02, r * 0.2, r * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#3b2a22";
    ctx.beginPath(); ctx.arc(r * 0.56, hy + r * 0.04, r * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(r * 0.5, hy - r * 0.04, r * 0.045, 0, Math.PI * 2); ctx.fill();
    // 腮红：圆润可爱的标志，淡粉半透明
    ctx.fillStyle = "rgba(240,120,110,0.42)";
    ctx.beginPath(); ctx.ellipse(r * 0.34, hy + r * 0.36, r * 0.16, r * 0.1, -0.2, 0, Math.PI * 2); ctx.fill();
    // 粗眉 + 圆鼻头
    ctx.strokeStyle = beard; ctx.lineWidth = h * 0.03;
    ctx.beginPath(); ctx.moveTo(r * 0.28, hy - r * 0.32); ctx.quadraticCurveTo(r * 0.5, hy - r * 0.4, r * 0.72, hy - r * 0.24); ctx.stroke();
    ctx.fillStyle = skinShade;
    ctx.beginPath(); ctx.arc(r * 1.08, hy + r * 0.24, r * 0.1, 0, Math.PI * 2); ctx.fill();
    // 蓬松络腮胡（侧视腮帮→下巴，分绺 + 浅棕高光）
    ctx.fillStyle = beard;
    ctx.strokeStyle = "#5e301c"; ctx.lineWidth = Math.max(1, h * 0.014);
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, hy + r * 0.42);
    ctx.quadraticCurveTo(-r * 0.5, hy + r * 0.85, -r * 0.1, hy + r * 1.02);
    ctx.quadraticCurveTo(r * 0.45, hy + r * 1.18, r * 0.75, hy + r * 0.88);
    ctx.quadraticCurveTo(r * 0.9, hy + r * 0.7, r * 0.78, hy + r * 0.52);
    ctx.quadraticCurveTo(r * 0.5, hy + r * 0.68, r * 0.2, hy + r * 0.58);
    ctx.quadraticCurveTo(-r * 0.1, hy + r * 0.5, -r * 0.35, hy + r * 0.42);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = beardLight; ctx.lineWidth = h * 0.016;
    ctx.beginPath(); ctx.moveTo(-r * 0.15, hy + r * 0.62); ctx.quadraticCurveTo(r * 0.2, hy + r * 0.88, r * 0.55, hy + r * 0.82); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.3, hy + r * 0.72); ctx.quadraticCurveTo(r * 0.6, hy + r * 0.8, r * 0.72, hy + r * 0.66); ctx.stroke();
    ctx.strokeStyle = "#5e301c"; ctx.lineWidth = h * 0.014;
    ctx.beginPath(); ctx.moveTo(r * 0.72, hy + r * 0.5); ctx.quadraticCurveTo(r * 0.84, hy + r * 0.55, r * 0.9, hy + r * 0.48); ctx.stroke();
    // 护目镜（侧视一只镜片 + 绕后脑皮带 + 蓝镜片反光）
    ctx.strokeStyle = leather; ctx.lineWidth = h * 0.05;
    ctx.beginPath(); ctx.moveTo(r * 0.3, hy - r * 0.82); ctx.quadraticCurveTo(-r * 0.4, hy - r * 1.05, -r * 0.92, hy - r * 0.5); ctx.stroke();
    ctx.fillStyle = "#6b4326";
    ctx.beginPath(); ctx.arc(r * 0.3, hy - r * 0.8, r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8fd4e8";
    ctx.beginPath(); ctx.arc(r * 0.3, hy - r * 0.8, r * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = gold; ctx.lineWidth = h * 0.018;
    ctx.beginPath(); ctx.arc(r * 0.3, hy - r * 0.8, r * 0.32, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.ellipse(r * 0.22, hy - r * 0.9, r * 0.09, r * 0.05, -0.5, 0, Math.PI * 2); ctx.fill();
    // 红头巾 + 后脑飘带（可爱点睛）
    ctx.fillStyle = "#b8433a";
    ctx.strokeStyle = "#7a2a24"; ctx.lineWidth = Math.max(1, h * 0.014);
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, hy - r * 0.5);
    ctx.quadraticCurveTo(-r * 0.9, hy - r * 1.18, 0, hy - r * 1.2);
    ctx.quadraticCurveTo(r * 0.5, hy - r * 1.15, r * 0.6, hy - r * 0.9);
    ctx.quadraticCurveTo(0, hy - r * 1.0, -r * 0.95, hy - r * 0.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, hy - r * 0.55);
    ctx.quadraticCurveTo(-r * 1.4, hy - r * 0.3, -r * 1.5, hy + r * 0.1);
    ctx.quadraticCurveTo(-r * 1.15, hy - r * 0.15, -r * 0.8, hy - r * 0.35);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // 远侧臂（身后，色深圆润）
    ctx.strokeStyle = ink; ctx.lineWidth = h * 0.12;
    ctx.beginPath(); ctx.moveTo(-h * 0.12, -h * 0.56); ctx.lineTo(-h * 0.22, -h * 0.34); ctx.stroke();
    ctx.strokeStyle = skinShade; ctx.lineWidth = h * 0.1;
    ctx.beginPath(); ctx.moveTo(-h * 0.12, -h * 0.56); ctx.lineTo(-h * 0.22, -h * 0.34); ctx.stroke();

    // 近侧挥锤臂 + 大铁锤：肩为支点，锤头从左上(-2.2)抡向右侧箱口(0.55)。
    const shoulderX = h * 0.14;
    const shoulderY = -h * 0.56;
    const angle = -2.2 + s * 3.0;
    const armLen = h * 0.26;
    const grip = h * 0.14;
    const blade = h * 0.3;
    const hx = shoulderX + Math.cos(angle) * (armLen + blade);
    const hammerY = shoulderY + Math.sin(angle) * (armLen + blade);
    const gx = shoulderX + Math.cos(angle) * armLen;
    const gy = shoulderY + Math.sin(angle) * armLen;
    const gripX = shoulderX + Math.cos(angle) * (armLen - grip);
    const gripY = shoulderY + Math.sin(angle) * (armLen - grip);
    // 粗木锤柄（深描边 + 木色 + 高光）
    ctx.strokeStyle = ink; ctx.lineWidth = h * 0.085;
    ctx.beginPath(); ctx.moveTo(gripX, gripY); ctx.lineTo(hx + Math.cos(angle) * h * 0.06, hammerY + Math.sin(angle) * h * 0.06); ctx.stroke();
    ctx.strokeStyle = "#8b5a34"; ctx.lineWidth = h * 0.065;
    ctx.beginPath(); ctx.moveTo(gripX, gripY); ctx.lineTo(hx + Math.cos(angle) * h * 0.06, hammerY + Math.sin(angle) * h * 0.06); ctx.stroke();
    // 肌肉臂：深描边打底 + 皮肤色覆盖，圆润泡泡臂
    ctx.strokeStyle = ink; ctx.lineWidth = h * 0.21;
    ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY); ctx.lineTo(gx, gy); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = h * 0.18;
    ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY); ctx.lineTo(gx, gy); ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(gx, gy, h * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, h * 0.016);
    ctx.beginPath(); ctx.arc(gx, gy, h * 0.08, 0, Math.PI * 2); ctx.stroke();
    // 方形大铁锤：金属渐变 + 高光棱面 + 白热锤面 + 描边
    ctx.save();
    ctx.translate(hx, hammerY);
    ctx.rotate(angle);
    ctx.fillStyle = ironGrad;
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, h * 0.018);
    this.roundRect(ctx, -h * 0.1, -h * 0.15, h * 0.26, h * 0.3, h * 0.03); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    this.roundRect(ctx, -h * 0.06, -h * 0.12, h * 0.05, h * 0.24, h * 0.015); ctx.fill();
    ctx.fillStyle = "#ff9a4a";
    this.roundRect(ctx, h * 0.11, -h * 0.15, h * 0.07, h * 0.3, h * 0.02); ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  drawCelebrationBirds(ctx) {
    for (let i = 0; i < 5; i += 1) {
      const x = this.travelX(90, i * 64);
      const y = 300 + Math.sin(this.swingTime * 3 + i) * 36 + i * 18;
      this.drawBird(ctx, x, y, 1.15, i * 1.3, i % 2 ? "#1d4f86" : "#163246");
    }
  }

  drawGallopingBeast(ctx, kind) {
    const stride = this.swingTime * (kind === "tiger" ? 6.5 : 5.2);
    const bounce = Math.abs(Math.sin(stride));
    const x = ((this.swingTime * (kind === "tiger" ? 78 : 64)) % (W + 160)) - 80;
    const y = 300 - bounce * (kind === "tiger" ? 54 : 24);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(kind === "tiger" ? -bounce * 0.18 : 0);
    ctx.fillStyle = kind === "tiger" ? "#f4f1ea" : "#fbf7f1";
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    if (kind === "tiger") {
      ctx.strokeStyle = "#242424";
      ctx.lineWidth = 3;
      for (const stripe of [-18, -6, 8, 18]) {
        ctx.beginPath();
        ctx.moveTo(stripe, -10);
        ctx.quadraticCurveTo(stripe + 5, 0, stripe - 3, 10);
        ctx.stroke();
      }
    }
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i += 1) {
      const leg = Math.sin(stride + i * Math.PI / 2);
      ctx.strokeStyle = kind === "tiger" ? "#2a2a2a" : "#d9d0c2";
      ctx.beginPath();
      ctx.moveTo(-18 + (i % 2) * 30, 8);
      ctx.quadraticCurveTo(-16 + (i % 2) * 30, 18, -22 + (i % 2) * 36 + leg * 14, 32);
      ctx.stroke();
    }
    ctx.fillStyle = kind === "tiger" ? "#f7f4ee" : "#fffaf3";
    ctx.beginPath();
    ctx.ellipse(34, -8, 13, 9, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c1916";
    ctx.beginPath();
    ctx.arc(39, -10, 1.5, 0, Math.PI * 2);
    ctx.fill();
    if (kind === "deer") {
      ctx.strokeStyle = "#c6a15a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, -15);
      ctx.lineTo(22, -34);
      ctx.lineTo(14, -24);
      ctx.moveTo(38, -15);
      ctx.lineTo(46, -34);
      ctx.lineTo(52, -24);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ef8740";
      ctx.beginPath();
      ctx.arc(45, -4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = kind === "tiger" ? "#f4f1ea" : "#fffaf3";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-32, -2);
    ctx.quadraticCurveTo(-48, -14 + Math.sin(this.swingTime * 9) * 10, -58, 6);
    ctx.stroke();
    ctx.restore();
  }

  drawLivingPhoenix(ctx) {
    const orbit = this.swingTime * 0.85;
    const x = W / 2 + Math.cos(orbit) * 118;
    const y = 320 + Math.sin(orbit * 2) * 78;
    const flap = Math.sin(this.swingTime * 10);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(orbit) * 0.3);
    for (let i = 0; i < 6; i += 1) {
      ctx.strokeStyle = i % 2 ? "#ffb347" : "#ff4528";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.quadraticCurveTo(-34 - i * 5, 12 + Math.sin(this.swingTime * 8 + i) * 14, -58 - i * 3, 20 + i * 7);
      ctx.stroke();
    }
    ctx.fillStyle = "#ff732c";
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.35 + flap * 0.95));
      const wing = ctx.createLinearGradient(0, 0, side * 70, -30);
      wing.addColorStop(0, "#ffd15c");
      wing.addColorStop(1, "#ff3d1f");
      ctx.fillStyle = wing;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * 34, -42, side * 72, -8 + flap * 12);
      ctx.quadraticCurveTo(side * 30, 12, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#ffe7a2";
    ctx.beginPath();
    ctx.arc(16, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a130c";
    ctx.beginPath();
    ctx.arc(18, -2, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd27a";
    for (let i = 0; i < 7; i += 1) {
      const life = (this.swingTime * 1.6 + i / 7) % 1;
      ctx.globalAlpha = 1 - life;
      ctx.beginPath();
      ctx.arc(-18 - life * 52, Math.sin(this.swingTime * 7 + i) * 16, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawLivingDragon(ctx) {
    const count = 26;
    const points = [];
    const travel = (this.swingTime * 0.18) % 1;
    for (let i = 0; i < count; i += 1) {
      const along = (i / (count - 1)) * 0.78 + travel;
      const wrapped = along % 1;
      points.push({
        x: W / 2 + Math.sin(wrapped * Math.PI * 4 + this.swingTime) * (34 + i),
        y: 575 - wrapped * 430,
      });
    }
    for (let i = 0; i < count - 1; i += 1) {
      const point = points[i];
      const next = points[i + 1];
      const radius = 8 + ((count - i) / count) * 10;
      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.rotate(Math.atan2(next.y - point.y, next.x - point.x));
      ctx.fillStyle = i % 2 ? "#0f6a49" : "#18845b";
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.35, radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e8c56d";
      ctx.beginPath();
      ctx.ellipse(2, radius * 0.18, radius * 0.72, radius * 0.24, 0, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = "#d23b32";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2, -radius * 0.45);
      ctx.quadraticCurveTo(7, -radius - Math.sin(this.swingTime * 8 + i) * 6, 1, -radius * 0.2);
      ctx.stroke();
      if (i % 6 === 3) {
        const reach = Math.sin(this.swingTime * 6 + i) * 7;
        ctx.strokeStyle = "#f0d48a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, radius * 0.5);
        ctx.lineTo(-10, radius + 8 + reach);
        ctx.moveTo(2, radius * 0.5);
        ctx.lineTo(9, radius + 6);
        ctx.stroke();
      }
      ctx.restore();
    }
    const head = points[count - 1];
    const neck = points[count - 2];
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(Math.atan2(head.y - neck.y, head.x - neck.x));
    ctx.fillStyle = "#18845b";
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.quadraticCurveTo(8, -18, -14, -11);
    ctx.lineTo(-18, 9);
    ctx.quadraticCurveTo(8, 16, 24, 0);
    ctx.fill();
    const bite = Math.abs(Math.sin(this.swingTime * 3.5)) * 0.45;
    ctx.save();
    ctx.rotate(bite);
    ctx.fillStyle = "#0e5c40";
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.lineTo(20, 6);
    ctx.lineTo(4, 11);
    ctx.fill();
    ctx.fillStyle = "#fff6d8";
    ctx.fillRect(10, 4, 2, 4);
    ctx.fillRect(14, 4, 2, 4);
    ctx.restore();
    ctx.fillStyle = Math.sin(this.swingTime * 2) > 0.92 ? "#18845b" : "#ffe56a";
    ctx.beginPath();
    ctx.ellipse(3, -5, 3.4, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a1208";
    ctx.beginPath();
    ctx.arc(4, -5, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#efc86a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.quadraticCurveTo(-10, -28, -18, -18);
    ctx.moveTo(4, -11);
    ctx.quadraticCurveTo(10, -30, 18, -16);
    ctx.stroke();
    ctx.strokeStyle = "#f4e2aa";
    ctx.beginPath();
    ctx.moveTo(16, 1);
    ctx.quadraticCurveTo(34, 10 + Math.sin(this.swingTime * 5) * 8, 46, -6);
    ctx.moveTo(16, 5);
    ctx.quadraticCurveTo(32, 18, 44, 14 + Math.cos(this.swingTime * 5) * 6);
    ctx.stroke();
    ctx.strokeStyle = "#d23b32";
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-10, -6 + i * 3);
      ctx.quadraticCurveTo(-24, -8 + Math.sin(this.swingTime * 7 + i) * 9, -30, 6 + i * 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawArrival() {}

  drawZoneBanner(ctx) {
    if (!this.zoneBanner) return;
    const intro = clamp((1 - this.zoneBanner.time / this.zoneBanner.duration) / 0.16, 0, 1);
    ctx.save();
    ctx.globalAlpha = clamp(this.zoneBanner.time / 0.35, 0, 1) * intro;
    ctx.translate(W / 2, BOOM_Y + this.chromeShift() + 46);
    ctx.fillStyle = "rgba(5,16,28,.88)";
    ctx.strokeStyle = "#f2d48a";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, -108, -18, 216, 36, 12);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff7df";
    ctx.font = "800 16px sans-serif";
    ctx.fillText(this.zoneBanner.title, 0, -2);
    ctx.fillStyle = "#d7eef6";
    ctx.font = "600 11px sans-serif";
    ctx.fillText(this.zoneBanner.caption, 0, 14);
    ctx.restore();
  }

  craneArtworkLayout(image) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) return null;
    const profile = CRANE_LAYOUTS[this.craneStyle.spriteIndex] || {};
    const sourceScale = width / 720;
    const mastX = profile.mastX * sourceScale;
    const jibRight = profile.jibRight * sourceScale;
    const boomY = profile.boomY * sourceScale;
    // 首页 idle 展示：塔臂向右加长、塔身向上顶到屏幕顶部，让首屏塔吊更饱满。
    // 只改素材投影的视觉参数；落点判定仍用固定的 ROPE_ANCHOR_X / ROPE_LENGTH，
    // 不受这里影响。进入游戏后恢复常规比例，不会出现判定与画面错位。
    const idle = this.state === "idle";
    const jibTarget = idle ? Math.min(W - 8, JIB_RIGHT + 36) : JIB_RIGHT;
    // 首页与游戏内使用同一个塔臂高度：首页不再单独上移，游戏内也不再顶着空白天空。
    const boomBase = idle ? Math.max(42, BOOM_Y) : BOOM_Y;
    const scale = (jibTarget - MAST_LEFT) / Math.max(1, jibRight - mastX);
    const lift = this.chromeShift();
    // 素材最上方（火焰/塔帽）必须完整留在画布里；只允许把整张图下移几像素，
    // 塔臂视觉高度几乎不变，判定仍走固定吊点，不会错位。
    const topInk = CRANE_TOP_INK[this.craneStyle.spriteIndex] ?? 100;
    const destY = Math.max(boomBase + lift - boomY * scale, 8 + lift - topInk * scale);
    const boomDepth = profile.boomDepth * sourceScale;
    const layout = {
      scale,
      destX: MAST_LEFT - mastX * scale,
      destY,
      width,
      height,
      jibScreenTop: destY + (boomY - boomDepth * 0.5) * scale,
      jibScreenBottom: destY + (boomY + boomDepth * 0.5) * scale,
    };
    layout.driverX = layout.destX + profile.driver[0] * sourceScale * scale;
    layout.driverY = layout.destY + profile.driver[1] * sourceScale * scale;
    return layout;
  }

  drawCraneArtwork(ctx, image, layout) {
    const scale = layout.scale;
    const width = image.naturalWidth || image.width;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.drawImage(
      image,
      0,
      0,
      width,
      layout.height,
      layout.destX,
      layout.destY,
      width * scale,
      layout.height * scale,
    );
    ctx.restore();
  }

  drawMastExtension(ctx, x, width, top) {
    const id = this.craneStyle.id;
    const end = H + 24;
    const right = x + width;
    const edge = this.craneStyle.edge;
    const fill = this.craneStyle.fill;
    const accent = this.craneStyle.accent;

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = id === "neon" || id === "skyhook" ? accent : "rgba(7,16,24,.22)";
    ctx.shadowBlur = id === "neon" ? 4 : 1.5;

    if (id === "skyhook") {
      ctx.fillStyle = `${fill}ee`;
      ctx.fillRect(x + 1, top, Math.max(8, width - 2), end - top);
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.6;
      ctx.strokeRect(x + 1, top, Math.max(8, width - 2), end - top);
      for (let y = top + 42; y < end; y += 52) {
        ctx.fillStyle = `${edge}ee`;
        ctx.fillRect(x - 2, y, width + 4, 6);
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.8;
        ctx.fillRect(x + 5, y + 1, Math.max(4, width - 10), 2);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = `${accent}aa`;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 5, y - 27, Math.max(4, width - 10), 20);
      }
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(x + width * 0.42, top + 8, Math.max(3, width * 0.16), end - top - 16);
      ctx.globalAlpha = 1;
      ctx.restore();
      return;
    }

    const isNeon = id === "neon";
    const isBright = id === "aureate" || id === "solar";
    const section = isNeon ? 50 : id === "blacksteel" ? 58 : 54;
    const innerLeft = x + width * 0.27;
    const innerRight = x + width * 0.73;

    ctx.fillStyle = `${fill}${isNeon ? "38" : "24"}`;
    ctx.fillRect(x + 2, top, Math.max(8, width - 4), end - top);
    ctx.strokeStyle = edge;
    ctx.lineWidth = isBright ? 2.5 : id === "blacksteel" ? 3 : 2.4;
    ctx.beginPath();
    ctx.moveTo(x + 2, top);
    ctx.lineTo(x + 2, end);
    ctx.moveTo(right - 2, top);
    ctx.lineTo(right - 2, end);
    ctx.moveTo(innerLeft, top + 2);
    ctx.lineTo(innerLeft, end);
    ctx.moveTo(innerRight, top + 2);
    ctx.lineTo(innerRight, end);
    ctx.stroke();

    for (let y = top; y < end; y += section) {
      const next = Math.min(end, y + section);
      const mid = (y + next) / 2;
      ctx.strokeStyle = edge;
      ctx.lineWidth = isBright ? 2.1 : id === "blacksteel" ? 2.6 : 2;
      ctx.beginPath();
      ctx.moveTo(x + 2, y);
      ctx.lineTo(innerRight, next);
      ctx.moveTo(right - 2, y);
      ctx.lineTo(innerLeft, next);
      ctx.moveTo(innerLeft, y);
      ctx.lineTo(right - 2, next);
      ctx.moveTo(innerRight, y);
      ctx.lineTo(x + 2, next);
      ctx.moveTo(x + 2, next);
      ctx.lineTo(right - 2, next);
      ctx.stroke();

      if (isNeon) {
        ctx.strokeStyle = (Math.floor(y / section) % 2 === 0) ? accent : fill;
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + 7, y + 5);
        ctx.lineTo(x + 7, next - 5);
        ctx.moveTo(right - 7, y + 5);
        ctx.lineTo(right - 7, next - 5);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = isBright ? accent : id === "blacksteel" ? "#677487" : fill;
      const nodeRadius = isNeon ? 2.2 : id === "blacksteel" ? 2.8 : 2.5;
      ctx.beginPath();
      ctx.arc(x + 2, mid, nodeRadius, 0, Math.PI * 2);
      ctx.arc(right - 2, mid, nodeRadius, 0, Math.PI * 2);
      ctx.arc(innerLeft, mid, nodeRadius * 0.75, 0, Math.PI * 2);
      ctx.arc(innerRight, mid, nodeRadius * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawCraneHook(ctx) {
    const { id, fill, edge, accent } = this.craneStyle;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pulley = (width, height, body, rim = edge) => {
      ctx.fillStyle = body;
      this.roundRect(ctx, -width / 2, -height, width, height, 2.5);
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(0, -height * 0.5, Math.min(3.2, height * 0.28), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, -height * 0.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    };
    const forgedHook = (radius, color, lineWidth = 2.6, latch = accent) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.lineTo(0, 3);
      ctx.arc(-1, 5, radius, -0.2, Math.PI * 0.92);
      ctx.stroke();
      ctx.strokeStyle = latch;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-radius - 0.2, 3.2);
      ctx.lineTo(-1.5, 6.2);
      ctx.stroke();
    };
    if (id === "blacksteel") {
      pulley(15, 10, fill);
      ctx.fillStyle = accent;
      ctx.fillRect(-7.5, -3.5, 15, 2.5);
      forgedHook(5.8, "#111820", 3.4, accent);
      return;
    }
    if (id === "royal") {
      pulley(19, 11, "#171b21", accent);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-4.5, -5.6, 2.3, 0, Math.PI * 2);
      ctx.arc(4.5, -5.6, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-2, -1);
      ctx.lineTo(-2, 3);
      ctx.arc(-5, 4.5, 4.2, -0.15, Math.PI * 0.8);
      ctx.moveTo(2, -1);
      ctx.lineTo(2, 3);
      ctx.arc(5, 4.5, 4.2, Math.PI + 0.15, Math.PI * 1.8, true);
      ctx.stroke();
      return;
    }
    if (id === "aureate") {
      pulley(15, 11, "#efe0b6", "#6b4f22");
      ctx.fillStyle = "#6b4f22";
      this.roundRect(ctx, -5, -2, 10, 8, 2);
      ctx.fill();
      ctx.strokeStyle = "#ffd77a";
      ctx.lineWidth = 2;
      // 冠冕形小钩，与鎏金圣殿主题呼应。
      ctx.beginPath();
      ctx.moveTo(-5, 4);
      ctx.lineTo(-3, 7);
      ctx.lineTo(0, 4);
      ctx.lineTo(3, 7);
      ctx.lineTo(5, 4);
      ctx.stroke();
      return;
    }
    if (id === "solar") {
      pulley(17, 10, "#e7dcc0", "#574424");
      ctx.strokeStyle = "#d9a536";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -5, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      forgedHook(5.4, "#574424", 2.8, "#fff0a0");
      return;
    }
    if (id === "neon") {
      pulley(15, 10, "#1e2734", "#22e7e3");
      ctx.strokeStyle = "#df38ff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(-4, 6);
      ctx.lineTo(0, 7);
      ctx.lineTo(4, 6);
      ctx.lineTo(5, 0);
      ctx.stroke();
      ctx.strokeStyle = "#22e7e3";
      ctx.beginPath();
      ctx.moveTo(-3.5, 3);
      ctx.lineTo(3.5, 3);
      ctx.stroke();
      return;
    }
    if (id === "skyhook") {
      pulley(18, 9, "#252936", "#8e51e8");
      ctx.fillStyle = "#252936";
      this.roundRect(ctx, -14, -1, 28, 6, 2);
      ctx.fill();
      ctx.strokeStyle = "#8e51e8";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = "#d7b4ff";
      ctx.fillRect(-11, 1, 7, 2);
      ctx.fillRect(4, 1, 7, 2);
      ctx.strokeStyle = "#8e51e8";
      ctx.beginPath();
      ctx.moveTo(-11, 5);
      ctx.lineTo(-8, 8);
      ctx.moveTo(11, 5);
      ctx.lineTo(8, 8);
      ctx.stroke();
      return;
    }
    if (id === "imperialDragon") {
      pulley(20, 11, "#353d47", "#b88232");
      ctx.fillStyle = "#11161c";
      this.roundRect(ctx, -13, -2, 26, 6, 2);
      ctx.fill();
      ctx.strokeStyle = "#6fe9ff";
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.strokeStyle = "#b88232";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-11, 4);
      ctx.lineTo(-8, 8);
      ctx.moveTo(-4, 4);
      ctx.lineTo(-3, 8);
      ctx.moveTo(4, 4);
      ctx.lineTo(3, 8);
      ctx.moveTo(11, 4);
      ctx.lineTo(8, 8);
      ctx.stroke();
      return;
    }
    pulley(14, 9, fill);
    forgedHook(5.4, edge, 2.8, "#ffc857");
  }

  ropeColors() {
    const id = this.craneStyle.id;
    if (id === "blacksteel") return { line: "#1a1f28", stripe: "#c4473a" };
    if (id === "royal") return { line: "#3a3124", stripe: "#e2c27a" };
    if (id === "aureate") return { line: "#6b552c", stripe: "#ffe9a8" };
    if (id === "solar") return { line: "#5a4524", stripe: "#f0d48a" };
    if (id === "neon") return { line: "#243044", stripe: "#7ee7e2" };
    if (id === "skyhook") return { line: "#2c2644", stripe: "#c9a6e8" };
    if (id === "imperialDragon") return { line: "#3a3224", stripe: "#d3a342" };
    // 7 套签名塔吊的吊绳配色：冰川半通透冰蓝、雷电暗蓝静态电流等。
    if (CRANE_FX[id]) return { line: CRANE_FX[id].rope, stripe: CRANE_FX[id].glow };
    return { line: "#2a3338", stripe: "#e6b83f" };
  }

  sheavePoint(layout) {
    const boomBottom = layout?.jibScreenBottom ?? ROPE_ANCHOR_Y;
    return { x: ROPE_ANCHOR_X, y: boomBottom + 7 };
  }

  drawTrolley(ctx, layout) {
    const { edge, fill } = this.craneStyle;
    const sheave = this.sheavePoint(layout);
    const boomBottom = layout?.jibScreenBottom ?? ROPE_ANCHOR_Y;
    const x = sheave.x;
    const railY = sheave.y - 11;
    ctx.save();
    ctx.fillStyle = edge;
    ctx.fillRect(x - 10, boomBottom - 2, 20, 4);
    ctx.fillRect(x - 14, railY, 28, 3);
    ctx.fillRect(x - 2.2, boomBottom + 1, 4.4, railY - boomBottom + 2);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x - 7, railY + 1.5, 2.4, 0, Math.PI * 2);
    ctx.arc(x + 7, railY + 1.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = edge;
    ctx.fillRect(x - 2.2, railY + 3, 4.4, sheave.y - railY - 4);
    ctx.beginPath();
    ctx.arc(x, sheave.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = fill;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, sheave.y, 1.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawSafetyOfficer(ctx, x, y, theme) {
    const pull = Math.sin((this.worldTime || 0) * 2.6);
    const lean = pull * 1.05;
    ctx.save();
    ctx.translate(x - 1, y + 2);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // 默认保持工程黄安全员的经典配色；签名塔吊可传主题配色去掉违和的黄帽子。
    const skin = theme?.skin || "#f3c3a2";
    const vest = theme?.vest || "#f0b429";
    const ink = theme?.ink || "#1c282e";
    const vestStripe = theme?.vestStripe || "#fff4c8";
    const brim = theme?.brim || "#d89a14";
    const tool = theme?.tool || "#ff3b30";

    ctx.fillStyle = "#243036";
    this.roundRect(ctx, -8.2, -2.4, 3.6, 11.2, 1.2);
    ctx.fill();
    this.roundRect(ctx, -8.2, 6.4, 13.4, 3, 1.1);
    ctx.fill();

    ctx.strokeStyle = "#314556";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(3.8, 7.4);
    ctx.lineTo(4, 12);
    ctx.stroke();
    ctx.fillStyle = ink;
    this.roundRect(ctx, 1.8, 11.2, 6, 2.1, 1);
    ctx.fill();
    ctx.strokeStyle = "#3c5160";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-1.4, 6.6);
    ctx.lineTo(4.4, 6.8);
    ctx.stroke();
    ctx.fillStyle = "#3c5160";
    ctx.beginPath();
    ctx.arc(4.4, 7.3, 2.2, 0, Math.PI * 2);
    ctx.fill();

    const pivotX = 8.6;
    const pivotY = 8.4;
    const angle = -pull * 0.58;
    const length = 12.5;
    const knobX = pivotX + Math.sin(angle) * length;
    const knobY = pivotY - Math.cos(angle) * length;
    ctx.save();
    ctx.translate(-lean, 0);
    ctx.fillStyle = vest;
    this.roundRect(ctx, -5.4, -6.2, 9.2, 12, 2.6);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.fillStyle = vestStripe;
    ctx.fillRect(-5.2, -1.5, 8.8, 1.4);

    const handX = knobX + lean;
    const handY = knobY;
    ctx.strokeStyle = skin;
    ctx.lineWidth = 2.25;
    ctx.beginPath();
    ctx.moveTo(1.6, -1.4);
    ctx.quadraticCurveTo(handX - 1.6, (handY - 1.4) * 0.45, handX, handY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0.2, -10, 4.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.fillStyle = vest;
    ctx.beginPath();
    ctx.arc(0, -11, 4.45, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineTo(4.5, -8.8);
    ctx.lineTo(-4.3, -9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.65;
    ctx.stroke();
    ctx.fillStyle = brim;
    ctx.beginPath();
    ctx.ellipse(2.4, -8.5, 4.3, 1.15, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(1.7, -9.8, 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c47a62";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(1.5, -8.8, 1.15, 0.25, Math.PI - 0.35);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#1b2428";
    this.roundRect(ctx, pivotX - 3.4, pivotY - 1.5, 6.8, 3.4, 1);
    ctx.fill();
    ctx.strokeStyle = "#f4f7f8";
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(knobX, knobY);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(knobX, knobY, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tool;
    ctx.beginPath();
    ctx.arc(knobX, knobY, 2.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(knobX - 0.7, knobY - 0.7, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCraneIdle(ctx, sheave, hook) {
    if (this.state !== "idle") return;
    const stripe = this.ropeColors().stripe;
    const travel = (this.worldTime * 0.14) % 1;
    const span = 0.08;
    const end = Math.min(1, travel + span);
    ctx.save();
    ctx.strokeStyle = stripe;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(
      sheave.x + (hook.x - sheave.x) * travel,
      sheave.y + (hook.hookY - sheave.y) * travel,
    );
    ctx.lineTo(
      sheave.x + (hook.x - sheave.x) * end,
      sheave.y + (hook.hookY - sheave.y) * end,
    );
    ctx.stroke();
    for (let i = 0; i < 3; i += 1) {
      const angle = this.worldTime * 0.32 + i * 2.1;
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = stripe;
      ctx.beginPath();
      ctx.arc(
        sheave.x + Math.cos(angle) * (14 + i * 8),
        sheave.y - 8 + Math.sin(angle) * 5,
        1.3,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }

  aimBox() {
    if (this.state === "swing") {
      const hook = this.hookPosition();
      return { x: hook.x, y: hook.boxY };
    }
    if (this.state === "falling" && this.dropBox) return this.dropBox;
    return null;
  }

  strokeAimCorners(ctx, reach, arm) {
    ctx.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      ctx.moveTo(sx * reach, sy * (reach - arm));
      ctx.lineTo(sx * reach, sy * reach);
      ctx.lineTo(sx * (reach - arm), sy * reach);
    });
    ctx.stroke();
  }

  drawFrostAim(ctx) {
    if (this.skin.id !== "frost") return;
    const box = this.aimBox();
    if (!box) return;
    const landX = this.towerTopX();
    const landY = this.towerTopScreenY();
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.translate(box.x, box.y);
    const reach = BOX / 2 + 5;
    const breath = 0.42 + Math.sin(this.worldTime * 1.4) * 0.08;
    ctx.globalAlpha = breath + 0.12;
    ctx.strokeStyle = "rgba(176,226,238,.95)";
    ctx.lineWidth = 1.15;
    // 外框已移除，只留四枚冰棱角标，避免圈住箱子影响落点判断。
    for (let i = 0; i < 4; i += 1) {
      const angle = i * Math.PI / 2;
      ctx.save();
      ctx.translate(Math.cos(angle) * reach, Math.sin(angle) * reach);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -3.2);
      ctx.lineTo(2.1, 0);
      ctx.lineTo(0, 4.2);
      ctx.lineTo(-2.1, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#f7fcff";
    for (let i = 0; i < 6; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const px = box.x + side * (36 + (i % 3) * 9);
      const py = box.y - 52 + ((this.worldTime * 9 + i * 21) % 74);
      const onBox = Math.abs(px - box.x) < 24 && Math.abs(py - box.y) < 24;
      const onLanding = Math.abs(px - landX) < 34 && py > landY - 18 && py < landY + 22;
      if (onBox || onLanding) continue;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(px - 1, py, 2.2, 2.2);
    }
    ctx.restore();
  }

  // 瞄准态：吊绳移动、对准箱子时的提示效果。纯视觉，只在箱子外围，中心留空不遮挡落点。
  // 雷电全程无电弧、无闪光（静止提示）；其余主题只用低透明度细框与缓慢粒子。
  drawSignatureAim(ctx, id, x, y) {
    const cfg = CRANE_FX[id];
    if (!cfg) return;
    const t = this.worldTime || 0;
    const reach = BOX / 2 + 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1;
    const mode = cfg.aim;
    // 翡翠等有各自专属准星，静态绘制、中心留空，不读 worldTime。
    if (mode === "leafFrame") {
      this.drawJadeAim(ctx, reach, cfg.glow);
      ctx.restore();
      return;
    }
    if (mode === "airRing") {
      this.drawAirRingAim(ctx, reach, cfg.glow, t);
      ctx.restore();
      return;
    }
    if (mode === "brassLockFrame") {
      this.drawBrassLockAim(ctx, reach, cfg.glow);
      ctx.restore();
      return;
    }
    if (mode === "phoenixFrame") {
      this.drawPhoenixAim(ctx, reach, cfg.glow);
      ctx.restore();
      return;
    }
    if (mode === "holoFrame") {
      this.drawHoloAim(ctx, reach, cfg.glow, t);
      ctx.restore();
      return;
    }
    if (mode === "forgeTongs") {
      this.drawForgeTongsAim(ctx, reach, cfg.glow);
      ctx.restore();
      return;
    }
    if (mode === "haloFrame") {
      this.drawHaloAim(ctx, reach, cfg.glow);
      ctx.restore();
      return;
    }
    // 外层整圈/整框已全部移除：会干扰落点判断。只保留四角短角标，中心保持镂空。
    ctx.strokeStyle = cfg.glow;
    ctx.globalAlpha = 0.5 + 0.1 * Math.sin(t * 1.6);
    this.strokeAimCorners(ctx, reach, 12);
    // 准星：雷电压为蓝白十字电击准星（静态、不跳动）；其余各自主题，均在中空区外圈。
    ctx.strokeStyle = cfg.glow;
    ctx.globalAlpha = 0.85;
    if (mode === "voltFrame") {
      ctx.beginPath();
      ctx.moveTo(-20, 0); ctx.lineTo(-8, 0);
      ctx.moveTo(8, 0); ctx.lineTo(20, 0);
      ctx.moveTo(0, -20); ctx.lineTo(0, -8);
      ctx.moveTo(0, 8); ctx.lineTo(0, 20);
      ctx.stroke();
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mode === "iceFrame") {
      // 极地冰川瞄准：只留内缩的冰棱角标与六根外缘刻度，不画闭合六角环。
      this.strokeAimCorners(ctx, 16, 5);
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6;
        const c = Math.cos(a);
        const s = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(c * (reach + 2), s * (reach + 2) * 0.86);
        ctx.lineTo(c * (reach + 9), s * (reach + 9) * 0.86);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(-6, 0); ctx.lineTo(6, 0);
      ctx.moveTo(0, -6); ctx.lineTo(0, 6);
      ctx.stroke();
    } else if (mode === "starFrame") {
      // 星云：四角星芒准星，外沿四颗菱形星光 + 中心细十字，中心保持中空不遮落点。
      ctx.fillStyle = cfg.glow;
      for (let i = 0; i < 4; i += 1) {
        const a = (Math.PI * 2 * i) / 4;
        const sx = Math.cos(a) * 15;
        const sy = Math.sin(a) * 15;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4.2);
        ctx.lineTo(sx + 2.2, sy);
        ctx.lineTo(sx, sy + 4.2);
        ctx.lineTo(sx - 2.2, sy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(-9, 0); ctx.lineTo(-4, 0);
      ctx.moveTo(4, 0); ctx.lineTo(9, 0);
      ctx.moveTo(0, -9); ctx.lineTo(0, -4);
      ctx.moveTo(0, 4); ctx.lineTo(0, 9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-16, 0); ctx.lineTo(-6, 0);
      ctx.moveTo(6, 0); ctx.lineTo(16, 0);
      ctx.moveTo(0, -16); ctx.lineTo(0, -6);
      ctx.moveTo(0, 6); ctx.lineTo(0, 16);
      ctx.stroke();
    }
    // 缓慢飘落的少量粒子：只在箱子两侧外沿，避开中心落点。
    if (mode === "iceFrame" || mode === "petalFrame" || mode === "leafFrame" || mode === "starFrame") {
      ctx.fillStyle = cfg.glow;
      for (let i = 0; i < 4; i += 1) {
        const side = i % 2 === 0 ? -1 : 1;
        const px = side * (reach + 6 + (i % 2) * 8);
        const py = -reach + ((t * 8 + i * 19) % (reach * 2));
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(px, py, mode === "iceFrame" ? 1.6 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 黑钢熔炉瞄准：两把火钳自左右向中心咬合，钳口带一点橙热，中心留空。静态，不读 worldTime。
  drawForgeTongsAim(ctx, reach, glow) {
    ctx.save();
    ctx.strokeStyle = "#4b5155";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.85;
    const jaw = reach * 0.34;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * reach, jaw);
      ctx.lineTo(sx * (reach - 18), jaw * 0.72);
      ctx.lineTo(sx * (reach - 26), jaw * 0.36);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx * reach, -jaw);
      ctx.lineTo(sx * (reach - 18), -jaw * 0.72);
      ctx.lineTo(sx * (reach - 26), -jaw * 0.36);
      ctx.stroke();
    }
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.7;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * (reach - 26), -jaw * 0.36);
      ctx.lineTo(sx * (reach - 30), 0);
      ctx.lineTo(sx * (reach - 26), jaw * 0.36);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 鎏金圣殿瞄准：半圈日冕刻度＋上方小冠尖，中心留空。静态，不读 worldTime。
  drawHaloAim(ctx, reach, glow) {
    ctx.save();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12 - Math.PI / 2;
      const inner = reach - (i % 3 === 0 ? 12 : 7);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner * 0.9);
      ctx.lineTo(Math.cos(a) * (reach - 2), Math.sin(a) * (reach - 2) * 0.9);
      ctx.stroke();
    }
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.55;
    for (const px of [-reach + 12, reach - 12]) {
      ctx.beginPath();
      ctx.moveTo(px - 5, -reach + 12);
      ctx.lineTo(px, -reach + 5);
      ctx.lineTo(px + 5, -reach + 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 翡翠瞄准：中式回纹方准星（青玉色回纹四角 + 四个回纹刻度），中心留空。静态，不读 worldTime。
  drawJadeAim(ctx, reach, glow) {
    // 主描边用深翠绿，浅玉色 glow 只作高光——浅色天空下也能看清回纹。
    const ink = "#2f8f66";
    ctx.save();
    ctx.lineCap = "square";
    ctx.lineJoin = "miter";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.75;
    // 回纹角：外框短角 + 内折一次，形成「回」字纹的一半，四角对称。
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * reach, sy * (reach - 14));
        ctx.lineTo(sx * reach, sy * reach);
        ctx.lineTo(sx * (reach - 14), sy * reach);
        ctx.stroke();
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(sx * (reach - 5), sy * (reach - 5));
        ctx.lineTo(sx * (reach - 5), sy * (reach - 10));
        ctx.lineTo(sx * (reach - 10), sy * (reach - 10));
        ctx.lineTo(sx * (reach - 10), sy * (reach - 5));
        ctx.stroke();
        ctx.globalAlpha = 0.75;
      }
    }
    // 四边中点的玉色刻度，均在中空区外圈。
    ctx.globalAlpha = 0.7;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-4, s * reach); ctx.lineTo(4, s * reach);
      ctx.moveTo(s * reach, -4); ctx.lineTo(s * reach, 4);
      ctx.stroke();
    }
    // 回纹内缘一圈极浅玉色高光，增加玉石温润层次。
    ctx.strokeStyle = glow;
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.5;
    this.strokeAimCorners(ctx, reach - 3, 8);
    ctx.restore();
  }

  // 蒸汽铁师瞄准：黄铜机械锁定圈——外圈刻度环 + 四向卡爪 + 中心小定位点。静态、中心区不遮落点。
  drawBrassLockAim(ctx, reach, glow) {
    ctx.save();
    ctx.strokeStyle = "#d8a24a";
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.7;
    // 四角锁定卡爪。
    this.strokeAimCorners(ctx, reach, 15);
    // 四向刻度：黄铜锁定环的分度。
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12;
      const r0 = reach - 3;
      const r1 = reach - (i % 3 === 0 ? 9 : 6);
      ctx.globalAlpha = i % 3 === 0 ? 0.75 : 0.45;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    // 中心小定位点（不遮落点）。
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 烈焰凤凰瞄准：红金双色四角准星 + 顶部一簇克制的小火羽。静态、中心留空。
  drawPhoenixAim(ctx, reach, glow) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#8f2417";
    ctx.lineWidth = 3.6;
    ctx.globalAlpha = 0.6;
    this.strokeAimCorners(ctx, reach, 15);
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.9;
    this.strokeAimCorners(ctx, reach, 15);
    // 顶部小火羽：向上收拢，不向下扩散遮挡落点。
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -reach - 14);
    ctx.quadraticCurveTo(4, -reach - 8, 0, -reach - 2);
    ctx.quadraticCurveTo(-4, -reach - 8, 0, -reach - 14);
    ctx.fill();
    ctx.restore();
  }

  // 纳米隐者瞄准：青色全息校准框——分段旋转环 + 刻度 + 中心定位点，辅助叠箱对齐。
  drawHoloAim(ctx, reach, glow, t) {
    ctx.save();
    ctx.strokeStyle = "#39e6cf";
    // 外层整框移除，只留分段刻度与角标，避免圈住箱子影响落点判断。
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.78;
    this.strokeAimCorners(ctx, reach, 12);
    // 分段旋转环：12 段短线交替明暗，中心完全留空。
    const spin = (t || 0) * 0.7;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i += 1) {
      const a = spin + (Math.PI * 2 * i) / 12;
      ctx.globalAlpha = i % 3 === 0 ? 0.9 : 0.45;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (reach - 6), Math.sin(a) * (reach - 6));
      ctx.lineTo(Math.cos(a) * (reach - 1), Math.sin(a) * (reach - 1));
      ctx.stroke();
    }
    // 四边刻度：提示对齐距离。
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i += 1) {
      if (i === 0) continue;
      const x = i * 9;
      ctx.beginPath();
      ctx.moveTo(x, -reach); ctx.lineTo(x, -reach + 4);
      ctx.moveTo(x, reach); ctx.lineTo(x, reach - 4);
      ctx.moveTo(-reach, x); ctx.lineTo(-reach + 4, x);
      ctx.moveTo(reach, x); ctx.lineTo(reach - 4, x);
      ctx.stroke();
    }
    // 中心定位小十字 + 点，帮助对齐但不遮挡。
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(-4, 0);
    ctx.moveTo(4, 0); ctx.lineTo(10, 0);
    ctx.moveTo(0, -10); ctx.lineTo(0, -4);
    ctx.moveTo(0, 4); ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.95;
    ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawCraneAim(ctx) {
    const box = this.aimBox();
    if (!box) return;
    const id = this.craneStyle.id;
    if (CRANE_SIGNATURE_FX.has(id)) {
      this.drawSignatureAim(ctx, id, box.x, box.y);
      return;
    }
    // 不再画外层整圈或整框：只留四角短角标与中心十字，避免影响落点判断。
    ctx.save();
    ctx.translate(box.x, box.y);
    ctx.strokeStyle = this.craneStyle.accent;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.3;
    this.strokeAimCorners(ctx, BOX / 2 + 7, 11);
    ctx.beginPath();
    ctx.moveTo(-18, 0); ctx.lineTo(-6, 0);
    ctx.moveTo(6, 0); ctx.lineTo(18, 0);
    ctx.moveTo(0, -18); ctx.lineTo(0, -6);
    ctx.moveTo(0, 6); ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.restore();
  }

  drawCraneFx(ctx) {
    const fx = this.craneFx;
    if (!fx) return;
    const id = this.craneStyle.id;
    const accent = this.craneStyle.accent;
    const isSignature = CRANE_SIGNATURE_FX.has(id);
    // 连续完美只作为纯视觉参数：1/3/5/10 四档，让每套塔吊按自己的语言进化。
    const stage = chainTier(this.perfectChain);
    const comboTier = visualTier(stage);
    const progress = fx.mode === "hit" ? 1 - fx.life : 1 - fx.life / 0.42;
    // 命中特效跟随已落稳的箱子：相机与塔身在特效存活期间仍在移动，
    // 若只用 settleCargo() 时的坐标，特效会留在空中并与箱体错位。
    let fxX = fx.x;
    let fxY = fx.y;
    if (fx.mode === "hit" && Number.isInteger(fx.blockIndex) && this.blocks?.[fx.blockIndex]) {
      const localX = fx.blockX ?? this.blocks[fx.blockIndex].x;
      const localY = -(fx.blockIndex + 0.5) * BOX_H;
      const cos = Math.cos(this.angle || 0);
      const sin = Math.sin(this.angle || 0);
      fxX = W / 2 - this.cameraX + localX * cos - localY * sin;
      fxY = GROUND + this.camera + localX * sin + localY * cos;
    }
    ctx.save();
    // 命中时从塔顶射向落点的「发射类」特效：用绝对坐标，translate 之前绘制。
    // 纯视觉、仅在前 0.3~0.5 秒出现、不读任何游戏状态。
    if (isSignature && fx.mode === "hit") {
      // 五连以上完美：雷霆召天空雷云齐击、星云把黑洞扩到极限并现出星空；其余连击档走常规发射层。
      // 是否呈现大招在 settleCargo() 落箱那一瞬间就判定好并固化到 fx.ultimate，这里只读标记；
      // 不再每帧读 perfectChain，避免特效在命中特效存活期间被重复触发。
      // 纯视觉，不参与落点/稳定性/分数任何判定。
      const fifthPerfect = fx.ultimate === true;
      if (id === "volt") {
        if (fifthPerfect) this.drawVoltStorm(ctx, fxX, fxY, fx.life);
        else this.drawVoltBolt(ctx, fxX, fxY, fx.life, comboTier);
      } else if (id === "nebula") {
        if (fifthPerfect) this.drawNebulaCollapse(ctx, fxX, fxY, fx.life);
        else this.drawNebulaBeam(ctx, fxX, fxY, fx.life, stage);
      }
      // 蒸汽铁师的塔顶发射交给气压炮 drawAirCannon，不再叠加高压蒸汽射流。
      else if (id === "blacksteel") this.drawForgeStrike(ctx, fxX, fxY, fx.life, comboTier);
      // 鎏金圣殿的塔顶圣光柱激光已按用户要求移除，落箱日冕 sanctumBurst 保留。
    }
    ctx.translate(fxX, fxY);
    ctx.strokeStyle = accent;
    ctx.fillStyle = accent;
    ctx.lineWidth = 1.4;
    if (fx.mode === "break") {
      ctx.globalAlpha = Math.max(0, fx.life / 0.42);
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8 + 0.4;
        const distance = 16 + progress * 34;
        ctx.save();
        ctx.translate(Math.cos(angle) * distance, Math.sin(angle) * distance);
        ctx.rotate(angle);
        ctx.fillRect(-4, -1.2, 8, 2.4);
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    // 签名塔吊：专属落稳特效 + 连击升级层，纯绘制，不读写任何判定状态。
    if (CRANE_SIGNATURE_FX.has(id)) {
      this.drawSignatureFx(ctx, id, accent, progress, Math.max(0, fx.life));
      // 连续完美落箱时，叠加该塔吊主题色的冲击升级层与专属进化形态（越连越强）。
      if (stage > 0 && fx.mode === "hit") {
        this.drawComboImpactBoost(ctx, id, stage, progress, Math.max(0, fx.life), fxX, fxY);
      }
      ctx.restore();
      return;
    }
    ctx.globalAlpha = Math.max(0, fx.life) * 0.85;
    if (id === "solar") {
      const column = 16 + progress * 30;
      ctx.globalAlpha = Math.max(0, fx.life) * 0.32;
      ctx.fillRect(-4, -BOX / 2 - 8 - column, 8, column);
    } else if (id === "skyhook") {
      const radius = 34 + progress * 48;
      ctx.beginPath();
      ctx.arc(-6, 0, radius, Math.PI * 0.85, Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, 0, radius, -Math.PI * 0.45, Math.PI * 0.15);
      ctx.stroke();
    } else {
      const radius = 36 + progress * 54;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      const ticks = id === "imperialDragon" ? 8 : id === "industrial" ? 6 : 0;
      for (let i = 0; i < ticks; i += 1) {
        const angle = (Math.PI * 2 * i) / ticks;
        ctx.save();
        ctx.translate(Math.cos(angle) * radius, Math.sin(angle) * radius);
        ctx.rotate(angle);
        ctx.fillRect(0, -1.3, id === "imperialDragon" ? 7 : 5, 2.6);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // 签名塔吊的吊绳细节：静态纹理，不读 worldTime，瞄准/摆动时绝不跳动放电。
  drawSignatureRope(ctx, sheave, hook) {
    const cfg = CRANE_FX[this.craneStyle.id];
    if (!cfg) return;
    const impact = cfg.impact;
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.lineCap = "round";
    const steps = 10;
    const pt = (p) => ({
      x: sheave.x + (hook.x - sheave.x) * p,
      y: sheave.y + (hook.hookY - sheave.y) * p,
    });
    if (impact === "iceBurst") {
      // 冰川：半通透冰蓝冷调柔光，沿绳一层淡高光。
      ctx.strokeStyle = "#eaf9ff";
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(sheave.x - 0.5, sheave.y);
      ctx.lineTo(hook.x - 0.5, hook.hookY);
      ctx.stroke();
      ctx.fillStyle = "#dff6ff";
      for (let i = 1; i < steps; i += 1) {
        const p = pt(i / steps);
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (impact === "voltBurst") {
      // 雷电：静态低压电流纹理，折线位置固定，全程不跳动、不闪光。淡蓝呼应蓝白电弧主题。
      ctx.strokeStyle = "#9fd4ff";
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= steps; i += 1) {
        const p = pt(i / steps);
        const off = i % 2 === 0 ? -1.5 : 1.5;
        if (i === 0) ctx.moveTo(p.x + off, p.y); else ctx.lineTo(p.x + off, p.y);
      }
      ctx.stroke();
    } else {
      // 其余主题：沿绳的低调色点，静态。
      ctx.fillStyle = cfg.glow;
      for (let i = 1; i < steps; i += 2) {
        const p = pt(i / steps);
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 雷霆命中：参考写实蓝白闪电——从塔顶避雷器劈向箱体的主干、多级分叉、
  // 电离雾与落点环形冲击。纯视觉，只在前 0.42 秒出现，不读游戏状态、不参与判定。
  // 闪电命中：分形放电路径（中点位移）+ 多级分叉 + 电离云。连击时特效本身质变：
  // 4 连起变紫色雷暴、7 连起变雷神暴（并行电弧、金色核心、云层翻滚、全屏冷闪）。
  // 纯视觉：只依赖 life/tier/时间进度，不读写任何游戏状态。
  // 箱子下落轨迹：每套塔吊用主题色弧线＋专属符号尾迹表现移动路径，连击越高越亮越密。
  // 只读 dropTrail（由 update 记录的位置快照）与 perfectChain 分档，纯渲染、不参与任何判定。
  drawDropTrail(ctx) {
    const trail = this.dropTrail;
    if (!trail || trail.length < 2 || this.state !== "falling") return;
    const id = this.craneStyle.id;
    const theme = COMBO_THEME[id] || { main: this.craneStyle.accent, hot: "#ffffff", motif: "star" };
    const tier = visualTier(chainTier(this.perfectChain));
    const t = this.worldTime || 0;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(trail[0].x, trail[0].y);
      for (let i = 1; i < trail.length - 1; i += 1) {
        const mx = (trail[i].x + trail[i + 1].x) / 2;
        const my = (trail[i].y + trail[i + 1].y) / 2;
        ctx.quadraticCurveTo(trail[i].x, trail[i].y, mx, my);
      }
      const last = trail[trail.length - 1];
      ctx.lineTo(last.x, last.y);
    };
    // 凤凰专属：金红渐变主弧线＋亮芯，让连击路径一眼可见。
    const last = trail[trail.length - 1];
    if (id === "phoenix") {
      const grad = ctx.createLinearGradient(trail[0].x, trail[0].y, last.x, last.y);
      grad.addColorStop(0, "rgba(255,110,36,0.12)");
      grad.addColorStop(0.55, "rgba(255,170,60,0.6)");
      grad.addColorStop(1, "rgba(255,236,150,0.95)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4 + tier * 1.6;
      ctx.shadowColor = "#ffb347";
      ctx.shadowBlur = 10 + tier * 5;
      trace(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,250,215,0.9)";
      ctx.lineWidth = 1.3;
      trace(); ctx.stroke();
    } else {
      // 三层描边：宽而淡的辉光 → 饱和主题色 → 细亮芯。
      ctx.strokeStyle = themeRgba(theme.main, 0.14 + tier * 0.06);
      ctx.lineWidth = 8 + tier * 2.5;
      trace(); ctx.stroke();
      ctx.strokeStyle = themeRgba(theme.main, 0.48 + tier * 0.16);
      ctx.lineWidth = 1.8 + tier * 0.6;
      trace(); ctx.stroke();
      ctx.strokeStyle = theme.hot;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 0.9;
      trace(); ctx.stroke();
    }

    // 沿线专属符号：从尾向头排列，越靠近箱子越亮。
    const marks = id === "phoenix" ? (tier === 2 ? 14 : tier === 1 ? 10 : 6) : tier === 2 ? 10 : tier === 1 ? 7 : 4;
    ctx.fillStyle = theme.main;
    ctx.strokeStyle = theme.hot;
    for (let i = 0; i < marks; i += 1) {
      const q = marks <= 1 ? 1 : i / (marks - 1);
      const p = trail[Math.min(trail.length - 1, Math.floor(q * (trail.length - 1)))];
      ctx.globalAlpha = 0.2 + q * 0.55;
      if (id === "blacksteel") {
        // 黑钢尾迹只留细长熔渣，不用四芒火星重复箱口锻缝。
        ctx.fillStyle = theme.hot;
        ctx.beginPath();
        ctx.ellipse(p.x + Math.sin(t * 3 + i) * 3, p.y, 1.2 + tier * 0.4, 2.6 + tier * 0.8, -0.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        this.drawComboMotif(ctx, theme.motif, p.x + Math.sin(t * 3 + i) * 3, p.y, (id === "phoenix" ? 3 : 2) + tier * 0.9);
      }
    }

    // 凤凰专属：金色火焰丝沿轨迹升腾，让"金色弧线尾迹"一眼可辨。
    if (id === "phoenix") {
      for (let i = 0; i < trail.length; i += 2) {
        const p = trail[i];
        const q = i / trail.length;
        const len = 9 + (1 - q) * 14;
        const lean = Math.sin(t * 6 + i) * 6;
        ctx.globalAlpha = (0.5 + tier * 0.14) * (1 - q * 0.4);
        const flame = ctx.createLinearGradient(p.x, p.y + 5, p.x, p.y - len);
        flame.addColorStop(0, "#ff4e1e");
        flame.addColorStop(0.55, "#ffb347");
        flame.addColorStop(1, "#fff1b8");
        ctx.fillStyle = flame;
        ctx.beginPath();
        ctx.moveTo(p.x - 3, p.y + 5);
        ctx.quadraticCurveTo(p.x - 5 + lean, p.y - len * 0.5, p.x + lean, p.y - len);
        ctx.quadraticCurveTo(p.x + 5 + lean, p.y - len * 0.5, p.x + 3, p.y + 5);
        ctx.closePath();
        ctx.fill();
      }
    }
    // 雷霆专属：轨迹旁跳跃的细电弧，与落点主放电呼应。
    if (id === "volt") {
      ctx.strokeStyle = theme.hot;
      ctx.lineWidth = 1;
      for (let i = 1; i < trail.length - 1; i += 3) {
        const p = trail[i];
        ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 8 + i));
        ctx.beginPath();
        ctx.moveTo(p.x - 6, p.y);
        ctx.lineTo(p.x - 1, p.y - 5);
        ctx.lineTo(p.x + 4, p.y + 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawVoltBolt(ctx, landX, landY, life, tier = 0) {
    const t = 1 - life;
    if (t > 0.42) return;
    const p = Math.min(1, Math.max(0, t / 0.42));
    const stages = [
      { deep: "#2048d8", mid: "#5fa8ff", hot: "#e8f7ff", core: "#ffffff", cloud: "70,110,190", flash: "150,200,255" },
      { deep: "#6a28ff", mid: "#b06cff", hot: "#f2e2ff", core: "#ffffff", cloud: "78,72,120", flash: "190,130,255" },
      { deep: "#7a2bd6", mid: "#a855f7", hot: "#f6e9ff", core: "#ffffff", cloud: "54,44,92", flash: "200,150,255", gold: "#ffd77a" },
    ];
    const stage = stages[Math.min(2, Math.max(0, tier))];
    const startX = MAST_LEFT + 22;
    const startY = BOOM_Y - 26;
    // 真实闪电是断续多次回击：路径种子按时间跳变，而不是一根从头到尾僵直的粗线。
    const strike = Math.floor(p * 11);
    const seed = strike * 1.731 + tier * 4.7;
    const alpha = Math.min(1, p / 0.025) * Math.min(1, (1 - p) / 0.22) * (0.74 + 0.26 * Math.abs(Math.sin(p * 47)));
    if (alpha <= 0.002) return;
    const rnd = (n) => {
      const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
      return v - Math.floor(v) - 0.5;
    };

    // 尖锐 Z 字主干：少量大折角节点、两端收拢。真实放电是折线不是平滑曲线，
    // 所以这里不用细分平滑，而是让每段横向交替，形成明显的锯齿折返。
    const dx = landX - startX;
    const dy = landY - startY;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const segs = 8;
    const coarse = [];
    for (let i = 0; i <= segs; i += 1) {
      const q = i === 0 ? 0 : i === segs ? 1 : (i + rnd(i * 11 + 3) * 0.45) / segs;
      const env = Math.sin(q * Math.PI) ** 0.45;
      // 大多交替折返，偶尔连续同向，避免每个折角都等距同形。
      const flip = rnd(i * 17 + 7) > -0.28 ? (i % 2 ? 1 : -1) : (i % 2 ? -1 : 1);
      const zig = flip * (0.5 + Math.abs(rnd(i * 3 + 1)) * 1.0) * (28 + tier * 8) * env;
      coarse.push({
        x: startX + dx * q + nx * zig,
        y: startY + dy * q + ny * zig + (dy / len) * rnd(i * 7 + 5) * 7 * env,
      });
    }
    // 大折角上再叠一级小折角：分形细节让路径不像等距霓虹灯管。
    const path = [coarse[0]];
    for (let i = 0; i < coarse.length - 1; i += 1) {
      const a = coarse[i];
      const b = coarse[i + 1];
      const j = rnd(i * 23 + 13) * (5 + tier * 2);
      path.push({ x: (a.x + b.x) / 2 + nx * j, y: (a.y + b.y) / 2 + ny * j });
      path.push(b);
    }
    const trace = (pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    };

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 雷云：连击越高云团越厚越暗，内部随回击闪光、缓慢翻滚。
    if (tier > 0) {
      const count = tier === 2 ? 9 : 6;
      for (let i = 0; i < count; i += 1) {
        const a = (Math.PI * 2 * i) / count + p * 0.6;
        const r = (tier === 2 ? 32 : 23) + rnd(i + 41) * 13;
        const cx = startX + Math.cos(a) * r;
        const cy = startY + Math.sin(a) * r * 0.42 - 5;
        const rr = (tier === 2 ? 30 : 22) + rnd(i + 9) * 11;
        const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, rr);
        glow.addColorStop(0, `rgba(${stage.cloud},${(0.48 + 0.2 * Math.sin(p * 13 + i)).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${stage.cloud},0)`);
        ctx.fillStyle = glow;
        ctx.globalAlpha = alpha * (tier === 2 ? 0.8 : 0.6);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rr, rr * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = alpha * (0.2 + 0.35 * Math.abs(Math.sin(p * 21)));
      ctx.fillStyle = stage.hot;
      ctx.beginPath();
      ctx.ellipse(startX, startY - 4, 24 + tier * 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 细核心 + 弱辉光：不再用 6~15px 实心蓝线，避免卡通简笔画观感。
    const layers = [
      { w: 10 + tier * 2.5, color: stage.deep, a: 0.15, blur: 20 },
      { w: 5 + tier * 1.2, color: stage.mid, a: 0.32, blur: 10 },
      { w: 2.1 + tier * 0.5, color: stage.hot, a: 0.9, blur: 4 },
      { w: 0.9, color: stage.core, a: 1, blur: 0 },
    ];
    for (const layer of layers) {
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = layer.w;
      ctx.lineJoin = layer.w <= 2.5 ? "miter" : "round";
      ctx.globalAlpha = alpha * layer.a;
      ctx.shadowColor = layer.color;
      ctx.shadowBlur = layer.blur;
      trace(path);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // 多级分叉：从主干节点向侧下方递归劈出，越分越细。
    const branchCount = tier === 2 ? 10 : tier === 1 ? 7 : 5;
    for (let b = 0; b < branchCount; b += 1) {
      const idx = 2 + ((b * 3 + 1) % (path.length - 4));
      const origin = path[idx];
      if (!origin) continue;
      const side = b % 2 ? 1 : -1;
      const dir = side * (0.55 + Math.abs(rnd(b + 11)) * 0.5);
      const bp = [origin];
      let bx = origin.x;
      let by = origin.y;
      const bsegs = 3 + (b % 3);
      for (let k = 1; k <= bsegs; k += 1) {
        const stepX = dir * (9 + Math.abs(rnd(b * 5 + k)) * 10);
        bx += stepX + (k % 2 ? 3 : -3);
        by += 9 + Math.abs(rnd(b * 9 + k * 3)) * 8;
        bp.push({ x: bx, y: by });
      }
      const bw = (tier === 2 ? 1.5 : 1.1) * (1 - (b % 3) * 0.2);
      ctx.strokeStyle = stage.mid;
      ctx.lineWidth = bw + 1.2;
      ctx.globalAlpha = alpha * 0.3;
      trace(bp);
      ctx.stroke();
      ctx.strokeStyle = stage.hot;
      ctx.lineWidth = Math.max(0.6, bw * 0.5);
      ctx.globalAlpha = alpha * 0.85;
      trace(bp);
      ctx.stroke();
      if (tier > 0 && bp.length > 3) {
        const tip = bp[bp.length - 2];
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(tip.x + side * 8 + rnd(b + 71) * 5, tip.y + 10);
        ctx.strokeStyle = stage.hot;
        ctx.lineWidth = 0.7;
        ctx.globalAlpha = alpha * 0.55;
        ctx.stroke();
      }
    }

    // 雷神暴：另加两道并行电弧，让高连击不再是"一根闪电变粗"。
    if (tier === 2) {
      for (let arc = 0; arc < 2; arc += 1) {
        const off = (arc === 0 ? -1 : 1) * (26 + arc * 11);
        const aside = [{ x: startX + off * 0.3, y: startY + 6 }];
        for (let k = 1; k < 10; k += 1) {
          const q = k / 10;
          const side = k % 2 ? 1 : -1;
          aside.push({
            x: startX + dx * q + off + side * (5 + Math.abs(rnd(k * 13 + arc * 19)) * 9),
            y: startY + dy * q + rnd(k * 7 + arc * 23) * 5,
          });
        }
        aside.push({ x: landX + off * 0.5, y: landY });
        ctx.strokeStyle = stage.mid;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = alpha * 0.5;
        trace(aside);
        ctx.stroke();
        ctx.strokeStyle = stage.gold || stage.core;
        ctx.lineWidth = 0.7;
        ctx.globalAlpha = alpha * 0.85;
        trace(aside);
        ctx.stroke();
      }
    }

    // 空气电离颗粒：贴着主干的细小亮点，随回击闪烁。
    ctx.fillStyle = stage.hot;
    for (let i = 0; i < (tier === 2 ? 20 : 12); i += 1) {
      const node = path[1 + ((i * 3) % (path.length - 2))];
      if (!node) continue;
      ctx.globalAlpha = alpha * (0.2 + 0.5 * Math.abs(Math.sin(p * 17 + i)));
      ctx.beginPath();
      ctx.arc(node.x + rnd(i + 91) * 8, node.y + rnd(i + 53) * 7, 0.6 + (i % 3) * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // 发射点：小而有神的强光核，取代原来的大圆球。
    const emitterR = 10 + tier * 3;
    const emitter = ctx.createRadialGradient(startX, startY, 0.5, startX, startY, emitterR);
    emitter.addColorStop(0, stage.core);
    emitter.addColorStop(0.35, stage.gold || stage.mid);
    emitter.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = emitter;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(startX, startY, emitterR, 0, Math.PI * 2);
    ctx.fill();

    // 落点：爆闪 + 放射电离裂纹 + 同心冲击环。
    const impactR = 22 + tier * 8;
    const impact = ctx.createRadialGradient(landX, landY, 0.5, landX, landY, impactR);
    impact.addColorStop(0, stage.core);
    impact.addColorStop(0.3, stage.mid);
    impact.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = impact;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(landX, landY, impactR, 0, Math.PI * 2);
    ctx.fill();
    const cracks = tier === 2 ? 12 : 8;
    ctx.strokeStyle = stage.hot;
    ctx.lineWidth = 0.9;
    for (let c = 0; c < cracks; c += 1) {
      const a = (Math.PI * 2 * c) / cracks + rnd(c + 33);
      const r1 = 8 + p * 10;
      const r2 = r1 + 10 + rnd(c + 17) * 10;
      ctx.globalAlpha = alpha * 0.75;
      ctx.beginPath();
      ctx.moveTo(landX + Math.cos(a) * r1, landY + Math.sin(a) * r1 * 0.45);
      ctx.lineTo(landX + Math.cos(a + 0.12) * r2, landY + Math.sin(a + 0.12) * r2 * 0.45);
      ctx.stroke();
    }
    ctx.strokeStyle = tier === 2 ? (stage.gold || stage.hot) : stage.mid;
    const rings = tier === 2 ? 4 : 3;
    for (let k = 0; k < rings; k += 1) {
      const r = 10 + k * 12 + p * 20;
      ctx.lineWidth = (2 - k * 0.35) * (1 + tier * 0.15);
      ctx.globalAlpha = alpha * (0.7 - k * 0.14);
      ctx.beginPath();
      ctx.ellipse(landX, landY, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 雷暴级：短促全屏冷光，模拟闪电照亮天空（纯视觉，不影响判定）。
    if (tier >= 1 && p < 0.18) {
      const flash = (1 - p / 0.18) * (tier === 2 ? 0.16 : 0.08);
      ctx.fillStyle = `rgba(${stage.flash},${flash.toFixed(3)})`;
      ctx.globalAlpha = alpha;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  // 雷霆五连完美大招：天空翻滚雷云聚成一片，五道粗闪电一起劈向箱面，落点大爆闪。
  // 纯视觉，只接收 life 派生的进度，不读任何游戏状态；与常规 drawVoltBolt 互斥。
  drawVoltStorm(ctx, landX, landY, life) {
    if (life <= 0) return;
    const p = Math.min(1, Math.max(0, 1 - life));
    const rnd = (n) => {
      const v = Math.sin(n * 127.1 + 0.7) * 43758.5453;
      return v - Math.floor(v) - 0.5;
    };
    const cloudY = Math.max(78, BOOM_Y - 148);   // 雷云悬在箱子上方天空
    const cloudX = landX;
    const form = Math.min(1, p / 0.26);           // 雷云聚合
    const strike = Math.max(0, Math.min(1, (p - 0.26) / 0.2)); // 齐击窗口
    const fade = Math.min(1, Math.max(0, (1 - p) / 0.34));     // 收尾消散
    ctx.save();

    // ① 雷云：一大片翻滚的积雨云压在箱子上方天空。彻底重画为"云山堆叠"——
    // 数十枚小而柔、自带顶亮底暗渐变的云团密集成层堆叠，下层宽暗、上层窄亮，
    // 重叠处形成自然的明暗褶皱与蓬松团块，整体是一整片有体积的乌云，不显规则几何、
    // 也不是一坨死黑。每团颜色随高度从深灰过渡到受光亮灰，云底压暗、云顶受光。
    if (form > 0) {
      const fw = form;
      const botY = cloudY + 30 * fw;
      const rnd2 = (n) => rnd(n) + 0.5; // 0..1

      // 画一枚云团：顶部受光亮、中心本色、底部背光暗，边缘柔化融入相邻云团。
      const puff = (cx, cy, r, shade) => {
        const a = fade;
        if (a <= 0.002) return;
        // shade 0=最暗(云底) 1=最亮(云顶)：颜色从深灰蓝过渡到受光浅灰蓝
        const base = [
          Math.round(58 + shade * 104),
          Math.round(64 + shade * 106),
          Math.round(82 + shade * 108),
        ];
        const lift = base.map((v) => Math.min(255, v + 20));
        const dark = base.map((v) => Math.max(0, v - 38));
        const g = ctx.createRadialGradient(cx, cy - r * 0.55, r * 0.06, cx, cy + r * 0.05, r * 1.4);
        g.addColorStop(0, `rgba(${lift[0]},${lift[1]},${lift[2]},${(0.92 * a).toFixed(3)})`);
        g.addColorStop(0.4, `rgba(${base[0]},${base[1]},${base[2]},${(0.82 * a).toFixed(3)})`);
        g.addColorStop(0.7, `rgba(${dark[0]},${dark[1]},${dark[2]},${(0.58 * a).toFixed(3)})`);
        g.addColorStop(1, `rgba(${dark[0]},${dark[1]},${dark[2]},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, r * 1.4, 0, Math.PI * 2); ctx.fill();
      };

      // 三层云山：每层沿 x 铺满，云团半径与明暗随层高变化；层内数量多、彼此重叠。
      // 层参数：[中心y, 数量, 半径基准, 明暗]
      const layers = [
        [botY - 10 * fw, 14, 30, 0.06],   // 底层：宽、暗、压住云底
        [cloudY + 2 * fw, 13, 32, 0.34],   // 中层：主体
        [cloudY - 12 * fw, 12, 29, 0.58],  // 中上层
        [cloudY - 24 * fw, 10, 24, 0.78],  // 上层：受光
        [cloudY - 34 * fw, 7, 18, 0.94],   // 云顶：最亮的小云塔
      ];
      for (let L = 0; L < layers.length; L += 1) {
        const [cy0, count, r0, shade] = layers[L];
        for (let i = 0; i < count; i += 1) {
          const t = count === 1 ? 0.5 : i / (count - 1);
          const cx = cloudX + (t - 0.5) * (350 - L * 14) * fw + (rnd2(i * 7 + L * 31) - 0.5) * 30 * fw;
          const cy = cy0 + (rnd2(i * 13 + L * 17) - 0.5) * 18 * fw;
          const r = (r0 + (rnd2(i * 19 + L * 23) - 0.5) * 14) * fw;
          // 两端云团略暗、略收，做出自然的云体边缘
          const edgeDim = 1 - Math.pow(Math.abs(t - 0.5) * 2, 3) * 0.35;
          puff(cx, cy, r, Math.max(0, Math.min(1, shade * edgeDim)));
        }
      }

      // 云底暗滚边：一排错落暗团压住下缘、两端淡出，闪电正从这里劈下。
      for (let i = 0; i < 11; i += 1) {
        const t = i / 10;
        const cx = cloudX + (t - 0.5) * 340 * fw + (rnd2(i + 301) - 0.5) * 20 * fw;
        const cy = botY + (rnd2(i + 311) - 0.5) * 8 * fw;
        const r = (22 + (i % 4) * 6) * fw;
        const edge = Math.sin(t * Math.PI);
        if (edge <= 0.002) continue;
        const g = ctx.createRadialGradient(cx, cy - r * 0.3, 2, cx, cy, r);
        g.addColorStop(0, `rgba(40,46,62,${(0.6 * fade * edge).toFixed(3)})`);
        g.addColorStop(1, "rgba(40,46,62,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.66, 0, 0, Math.PI * 2); ctx.fill();
      }

      // 云内闷雷：云体深处偶尔透出的紫白微光，说明云在蓄电（克制点缀，不盖过乌云本色）。
      const flick = Math.abs(Math.sin(p * 38)) * (p < 0.55 ? 1 : 0.3);
      for (let i = 0; i < 3; i += 1) {
        const cx = cloudX + rnd(i * 7 + 9) * 120 * fw;
        const cy = cloudY + 8 + rnd(i * 5 + 2) * 10;
        const rr = (26 + i * 10) * fw;
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rr);
        g.addColorStop(0, `rgba(168,182,225,${(0.24 * flick * fade).toFixed(3)})`);
        g.addColorStop(1, "rgba(120,140,200,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(cx, cy, rr, rr * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      }

      // 云底电离须：几缕暗灰垂丝，暗示乌云压得很低。
      ctx.strokeStyle = `rgba(56,62,80,${(0.4 * fade).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 9; i += 1) {
        const x0 = cloudX + (i - 4) * 34 * fw + rnd(i + 71) * 10;
        const y0 = botY + 6 * fw;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + rnd(i + 81) * 6, y0 + 10 + rnd(i + 91) * 12);
        ctx.stroke();
      }
    }

    // ② 五道粗闪电一起劈向箱面：起点沿云底分布、终点汇聚箱子，Z 字折返 + 分叉 + 白热核心。
    if (strike > 0) {
      const seed = Math.floor(p * 9);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let k = 0; k < 5; k += 1) {
        const sx = cloudX + (k - 2) * 26 + rnd(k * 2 + seed) * 9;
        const sy = cloudY + 12;
        // 落点有近有远，避免五道等距平行落地。
        const ex = landX + (k - 2) * 7 + rnd(k * 3 + seed) * 8;
        const ey = landY;
        const path = [{ x: sx, y: sy }];
        const segs = 7 + (k % 3); // 折角数逐道不同
        for (let q = 1; q < segs; q += 1) {
          const f = q / segs;
          // 折返方向由种子决定而非严格交替，幅度每段不等，做出真实 Z 字的乱折。
          const flip = rnd(q * 17 + k * 31 + seed * 7) > 0 ? 1 : -1;
          const zig = flip * (7 + Math.abs(rnd(k * 9 + q * 5 + seed)) * 22) * Math.sin(f * Math.PI);
          path.push({
            x: sx + (ex - sx) * f + zig,
            y: sy + (ey - sy) * f + rnd(q * 13 + k * 7 + seed) * 6,
          });
        }
        path.push({ x: ex, y: ey });
        const trace = () => {
          ctx.beginPath(); ctx.moveTo(path[0].x, path[0].y);
          for (let i = 1; i < path.length; i += 1) ctx.lineTo(path[i].x, path[i].y);
        };
        // 侧分叉：每道两处、方向角度各异，越往下越细。
        for (let br = 0; br < 2; br += 1) {
          const bp = path[2 + br * 2];
          if (!bp) continue;
          const dir = (k + br) % 2 ? 1 : -1;
          ctx.strokeStyle = "#7fb4ff"; ctx.lineWidth = br ? 1 : 1.5;
          ctx.globalAlpha = fade * (br ? 0.5 : 0.7);
          ctx.beginPath(); ctx.moveTo(bp.x, bp.y);
          ctx.lineTo(bp.x + dir * (12 + rnd(k + br * 3) * 14), bp.y + 14);
          ctx.lineTo(bp.x + dir * (20 + rnd(k + br * 5) * 18), bp.y + 28); ctx.stroke();
        }
        // 三层主干：外辉光 / 蓝紫中层 / 白热核心
        ctx.globalAlpha = fade * 0.32; ctx.strokeStyle = "#3f57e0"; ctx.lineWidth = 9; ctx.shadowColor = "#6a86ff"; ctx.shadowBlur = 18; trace(); ctx.stroke();
        ctx.globalAlpha = fade * 0.6; ctx.strokeStyle = "#8fbaff"; ctx.lineWidth = 4.2; ctx.shadowBlur = 9; trace(); ctx.stroke();
        ctx.globalAlpha = fade; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6; ctx.shadowBlur = 0; trace(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // 全屏冷光：齐击瞬间照亮天空
      if (strike < 0.5) {
        ctx.fillStyle = `rgba(160,196,255,${(0.15 * fade * (1 - strike * 2)).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ③ 落点：五道汇聚的大爆闪 + 双层冲击环 + 电离裂纹。
    if (strike > 0.12) {
      const bp = Math.min(1, (strike - 0.12) / 0.5);
      const R = 26 + bp * 30;
      const g = ctx.createRadialGradient(landX, landY, 0.5, landX, landY, R);
      g.addColorStop(0, `rgba(255,255,255,${(fade * 0.95).toFixed(3)})`);
      g.addColorStop(0.3, `rgba(150,205,255,${(fade * 0.6).toFixed(3)})`);
      g.addColorStop(1, "rgba(120,160,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(landX, landY, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(190,222,255,${(fade * 0.8).toFixed(3)})`;
      ctx.lineWidth = 2;
      for (let r = 0; r < 2; r += 1) {
        ctx.beginPath();
        ctx.ellipse(landX, landY, 12 + r * 14 + bp * 30, (12 + r * 14 + bp * 30) * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 黑钢熔炉发射类加强：吊臂炉口倾倒一道受重力下垂的熔融钢流，砸中箱口爆出锻打热浪。
  // 与 drawVoltBolt 同层（绝对坐标、translate 之前）；纯视觉，只接收 life/tier，不读任何游戏状态。
  drawForgeStrike(ctx, landX, landY, life, tier = 0) {
    const t = 1 - life;
    if (t > 0.42) return;
    const p = Math.min(1, Math.max(0, t / 0.42));
    const sx = MAST_LEFT + 22;
    const sy = BOOM_Y - 26;
    const dx = landX - sx;
    const dy = landY - sy;
    // 控制点压低：熔流倾倒后自然下垂成弧，而不是一刀切斜线。
    const cx = sx + dx * 0.55;
    const cy = sy + dy * 0.35 + 44 + tier * 14;
    const bez = (q) => {
      const u = 1 - q;
      return {
        x: u * u * sx + 2 * u * q * cx + q * q * landX,
        y: u * u * sy + 2 * u * q * cy + q * q * landY,
      };
    };
    const flowHead = Math.min(1, p / 0.6);
    const streamAlpha = Math.min(1, p / 0.04) * Math.min(1, (1 - p) / 0.28);
    const rnd = (n) => {
      const v = Math.sin(n * 91.7 + 13.3) * 43758.5;
      return v - Math.floor(v);
    };
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // 熔流主体：多层描边，外暗红辉光 → 橙红 → 亮黄 → 白热核心。
    if (flowHead > 0.01 && streamAlpha > 0.002) {
      const layers = [
        { w: 15 + tier * 4, c: "rgba(150,32,8,0.5)", blur: 18 },
        { w: 8 + tier * 2.2, c: "#ff5a1e", blur: 10 },
        { w: 3.6 + tier, c: "#ffc255", blur: 4 },
        { w: 1.2, c: "#fff2c8", blur: 0 },
      ];
      for (const layer of layers) {
        ctx.beginPath();
        const steps = 18;
        const end = Math.max(1, Math.floor(steps * flowHead));
        for (let i = 0; i <= end; i += 1) {
          const pt = bez(Math.min(flowHead, i / steps));
          if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = layer.c;
        ctx.lineWidth = layer.w;
        ctx.globalAlpha = streamAlpha * (layer.blur ? 0.85 : 1);
        ctx.shadowColor = layer.c;
        ctx.shadowBlur = layer.blur;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      // 下坠熔滴：沿弧线加速滑落，越靠落点越亮。
      const drops = tier === 2 ? 12 : tier === 1 ? 8 : 5;
      ctx.fillStyle = "#ffe9a8";
      for (let i = 0; i < drops; i += 1) {
        const q = (p * 1.25 + i / drops + rnd(i) * 0.06) % 1;
        if (q > flowHead) continue;
        const pt = bez(q);
        ctx.globalAlpha = streamAlpha * (0.35 + 0.65 * q);
        ctx.beginPath();
        ctx.arc(pt.x + (rnd(i + 20) - 0.5) * 5, pt.y, 0.9 + q * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      // 炉口火光
      const emitter = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, 14 + tier * 5);
      emitter.addColorStop(0, "#fff4d0");
      emitter.addColorStop(0.4, "rgba(255,120,40,0.7)");
      emitter.addColorStop(1, "rgba(150,32,8,0)");
      ctx.fillStyle = emitter;
      ctx.globalAlpha = streamAlpha;
      ctx.beginPath();
      ctx.arc(sx, sy, 14 + tier * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // 落点只做「送料」：熔融钢流砸中白热钢口 → 遇冷翻卷淬火蒸汽 → 铁色冷却。
    // 打铁匠由落箱命中层(drawSignatureFx)统一画一次，这里不重复画人/锤，避免同帧两个铁匠。
    if (p > 0.34) {
      const q = Math.min(1, (p - 0.34) / 0.66);
      const impactSize = 15 + q * 16 + tier * 4;
      const heat = 1 - Math.min(1, q / 0.7);
      this.drawForgeQuench(ctx, landX, landY - 3, impactSize, (1 - q * 0.4) * Math.min(1, p / 0.04), q);
      this.drawForgeWeldMark(ctx, landX, landY, impactSize, (1 - q * 0.5) * Math.min(1, p / 0.04), 1, heat);
    }
    // 炉火级：短促全屏暖闪
    if (tier >= 1 && p < 0.16) {
      ctx.fillStyle = `rgba(255,150,70,${((1 - p / 0.16) * (tier === 2 ? 0.14 : 0.07)).toFixed(3)})`;
      ctx.globalAlpha = 1;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  // 蒸汽铁师瞄准：两道断续气环 + 四向气阀刻度，中心留空，不挡落点。
  drawAirRingAim(ctx, reach, glow, t) {
    ctx.save();
    ctx.lineCap = "round";
    for (let k = 0; k < 2; k += 1) {
      const r = reach * (0.82 + k * 0.16);
      ctx.strokeStyle = k === 0 ? "#c8953f" : glow;
      ctx.lineWidth = k === 0 ? 1.8 : 1;
      ctx.globalAlpha = 0.55 - k * 0.18;
      for (let i = 0; i < 4; i += 1) {
        const a0 = t * 0.6 + (Math.PI / 2) * i + k * 0.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, a0, a0 + 0.55);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i += 1) {
      const a = (Math.PI / 2) * i;
      const x = Math.cos(a) * reach;
      const y = Math.sin(a) * reach;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * 6, y - Math.sin(a) * 6);
      ctx.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 蒸汽铁师：把素材里那枚白色炮口椭圆换算成屏幕坐标。
  // 动态炮管从这里接出去，保证它始终和素材是同一门炮，而不是浮空特效。
  airCannonMuzzle() {
    const artwork = this.assets?.[`crane${this.craneStyle.spriteIndex}`];
    const layout = artwork?.width ? this.craneArtworkLayout(artwork) : null;
    if (!layout) return { x: MAST_LEFT + 22, y: BOOM_Y + this.chromeShift() - 26 };
    const sourceScale = (artwork.naturalWidth || artwork.width) / 720;
    return {
      x: layout.destX + AIR_CANNON_MUZZLE.x * sourceScale * layout.scale,
      y: layout.destY + AIR_CANNON_MUZZLE.y * sourceScale * layout.scale,
    };
  }

  // 气压炮落点：与 drawCraneFx 同构，跟随相机与塔身倾角，轰在箱子上而不是空中。
  airCannonLanding(fx, block) {
    const localY = -(fx.blockIndex + 0.5) * BOX_H;
    const cos = Math.cos(this.angle || 0);
    const sin = Math.sin(this.angle || 0);
    return {
      x: W / 2 - this.cameraX + (fx.blockX ?? block.x) * cos - localY * sin,
      y: GROUND + this.camera + (fx.blockX ?? block.x) * sin + localY * cos,
    };
  }

  // 炮口追踪目标：发射时锚定刚落稳的箱子，平时锚定吊着的箱子；没有箱子时指向塔顶前方。
  airCannonAim(targetX, targetY, barrelScale = 1) {
    const pivot = this.airCannonMuzzle();
    let tx = targetX;
    let ty = targetY;
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) {
      const box = this.aimBox();
      if (box) {
        tx = box.x;
        ty = box.y;
      } else {
        tx = W * 0.62;
        ty = GROUND + (this.camera || 0) - BOX * 2;
      }
    }
    const dx = tx - pivot.x;
    const dy = ty - pivot.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    return {
      pivot,
      target: { x: tx, y: ty },
      angle: Math.atan2(dy, dx),
      ux,
      uy,
      tip: {
        x: pivot.x + ux * AIR_CANNON_BARREL * barrelScale,
        y: pivot.y + uy * AIR_CANNON_BARREL * barrelScale,
      },
    };
  }

  // 常驻可旋转炮管：黄铜筒身 + 深孔炮膛 + 暖铜发光内环 + 旋转涡轮叶片，
  // 炮口外溢体积白雾与朝目标流动的气带。charge 只改变亮度，不读写任何游戏状态。
  // muzzleScale：炮口段在整炮缩放之上再放大的倍数（普通炮 1；超级炮 1.5）。
  // barrelScale：整门炮的缩放（普通炮 1；五连超级炮 2，炮管变长变粗、炮口位置前移）。
  //   炮口总放大 = barrelScale × muzzleScale = 2 × 1.5 = 3 倍，与"炮口放大 3 倍"一致；
  //   但炮管同步变长变粗，比例协调，不会只剩一个大炮口挂在细短管上。
  // focus：五连超级炮的炮口聚光强度（0=普通炮不做聚光）。
  drawAirCannonBarrel(ctx, aim, charge = 0, muzzleScale = 1, focus = 0, barrelScale = 1) {
    const t = this.worldTime || 0;
    const { pivot, angle } = aim;
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.6);
    const tip = AIR_CANNON_BARREL;
    ctx.save();
    ctx.translate(pivot.x, pivot.y);
    ctx.rotate(angle);
    ctx.scale(barrelScale, barrelScale); // 整门炮（铰接座→筒身→炮口）一起放大
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    // 铰接座盖住素材里原本朝右的白色炮口，避免看起来是两根炮管。
    ctx.fillStyle = "#2a1b08";
    ctx.strokeStyle = "#c8953f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#77501d";
    ctx.beginPath();
    ctx.ellipse(2, 0, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // 筒身与两道金属箍。
    ctx.fillStyle = "#c8953f";
    ctx.strokeStyle = "#38240f";
    ctx.lineWidth = 2.4;
    this.roundRect(ctx, 2, -10, tip - 8, 20, 5);
    ctx.fill();
    ctx.stroke();
    for (const bx of [9, 20]) {
      ctx.fillStyle = "#77501d";
      this.roundRect(ctx, bx, -11, 4, 22, 2);
      ctx.fill();
      ctx.fillStyle = "rgba(243,205,120,0.6)";
      ctx.fillRect(bx + 1, -9, 1, 18);
    }
    // 暖铜气室：筒身中段一小段发光腔体。
    ctx.fillStyle = "rgba(255,205,110,0.75)";
    this.roundRect(ctx, 12, -5, 10, 10, 3);
    ctx.fill();
    // —— 炮口段：五连超级炮时整体放大 muzzleScale 倍（以 tip 为中心，筒身不动）——
    ctx.save();
    ctx.translate(tip, 0);
    ctx.scale(muzzleScale, muzzleScale);
    ctx.translate(-tip, 0);
    // 喇叭口外壳：比筒身更宽，真正像喷嘴而不是细管。
    ctx.fillStyle = "#c8953f";
    ctx.strokeStyle = "#38240f";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tip - 8, -9);
    ctx.lineTo(tip, -13);
    ctx.lineTo(tip, 13);
    ctx.lineTo(tip - 8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#f1cf86";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(tip - 0.5, 0, 6, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    // 深孔炮膛：近黑内凹，中心更暗，让内环有「洞」的纵深。
    const bore = ctx.createRadialGradient(tip - 1, 0, 1, tip, 0, 11);
    bore.addColorStop(0, "#120b03");
    bore.addColorStop(0.72, "#050300");
    bore.addColorStop(1, "#3a260c");
    ctx.fillStyle = bore;
    ctx.beginPath();
    ctx.ellipse(tip, 0, 5.2, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // 暖铜内环：强发光但只有一圈，不做公共光圈。
    ctx.shadowColor = "#ffc46b";
    ctx.shadowBlur = 7 + charge * 6;
    ctx.strokeStyle = `rgba(255,196,107,${(0.82 + pulse * 0.18).toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(tip, 0, 4.4, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // 旋转涡轮叶片：内环内侧 6 段短弧随 worldTime 转，表现空气在炮膛里跑。
    ctx.strokeStyle = "rgba(255,240,191,0.72)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i += 1) {
      const a = t * 2.4 + (Math.PI * 2 * i) / 6;
      const px = tip + Math.cos(a) * 2.6;
      const py = Math.sin(a) * 6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a + 1.2) * 1.8, py + Math.sin(a + 1.2) * 4);
      ctx.stroke();
    }
    // 内孔暗芯：保证内环里是真的黑，不是实心色块。
    ctx.fillStyle = "#050300";
    ctx.beginPath();
    ctx.ellipse(tip + 1.2, 0, 2.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 五连超级炮的炮口聚光：焦点在炮膛深处，多层向炮口收束的光锥 + 亮核，
    // 只画在炮口内，不铺到筒身与天空。focus 0 时完全不画（普通炮无聚光）。
    if (focus > 0) {
      ctx.globalCompositeOperation = "lighter";
      // 收束光锥：从炮口外沿向炮膛焦点汇聚的暖白光带（沿炮管轴向前方）。
      for (let i = 0; i < 7; i += 1) {
        const a = (Math.PI * 2 * i) / 7 + t * 0.6;
        const ox = Math.cos(a) * 11;
        const oy = Math.sin(a) * 14;
        const beam = ctx.createLinearGradient(tip + ox, oy, tip + 2, 0);
        beam.addColorStop(0, `rgba(255,236,190,0)`);
        beam.addColorStop(1, `rgba(255,250,232,${(0.28 * focus * (0.7 + pulse * 0.3)).toFixed(3)})`);
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(tip + ox, oy - 1.6);
        ctx.lineTo(tip + 2, -1.2);
        ctx.lineTo(tip + 2, 1.2);
        ctx.lineTo(tip + ox, oy + 1.6);
        ctx.closePath(); ctx.fill();
      }
      // 焦点亮核：炮膛深处一团随 charge 变亮的白热光。
      const coreR = 5 + charge * 3 + pulse * 1.2;
      const core = ctx.createRadialGradient(tip, 0, 0.4, tip, 0, coreR);
      core.addColorStop(0, `rgba(255,255,250,${(0.92 * focus).toFixed(3)})`);
      core.addColorStop(0.45, `rgba(255,238,192,${(0.5 * focus).toFixed(3)})`);
      core.addColorStop(1, "rgba(255,196,107,0)");
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.ellipse(tip, 0, coreR, coreR * 1.25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore(); // 结束炮口段缩放
    ctx.restore();

    // —— 空气跑动：炮口周围体积白雾 + 朝目标流动的半透明气带 ——
    ctx.save();
    ctx.translate(aim.tip.x, aim.tip.y);
    ctx.rotate(angle);
    for (let i = 0; i < 12; i += 1) {
      const life = (t * 0.38 + i / 12) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      const a = side * (0.5 + (i % 3) * 0.35) + Math.sin(t * 0.9 + i) * 0.15;
      const px = -8 - life * 16 + Math.cos(a) * (5 + life * 13);
      const py = Math.sin(a) * (7 + life * 20);
      const r = 5 + life * 13;
      const puff = ctx.createRadialGradient(px, py, 0.5, px, py, r);
      const alpha = 0.26 * (1 - life) * (0.75 + charge * 0.25);
      puff.addColorStop(0, `rgba(246,252,252,${alpha.toFixed(3)})`);
      puff.addColorStop(0.45, `rgba(224,236,232,${(alpha * 0.55).toFixed(3)})`);
      puff.addColorStop(1, "rgba(200,220,216,0)");
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // 收缩环：从远处向炮口收拢，越近越小越亮。
    for (let k = 0; k < 3; k += 1) {
      const phase = (t * 1.35 + k / 3) % 1;
      const d = 34 - phase * 26;
      const r = 13 - phase * 7.5;
      const alpha = 0.28 + 0.55 * Math.sin(Math.PI * phase);
      ctx.strokeStyle = k === 0
        ? `rgba(255,255,255,${alpha.toFixed(3)})`
        : `rgba(255,214,150,${(alpha * 0.8).toFixed(3)})`;
      ctx.lineWidth = k === 0 ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.ellipse(d, 0, r * 0.42, r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 朝箱子流动的半透明气带：3 条羽化梯形 + 沿气带跑的亮段。
    for (let k = 0; k < 3; k += 1) {
      const off = (k - 1) * 5;
      const band = ctx.createLinearGradient(6, off, 72, off * 1.6);
      band.addColorStop(0, `rgba(246,252,252,${(0.28 + charge * 0.25).toFixed(3)})`);
      band.addColorStop(0.5, "rgba(230,240,236,0.12)");
      band.addColorStop(1, "rgba(220,230,226,0)");
      ctx.fillStyle = band;
      ctx.beginPath();
      ctx.moveTo(6, off - 3);
      ctx.lineTo(72, off * 1.6 - 7);
      ctx.lineTo(72, off * 1.6 + 7);
      ctx.lineTo(6, off + 3);
      ctx.closePath();
      ctx.fill();
      const flow = (t * 1.6 + k * 0.33) % 1;
      const hx = 8 + flow * 58;
      const hy = off * (1 - flow * 0.4);
      ctx.strokeStyle = `rgba(255,255,255,${(0.5 * (1 - flow)).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 2);
      ctx.lineTo(hx + 7, hy);
      ctx.lineTo(hx, hy + 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 五连超级大炮的锁定过程：瞄准虚线 + 四角准星收拢 + 中心十字 + 「锁定」字样。
  drawAirCannonLock(ctx, sx, sy, landX, landY, q) {
    const lock = Math.min(1, q / 0.72);
    ctx.save();
    ctx.globalAlpha = 0.3 + lock * 0.6;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "#fff0cf";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(landX, landY);
    ctx.stroke();
    ctx.setLineDash([]);
    const r = 30 - lock * 12;
    ctx.strokeStyle = "#ffd77a";
    ctx.lineWidth = 2.2;
    for (const sx2 of [-1, 1]) {
      for (const sy2 of [-1, 1]) {
        const x = landX + sx2 * r;
        const y = landY + sy2 * r;
        ctx.beginPath();
        ctx.moveTo(x - sx2 * 8, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y - sy2 * 8);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(landX, landY, 6 + lock * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(landX - 12, landY);
    ctx.lineTo(landX + 12, landY);
    ctx.moveTo(landX, landY - 12);
    ctx.lineTo(landX, landY + 12);
    ctx.stroke();
    if (lock > 0.72) {
      ctx.globalAlpha = (lock - 0.72) / 0.28;
      ctx.textAlign = "center";
      ctx.font = "800 15px sans-serif";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(60,36,8,0.85)";
      ctx.strokeText("锁定", landX, landY - 40);
      ctx.fillStyle = "#fff0cf";
      ctx.fillText("锁定", landX, landY - 40);
    }
    ctx.restore();
  }

  // 蒸汽铁师气压炮：普通落箱小炮 + 五连完美锁定大炮。
  // 全程为纯渲染：只读 life / kind / 锚定块索引与局部 x，不读写任何游戏状态。
  drawAirCannon(ctx) {
    if (this.craneStyle.id !== "steampunk") return;
    const fx = this.airCannon;
    const block = fx ? this.blocks?.[fx.blockIndex] : null;
    const landing = fx && block ? this.airCannonLanding(fx, block) : null;
    const landX = landing?.x ?? 0;
    const landY = landing?.y ?? 0;
    const box = this.aimBox();
    const targetX = landing ? landX : box?.x;
    const targetY = landing ? landY : box?.y;
    // 炮管始终追踪目标：发射时锁定刚落稳的箱子，平时锁定吊着的箱子。
    // 超大炮只在每 5 次完美的那一发出现，呈现完即恢复普通炮，不常驻遮挡箱子。
    const isSuper = fx?.kind === "super";
    // 五连超级炮：整门炮放大 2 倍（炮管变长变粗）、炮口再加 1.5 倍 = 炮口绝对 3 倍；
    // 炮口位置随炮管前移，发射起点 aim.tip 跟着延伸，但 travelX/travelY 按 dx/dy 重算，命中落点不变。
    const barrelScale = isSuper ? 2 : 1;
    const aim = this.airCannonAim(targetX, targetY, barrelScale);
    // 发射的空气炮也放大到 3 倍（普通炮 scale 0.6 → 超级炮 1.8）。
    const scale = isSuper ? 1.8 : 0.6;
    const chargeBoost = fx ? Math.min(1, fx.life / 0.16) : 0;
    this.drawAirCannonBarrel(ctx, aim, chargeBoost, isSuper ? 1.5 : 1, isSuper ? 1 : 0, barrelScale);
    if (!fx || !block) return;
    const p = Math.min(1, Math.max(0, fx.life / fx.total));
    const sx = aim.tip.x;
    const sy = aim.tip.y;
    const dx = landX - sx;
    const dy = landY - sy;
    const ang = aim.angle;
    if (isSuper && p < 0.32) {
      this.drawAirCannonLock(ctx, sx, sy, landX, landY, p / 0.32);
    }
    const rnd = (n) => {
      const v = Math.sin(n * 127.1 + 8.3) * 43758.5;
      return v - Math.floor(v);
    };
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);
    ctx.globalCompositeOperation = "source-over";
    const travelX = dx / scale;
    const travelY = dy / scale;
    const chargeStart = isSuper ? 0.32 : 0;
    const chargeEnd = isSuper ? 0.44 : 0.2;
    const flyStart = isSuper ? 0.36 : 0.14;
    const flyEnd = isSuper ? 0.76 : 0.56;
    const impactStart = isSuper ? 0.72 : 0.48;

    // —— 阶段一：炮口聚能，白雾向炮口收缩、气阀喷出细雾 ——
    if (p >= chargeStart && p < chargeEnd + 0.08) {
      const q = Math.min(1, (p - chargeStart) / (chargeEnd - chargeStart));
      const charge = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 16 + q * 10);
      charge.addColorStop(0, `rgba(255,255,255,${(0.55 + 0.35 * q).toFixed(3)})`);
      charge.addColorStop(0.5, `rgba(255,222,170,${(0.22 + 0.2 * q).toFixed(3)})`);
      charge.addColorStop(1, "rgba(255,210,140,0)");
      ctx.fillStyle = charge;
      ctx.globalAlpha = Math.min(1, q * 3);
      ctx.beginPath();
      ctx.arc(0, 0, 16 + q * 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff0cf";
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i += 1) {
        const a = (Math.PI * 2 * i) / 10 + q * 1.2;
        ctx.globalAlpha = (1 - q) * 0.75;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (32 - q * 18), Math.sin(a) * (32 - q * 18));
        ctx.lineTo(Math.cos(a) * (9 + q * 4), Math.sin(a) * (9 + q * 4));
        ctx.stroke();
      }
    }

    // —— 阶段二：涡环气浪沿炮口→落点飞行 ——
    if (p >= flyStart && p < flyEnd) {
      const q = Math.min(1, (p - flyStart) / (flyEnd - flyStart));
      const cx = travelX * q;
      const cy = travelY * q;
      const fade = Math.min(1, q * 6) * Math.min(1, (1 - q) * 4);
      for (let i = 0; i < 9; i += 1) {
        const bq = Math.max(0, q - i * 0.042);
        const bx = travelX * bq + (rnd(i + 3) - 0.5) * 6;
        const by = travelY * bq + (rnd(i + 9) - 0.5) * 6;
        const r = 10 + i * 2.4;
        const puff = ctx.createRadialGradient(bx, by, 0.5, bx, by, r);
        puff.addColorStop(0, `rgba(255,255,255,${(0.62 * (1 - i / 10)).toFixed(3)})`);
        puff.addColorStop(0.55, `rgba(255,236,210,${(0.34 * (1 - i / 10)).toFixed(3)})`);
        puff.addColorStop(1, "rgba(255,220,180,0)");
        ctx.fillStyle = puff;
        ctx.globalAlpha = fade * (0.9 - i * 0.05);
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }
      const shell = ctx.createRadialGradient(cx, cy, 1, cx, cy, 20);
      shell.addColorStop(0, "rgba(255,255,255,1)");
      shell.addColorStop(0.55, "rgba(255,240,214,0.95)");
      shell.addColorStop(1, "rgba(255,190,110,0)");
      ctx.fillStyle = shell;
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      for (let k = 0; k < 3; k += 1) {
        const rr = 18 + k * 7 + q * 9;
        ctx.strokeStyle = k === 0 ? "#ffffff" : k === 1 ? "rgba(255,214,150,0.9)" : "rgba(255,245,220,0.7)";
        ctx.lineWidth = k === 0 ? 3.8 : 2;
        ctx.globalAlpha = fade * (0.9 - k * 0.16);
        ctx.beginPath();
        ctx.ellipse(0, 0, rr * 0.42, rr, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // —— 阶段三：击中箱子炸开雾团＋同心冲击波＋四散气团 ——
    if (p >= impactStart) {
      const q = Math.min(1, (p - impactStart) / (1 - impactStart));
      const fade = (1 - q) * Math.min(1, q * 10);
      const reach = 26 + q * 74;
      const bloom = ctx.createRadialGradient(travelX, travelY, 1, travelX, travelY, reach);
      bloom.addColorStop(0, "rgba(255,255,255,1)");
      bloom.addColorStop(0.35, "rgba(255,242,214,0.85)");
      bloom.addColorStop(0.62, "rgba(255,196,110,0.42)");
      bloom.addColorStop(1, "rgba(255,180,90,0)");
      ctx.fillStyle = bloom;
      ctx.globalAlpha = fade * 0.95;
      ctx.beginPath();
      ctx.ellipse(travelX, travelY, reach, reach * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      for (let k = 0; k < 3; k += 1) {
        const kr = reach * (0.42 + k * 0.3);
        ctx.lineWidth = k === 0 ? 4 - q * 2 : 2.4;
        ctx.globalAlpha = fade * (0.95 - k * 0.16);
        ctx.beginPath();
        ctx.ellipse(travelX, travelY, kr, kr * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i += 1) {
        const a = (Math.PI * 2 * i) / 12 + rnd(i + 21) * 0.3;
        const d = reach * (0.55 + (i % 3) * 0.22);
        const px = travelX + Math.cos(a) * d;
        const py = travelY + Math.sin(a) * d * 0.6 - q * 10;
        const r = 3 + q * 5;
        const wisp = ctx.createRadialGradient(px, py, 0.5, px, py, r);
        wisp.addColorStop(0, "rgba(255,255,255,0.8)");
        wisp.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = wisp;
        ctx.globalAlpha = fade * 0.75;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // 命中标签：小炮「气压炮！」、大炮「超级气压炮！」，让大动作有明确归属。
      if (q < 0.55) {
        ctx.globalAlpha = (1 - q / 0.55) * 0.95;
        ctx.textAlign = "center";
        ctx.font = "800 19px sans-serif";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(70,40,8,0.85)";
        const label = isSuper ? "超级气压炮！" : "气压炮！";
        ctx.strokeText(label, travelX, travelY - reach * 0.55 - q * 12);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(label, travelX, travelY - reach * 0.55 - q * 12);
      }
    }
    ctx.restore();
  }

  drawNebulaBeam(ctx, landX, landY, life, tier = 0) {
    const t = 1 - life;
    if (t > 0.9) return;
    const p = Math.min(1, t / 0.9);
    const stage = Math.min(4, Math.max(0, tier));
    const level = Math.min(2, Math.max(0, stage - 1));
    const cx = landX;
    const cy = landY - BOX * 0.62;
    const sx = MAST_LEFT + 22;
    const sy = BOOM_Y - 30;
    const dx = cx - sx;
    const dy = cy - sy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const wt = this.worldTime || 0;
    // 始终只有一条直线射线：连击强化靠「加粗 + 逐级变暗到近黑」表达，不再分股。
    const strands = 1;
    const palette = [
      { outer: "#5b43d8", mid: "#7fc9ff", hot: "#f4f9ff", spark: "#a9d8ff", ripple: "124,190,255" },
      { outer: "#3d2b9e", mid: "#6a97d8", hot: "#d3e6ff", spark: "#95bef0", ripple: "96,136,220" },
      { outer: "#291a6b", mid: "#6a4bc0", hot: "#b9a6f0", spark: "#9d7fe0", ripple: "118,80,200" },
      { outer: "#170d42", mid: "#4a2d8a", hot: "#9070d0", spark: "#7a55b8", ripple: "98,60,158" },
      { outer: "#0c0618", mid: "#2e1848", hot: "#6b4a8f", spark: "#a45fd0", ripple: "80,40,110" },
    ];
    const skin = palette[stage];
    // 真正的直线能量射线：多股只是等距平行偏移，不允许贝塞尔弧线或螺旋摆动。
    const point = (q, strand) => {
      const gap = strands === 1 ? 0 : (strand - (strands - 1) / 2) * (7 + stage * 2);
      return { x: sx + dx * q + nx * gap, y: sy + dy * q + ny * gap };
    };
    const trace = (strand, from, to) => {
      const a = point(from, strand);
      const b = point(to, strand);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    };

    // ① 发射阶段：直线光束 + 沿线奔行的星体碎片。
    if (p < 0.44) {
      const beamAlpha = Math.min(1, p / 0.05) * (p < 0.28 ? 1 : Math.max(0, (0.44 - p) / 0.16));
      const head = Math.min(1, p / 0.2);
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalAlpha = beamAlpha;
      // 空间涟漪：以射线为轴的同心椭圆，3 连开始出现，10 连变金色并加密。
      if (stage >= 2) {
        const angle = Math.atan2(dy, dx);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(angle);
        const ripples = stage >= 4 ? 6 : stage >= 3 ? 4 : 3;
        for (let k = 0; k < ripples; k += 1) {
          const q = ((k + 1) / (ripples + 1)) * head;
          if (q <= 0) continue;
          const wave = Math.sin(wt * 3 + k * 1.4) * 0.5 + 0.5;
          const rx = 5 + wave * 5 + stage * 1.2;
          const ry = (18 + stage * 7 + k * 4) * Math.sin(q * Math.PI) * (0.75 + wave * 0.45);
          ctx.strokeStyle = `rgba(${skin.ripple},${(0.16 + stage * 0.045).toFixed(3)})`;
          ctx.lineWidth = stage >= 4 ? 1.8 : 1.2;
          ctx.beginPath();
          ctx.ellipse(len * q, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      // 单条射线逐级加粗：4.5 → 6.5 → 8.5 → 11 → 14px，颜色由亮蓝转深紫近黑。
      ctx.shadowColor = skin.mid;
      ctx.shadowBlur = 12 + stage * 5;
      ctx.strokeStyle = skin.outer;
      ctx.lineWidth = 4.5 + stage * 2.4;
      trace(0, 0, head); ctx.stroke();
      ctx.shadowBlur = 7 + stage * 2;
      ctx.strokeStyle = skin.mid;
      ctx.lineWidth = 2.2 + stage * 1.3;
      trace(0, 0, head); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = skin.hot;
      ctx.lineWidth = 1 + stage * 0.15;
      trace(0, 0, head); ctx.stroke();
      if (stage >= 3) {
        ctx.strokeStyle = skin.spark;
        ctx.globalAlpha = beamAlpha * 0.55;
        ctx.lineWidth = 0.8;
        trace(0, 0, head); ctx.stroke();
        ctx.globalAlpha = beamAlpha;
      }
      const beads = 12 + stage * 8;
      for (let i = 0; i <= beads; i += 1) {
        const q = i / beads;
        if (q > head) continue;
        const pt = point(q, strands > 1 ? i % strands : 0);
        const nearHead = 1 - Math.min(1, Math.abs(head - q) * 5);
        ctx.fillStyle = nearHead > 0.2 ? "#ffffff" : skin.spark;
        ctx.globalAlpha = beamAlpha * (0.3 + nearHead * 0.7);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1 + nearHead * 2.8 + (stage >= 3 && i % 5 === 0 ? 1.5 : 0), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // ② 黑洞形成 → 吞星 → 快速塌陷：连击越高，吸积盘越多、黑洞越大、吞星越猛。
    const grow = Math.min(1, Math.max(0, (p - 0.08) / 0.24));
    const collapse = Math.max(0, (p - 0.68) / 0.22);
    const collapseEase = collapse * collapse;
    const scale = (0.42 + 0.68 * grow + level * 0.09) * (1 - (0.42 + level * 0.06) * collapseEase);
    const spin = p * (6.4 + level * 1.6);
    const alpha = Math.min(1, Math.max(0, (p - 0.08) / 0.12))
      * Math.min(1, life / 0.2) * (1 - collapse * 0.35);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.lineCap = "round";

    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 54 + collapse * 10);
    halo.addColorStop(0, "rgba(8,4,26,0.96)");
    halo.addColorStop(0.34, "rgba(126,82,246,0.42)");
    halo.addColorStop(0.68, "rgba(96,180,255,0.18)");
    halo.addColorStop(1, "rgba(96,180,255,0)");
    ctx.fillStyle = halo;
    ctx.globalAlpha = alpha * 0.92;
    ctx.beginPath();
    ctx.arc(0, 0, 54 + collapse * 10, 0, Math.PI * 2);
    ctx.fill();

    const rings = 3 + level + (stage >= 4 ? 1 : 0);
    for (let k = 0; k < rings; k += 1) {
      ctx.save();
      ctx.rotate((k % 2 ? -1 : 1) * spin * (0.75 + k * 0.28));
      ctx.scale(1, 0.32 + k * 0.05);
      const ringR = (20 + k * 8) * (1 - collapseEase * (0.18 + k * 0.06));
      ctx.strokeStyle = k === 0 ? "#c3b3ff" : k === 1 ? "#82b8ff" : "#5272e0";
      ctx.lineWidth = 3.4 - k * 0.7 + collapse * 1.2;
      ctx.globalAlpha = alpha * (0.8 - k * 0.14);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#f2fbff";
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = alpha * 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, spin % (Math.PI * 2), (spin % (Math.PI * 2)) + 0.8);
      ctx.stroke();
      ctx.restore();
    }

    const holeR = (16 + level * 2 + (stage >= 4 ? 2 : 0)) * (1 - collapseEase * 0.62);
    const hole = ctx.createRadialGradient(0, 0, 2, 0, 0, holeR);
    hole.addColorStop(0, "#03010b");
    hole.addColorStop(0.76, "#08041c");
    hole.addColorStop(1, "#35216c");
    ctx.fillStyle = hole;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(0, 0, holeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d8c8ff";
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = alpha * 0.98;
    ctx.beginPath();
    ctx.arc(0, 0, holeR + 0.8, 0, Math.PI * 2);
    ctx.stroke();

    const stars = 14 + level * 6 + (stage >= 4 ? 4 : 0);
    for (let i = 0; i < stars; i += 1) {
      const speed = 0.9 + (i % 4) * 0.08 + collapse * 1.6;
      const phase = (p * speed + i / stars) % 1;
      const r = 50 - phase * 38;
      if (r <= holeR) continue;
      const ang = i * 1.73 + phase * Math.PI * (2.4 + collapse * 1.6);
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r * 0.55;
      const size = Math.max(0.6, 2.3 - phase * 1.5);
      ctx.fillStyle = i % 3 === 0 ? "#bff0ff" : "#f4f7ff";
      ctx.globalAlpha = alpha * (0.45 + phase * 0.55);
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(px - size * 2.2, py); ctx.lineTo(px + size * 2.2, py);
        ctx.moveTo(px, py - size * 2.2); ctx.lineTo(px, py + size * 2.2);
        ctx.stroke();
      }
      const tail = 4 + phase * 5;
      ctx.strokeStyle = "#9db4ff";
      ctx.lineWidth = 1;
      ctx.globalAlpha = alpha * 0.36 * (1 - phase);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - Math.cos(ang) * tail, py - Math.sin(ang) * tail * 0.55);
      ctx.stroke();
    }
    ctx.restore();

    // ③ 塌陷爆闪：黑洞收缩后炸出空间波纹，连击越高波纹越宽。
    if (p > 0.68) {
      const cp = Math.min(1, (p - 0.68) / 0.22);
      const flash = Math.sin(cp * Math.PI);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = flash * 0.95;
      ctx.shadowColor = "#b9a6ff";
      ctx.shadowBlur = 16;
      ctx.strokeStyle = "#e6e2ff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 12 + cp * (48 + level * 12 + (stage >= 4 ? 16 : 0)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#7fc9ff";
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = flash * 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, 20 + cp * (62 + level * 16 + (stage >= 4 ? 20 : 0)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = flash * 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, 4 + flash * (5 + level + (stage >= 4 ? 2 : 0)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 星云五连完美大招：黑洞极限扩大，内部浮现一片缓缓旋转的星空，随后整体慢慢消散。
  // 纯视觉，只接收 life 派生的进度，不读任何游戏状态；与常规 drawNebulaBeam 互斥。
  drawNebulaCollapse(ctx, landX, landY, life) {
    if (life <= 0) return;
    const p = Math.min(1, Math.max(0, 1 - life));
    const cx = landX;
    const cy = landY - BOX * 0.7;
    const grow = Math.min(1, p / 0.3);              // 极限扩大
    const ease = 1 - (1 - grow) * (1 - grow);
    const vanish = Math.max(0, (p - 0.62) / 0.38);  // 慢慢消失
    const R = 20 + ease * 118;                      // 半径 20 → 138，远超常规黑洞
    const alpha = Math.min(1, p / 0.06) * (1 - vanish);
    if (alpha <= 0.002) return;
    ctx.save();
    ctx.translate(cx, cy);

    // ① 吸积盘：两道倾斜旋转的光环，把注意力聚向即将张开的黑洞。
    ctx.lineCap = "round";
    for (let k = 0; k < 2; k += 1) {
      ctx.save();
      ctx.rotate((k ? -1 : 1) * p * 2.6);
      ctx.scale(1, 0.3 + k * 0.12);
      ctx.strokeStyle = k ? `rgba(150,120,255,${(alpha * 0.55).toFixed(3)})` : `rgba(130,200,255,${(alpha * 0.7).toFixed(3)})`;
      ctx.lineWidth = 3 + k;
      ctx.shadowColor = "#9c7bff"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(0, 0, R * (1.08 + k * 0.16), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.shadowBlur = 0;

    // ② 引力透镜外晕：从蓝紫渐变到近黑的柔边，说明这是一处空间塌陷。
    const halo = ctx.createRadialGradient(0, 0, R * 0.7, 0, 0, R * 1.22);
    halo.addColorStop(0, "rgba(8,4,28,0)");
    halo.addColorStop(0.5, `rgba(110,70,220,${(alpha * 0.4).toFixed(3)})`);
    halo.addColorStop(1, "rgba(90,150,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.22, 0, Math.PI * 2); ctx.fill();

    // ③ 黑洞内部星空：在圆形内裁切，画深空渐变 + 缓缓旋转的星点与星云带。
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
    const deep = ctx.createRadialGradient(0, 0, 2, 0, 0, R);
    deep.addColorStop(0, "#02010c");
    deep.addColorStop(0.68, "#0a0524");
    deep.addColorStop(1, "#201046");
    ctx.fillStyle = deep;
    ctx.fillRect(-R, -R, R * 2, R * 2);
    // 内部星云带：几道半透明椭圆色雾，随进度缓慢转向。
    const spin = p * 1.6;
    for (let i = 0; i < 3; i += 1) {
      ctx.save();
      ctx.rotate(spin * (i % 2 ? -1 : 1) * (0.6 + i * 0.2));
      ctx.scale(1, 0.34);
      const ng = ctx.createRadialGradient(0, 0, 4, 0, 0, R * 0.92);
      ng.addColorStop(0, "rgba(150,110,255,0)");
      ng.addColorStop(0.6, `rgba(${i === 1 ? "90,170,255" : "170,110,240"},${(alpha * 0.24).toFixed(3)})`);
      ng.addColorStop(1, "rgba(120,90,220,0)");
      ctx.fillStyle = ng;
      ctx.beginPath(); ctx.arc(0, 0, R * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // 星点：越靠近扩大完成越亮，随星空一起慢慢淡出。
    const starAlpha = alpha * Math.min(1, Math.max(0, (p - 0.2) / 0.2));
    for (let i = 0; i < 54; i += 1) {
      const ang = i * 2.399 + spin * (0.4 + (i % 4) * 0.12);
      const rad = (0.12 + ((i * 37) % 100) / 100 * 0.84) * R;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      const tw = 0.55 + 0.45 * Math.abs(Math.sin(p * 20 + i));
      const size = (i % 9 === 0 ? 2.1 : 1.1) * (0.7 + tw * 0.5);
      ctx.fillStyle = i % 5 === 0 ? `rgba(255,240,210,${(starAlpha * tw).toFixed(3)})` : `rgba(190,220,255,${(starAlpha * tw).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2); ctx.fill();
      if (i % 9 === 0) {
        ctx.strokeStyle = `rgba(210,230,255,${(starAlpha * tw * 0.7).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(px - size * 2.4, py); ctx.lineTo(px + size * 2.4, py);
        ctx.moveTo(px, py - size * 2.4); ctx.lineTo(px, py + size * 2.4);
        ctx.stroke();
      }
    }
    ctx.restore();

    // ④ 事件视界：亮环随扩大变薄、随消散变淡，给星空一个清晰边界。
    ctx.strokeStyle = `rgba(214,198,255,${(alpha * 0.95).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // 常驻底效：只环绕左侧塔身（x<70），且局限在中上部，绝不下沉到中部箱子堆叠区。
  // 纯视觉：只用 worldTime 驱动、不读写任何游戏状态；透明度极低，不影响落点判读。
  drawCraneAmbient(ctx) {
    const cfg = CRANE_FX[this.craneStyle.id];
    if (!cfg) return;
    const t = this.worldTime || 0;
    const glow = cfg.glow;
    const mastX = MAST_LEFT + 10;
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.filter = "none";
    if (cfg.ambient === "frostMist") {
      // 极地冰川常驻：塔身旁的冰雾 + 缓慢飘落的雪晶 + 淡冰裂纹，只在 x<70、y<470。
      ctx.fillStyle = glow;
      for (let i = 0; i < 5; i += 1) {
        const px = mastX + Math.sin(t * 0.35 + i * 1.3) * 13;
        const py = 240 + i * 44 + Math.sin(t * 0.6 + i) * 6;
        ctx.globalAlpha = 0.06 + 0.04 * (0.5 + 0.5 * Math.sin(t * 0.5 + i));
        ctx.beginPath();
        ctx.ellipse(px, py, 22, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // 雪晶：小菱形与十字星，缓慢下落，越靠下越淡。
      for (let i = 0; i < 9; i += 1) {
        const q = (t * 0.06 + i / 9) % 1;
        const px = mastX + Math.sin(t * 0.5 + i * 2.1) * 16;
        const py = 220 + q * 230;
        const r = 1.4 + (i % 3) * 0.5;
        ctx.globalAlpha = 0.24 * (1 - q * 0.6);
        ctx.beginPath();
        ctx.moveTo(px, py - r); ctx.lineTo(px + r, py);
        ctx.lineTo(px, py + r); ctx.lineTo(px - r, py);
        ctx.closePath(); ctx.fill();
        if (i % 3 === 0) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(px - r * 1.8, py); ctx.lineTo(px + r * 1.8, py);
          ctx.moveTo(px, py - r * 1.8); ctx.lineTo(px, py + r * 1.8);
          ctx.stroke();
        }
      }
      // 塔身冰裂纹：三条淡蓝折线，静态骨架仅随 worldTime 微微呼吸。
      ctx.strokeStyle = "#bceeff";
      ctx.lineWidth = 0.9;
      ctx.globalAlpha = 0.1 + 0.04 * Math.sin(t * 0.8);
      for (let k = 0; k < 3; k += 1) {
        const bx = mastX - 2 + k * 8;
        ctx.beginPath();
        ctx.moveTo(bx, 268 + k * 20);
        ctx.lineTo(bx + 5, 292 + k * 20);
        ctx.lineTo(bx - 2, 314 + k * 20);
        ctx.lineTo(bx + 4, 338 + k * 20);
        ctx.stroke();
      }
    } else if (cfg.ambient === "petalDrift") {
      ctx.fillStyle = glow;
      for (let i = 0; i < 6; i += 1) {
        const px = mastX + Math.sin(t * 0.4 + i * 1.7) * 18;
        const py = 200 + ((t * 10 + i * 52) % 260);
        ctx.globalAlpha = 0.14;
        ctx.beginPath();
        ctx.ellipse(px, py, 3.4, 2, t * 0.3 + i, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.ambient === "sonarMist") {
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i += 1) {
        const phase = (t * 0.3 + i / 3) % 1;
        ctx.globalAlpha = 0.13 * (1 - phase);
        ctx.beginPath();
        ctx.arc(mastX, 360, 18 + phase * 46, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
    } else if (cfg.ambient === "staticArc") {
      // 雷电常驻：吊臂上静态弱电流纹路，电弧静止、无跳动闪光（不读 worldTime）。
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.16;
      const railY = BOOM_Y + 2;
      ctx.beginPath();
      ctx.moveTo(MAST_LEFT + 4, railY);
      for (let x = MAST_LEFT + 4; x < 150; x += 12) {
        ctx.lineTo(x + 6, railY - 3);
        ctx.lineTo(x + 12, railY + 2);
      }
      ctx.stroke();
      ctx.globalAlpha = 0.13;
      ctx.beginPath();
      ctx.moveTo(mastX - 2, 230);
      for (let y = 230; y < 440; y += 22) {
        ctx.lineTo(mastX + 3, y + 11);
        ctx.lineTo(mastX - 2, y + 22);
      }
      ctx.stroke();
    } else if (cfg.ambient === "leafDrift") {
      // 翡翠园林常驻：温润玉雾（几团缓慢起伏的青玉光晕）+ 轻盈竹叶，只在左侧塔身带。
      ctx.fillStyle = "#a7dcbe";
      for (let i = 0; i < 3; i += 1) {
        const px = mastX + Math.sin(t * 0.3 + i * 2) * 15;
        const py = 262 + i * 66 + Math.sin(t * 0.5 + i) * 8;
        ctx.globalAlpha = 0.1 + 0.04 * (0.5 + 0.5 * Math.sin(t * 0.6 + i));
        ctx.beginPath();
        ctx.ellipse(px, py, 22, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#2f8f66";
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 5; i += 1) {
        const px = mastX + Math.sin(t * 0.35 + i * 1.9) * 18;
        const py = 214 + ((t * 9 + i * 52) % 244);
        const sway = Math.sin(t * 0.9 + i) * 0.7;
        ctx.globalAlpha = 0.15;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(sway + 0.5);
        // 细长竹叶：两条对称弧线 + 一条叶脉。
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(4, 0, 0, 5);
        ctx.quadraticCurveTo(-4, 0, 0, -5);
        ctx.stroke();
        ctx.globalAlpha = 0.08;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(0, 4);
        ctx.stroke();
        ctx.restore();
      }
    } else if (cfg.ambient === "starMist") {
      ctx.fillStyle = glow;
      for (let i = 0; i < 8; i += 1) {
        const px = mastX + Math.sin(t * 0.25 + i * 1.5) * 20;
        const py = 200 + ((t * 5 + i * 34) % 250);
        const twinkle = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.4);
        ctx.globalAlpha = 0.1 + twinkle * 0.12;
        ctx.beginPath();
        ctx.arc(px, py, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.ambient === "airMist") {
      // 蒸汽铁师常驻：塔身带几缕缓慢上浮的稀薄白雾，提示储气中；只在左侧塔身带。
      ctx.fillStyle = glow;
      for (let i = 0; i < 5; i += 1) {
        const px = mastX + Math.sin(t * 0.5 + i * 1.7) * 12;
        const life = (t * 0.22 + i / 5) % 1;
        const py = 220 + life * 260;
        ctx.globalAlpha = 0.16 * (1 - life);
        ctx.beginPath();
        ctx.arc(px, py, 3 + life * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.ambient === "gearMist") {
      // 蒸汽铁师常驻：塔身旁两枚低速转动的齿轮 + 少量向上轻排的蒸汽，只在左侧塔身带。
      ctx.strokeStyle = "#d8a24a";
      ctx.lineWidth = 2;
      for (const [gy, gr] of [[268, 11], [368, 8]]) {
        ctx.save();
        ctx.translate(mastX + 6, gy);
        ctx.rotate(t * 0.35 * (gr === 11 ? 1 : -1));
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        ctx.arc(0, 0, gr, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k += 1) {
          const a = (Math.PI * 2 * k) / 8;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (gr - 3), Math.sin(a) * (gr - 3));
          ctx.lineTo(Math.cos(a) * (gr + 3), Math.sin(a) * (gr + 3));
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.fillStyle = "#e9d9ae";
      for (let i = 0; i < 3; i += 1) {
        const p = (t * 0.22 + i / 3) % 1;
        const px = mastX + 10 + Math.sin(t * 0.6 + i) * 6;
        const py = 430 - p * 120;
        ctx.globalAlpha = 0.12 * (1 - p);
        ctx.beginPath();
        ctx.arc(px, py, 4 + p * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.ambient === "emberGlow") {
      // 烈焰凤凰常驻：塔身暗纹的暖橙呼吸光晕 + 几粒上飘余火，低亮度无明火，只在塔身带。
      ctx.fillStyle = "#ff7a3c";
      for (let i = 0; i < 3; i += 1) {
        const px = mastX + Math.sin(t * 0.3 + i * 2) * 12;
        const py = 280 + i * 70;
        ctx.globalAlpha = 0.05 + 0.045 * (0.5 + 0.5 * Math.sin(t * 1.1 + i));
        ctx.beginPath();
        ctx.ellipse(px, py, 18, 30, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffd05a";
      for (let i = 0; i < 4; i += 1) {
        const p = (t * 0.3 + i * 0.25) % 1;
        const px = mastX + Math.sin(t + i * 1.8) * 8;
        const py = 430 - p * 150;
        ctx.globalAlpha = 0.14 * (1 - p);
        ctx.beginPath();
        ctx.arc(px, py, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.ambient === "holoGrid") {
      // 纳米隐者常驻：青色全息六边网格 + 上下扫掠的扫描面 + 沿塔身爬行的数据包。
      const hex = (x, y, r) => {
        ctx.beginPath();
        for (let i = 0; i <= 6; i += 1) {
          const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
          const px = x + Math.cos(a) * r;
          const py = y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };
      ctx.strokeStyle = "#39e6cf";
      ctx.lineWidth = 0.8;
      ctx.globalAlpha = 0.12;
      for (let y = 242; y < 452; y += 14) {
        ctx.beginPath(); ctx.moveTo(mastX - 4, y); ctx.lineTo(mastX + 24, y); ctx.stroke();
      }
      for (let x = mastX - 4; x < mastX + 25; x += 12) {
        ctx.beginPath(); ctx.moveTo(x, 242); ctx.lineTo(x, 452); ctx.stroke();
      }
      ctx.globalAlpha = 0.2;
      for (let i = 0; i < 4; i += 1) hex(mastX + 10, 260 + i * 54, 13);
      // 扫描面：亮线 + 半透明扫过区域，缓慢下移。
      const scanY = 242 + ((t * 44) % 210);
      const sweep = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
      sweep.addColorStop(0, "rgba(80,255,230,0)");
      sweep.addColorStop(0.5, "rgba(80,255,230,0.22)");
      sweep.addColorStop(1, "rgba(80,255,230,0)");
      ctx.fillStyle = sweep;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(mastX - 4, scanY - 12, 28, 24);
      ctx.strokeStyle = "#8ffff0";
      ctx.globalAlpha = 0.34;
      ctx.beginPath(); ctx.moveTo(mastX - 4, scanY); ctx.lineTo(mastX + 24, scanY); ctx.stroke();
      // 数据包：青白色小方块沿网格向上爬行。
      ctx.fillStyle = "#d8fff8";
      for (let i = 0; i < 5; i += 1) {
        const q = (t * 0.16 + i / 5) % 1;
        const px = mastX + 2 + (i % 3) * 9;
        const py = 452 - q * 210;
        ctx.globalAlpha = 0.45 * (1 - q * 0.5);
        ctx.fillRect(px - 1.4, py - 1.4, 2.8, 2.8);
      }
    } else if (cfg.ambient === "forgeEmbers") {
      // 黑钢熔炉常驻：塔身带里几粒缓慢滴落的橙红熔渣，越落越暗。只贴塔身，不进堆叠区。
      ctx.fillStyle = "#ff6a2c";
      for (let i = 0; i < 5; i += 1) {
        const q = (t * 0.13 + i / 5) % 1;
        const px = mastX + Math.sin(t * 0.5 + i * 1.7) * 7;
        const py = 262 + q * 158;
        ctx.globalAlpha = 0.5 * (1 - q * 0.9);
        ctx.beginPath();
        ctx.arc(px, py, 1.1 + (i % 2) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffcf7a";
      for (let i = 0; i < 3; i += 1) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.2);
        ctx.globalAlpha = 0.06 + pulse * 0.1;
        ctx.beginPath();
        ctx.ellipse(mastX + 4, 286 + i * 62, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.ambient === "goldDust") {
      // 鎏金圣殿常驻：塔身带上浮的细金尘，暖色微光呼吸。与鎏金圣殿箱同语汇。
      ctx.fillStyle = "#ffe9a8";
      for (let i = 0; i < 6; i += 1) {
        const q = (t * 0.1 + i / 6) % 1;
        const px = mastX + Math.sin(t * 0.55 + i * 1.5) * 10;
        const py = 450 - q * 180;
        ctx.globalAlpha = 0.32 * (1 - q * 0.65);
        ctx.beginPath();
        ctx.arc(px, py, 0.8 + (i % 3) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#ffd77a";
      ctx.lineWidth = 0.9;
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 3; i += 1) {
        const gy = 290 + i * 58;
        ctx.beginPath();
        ctx.arc(mastX + 12, gy, 14, -0.8, 0.8);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 命中爆发：箱子落稳瞬间的一次性效果。纯视觉：只接收进度/分档，不读也不写任何游戏状态。
  // 连击命中升级层按 1/3/5/10 四档触发：小信号 → 吊钩轨迹 → 塔身充能+粒子爆发 → 虚影掠过。
  // 只有「3 连」里程碑会短暂显示一次「完美连击 ×3」，其余档位不再出现数字徽章。
  drawComboImpactBoost(ctx, id, tier, progress, life, fxX = 0, fxY = 0) {
    const theme = COMBO_THEME[id];
    if (!theme) return;
    const stage = Math.min(4, Math.max(1, tier));
    const level = visualTier(stage);
    const fade = Math.max(0, Math.min(1, life));
    const scale = stage >= 3 ? 1 : stage >= 2 ? 0.86 : 0.68;
    ctx.save();
    // source-over 饱和绘制：与签名特效叠加时不再洗成白圈，保留各塔吊主题色。
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    // ① 双层主题色冲击环：连击越高环越大、线越厚。
    // 凤凰例外：不画任何环绕环与环绕符号——那看起来是"一圈三角形火圈"，
    // 用户要的是凤凰身上冒火，所以凤凰只有本体火焰＋白热光＋上升火星。
    const isBlazeBody = id === "phoenix";
    // 黑钢熔炉由 drawForgeWeldMark 统一画白热锻缝，不再叠公共环＋四芒符号。
    const hasOwnImpactMark = id === "blacksteel";
    if (!isBlazeBody && !hasOwnImpactMark) {
      for (let k = 0; k < 2; k += 1) {
        const r = (32 + k * 18 + progress * 48) * scale;
        ctx.lineWidth = (3 + level * 1.6 - k * 1.1) * fade;
        ctx.strokeStyle = themeRgba(theme.main, (0.92 - k * 0.22) * fade);
        ctx.globalAlpha = fade * (1 - progress * 0.3);
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // ② 环绕专属符号：小信号四枚 / 轨迹七枚 / 充能及以上十枚。
      const marks = stage >= 3 ? 10 : stage >= 2 ? 7 : 4;
      ctx.fillStyle = theme.main;
      ctx.strokeStyle = theme.hot;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = fade;
      for (let i = 0; i < marks; i += 1) {
        const a = (Math.PI * 2 * i) / marks + progress * 0.8;
        const d = (40 + progress * 40) * scale;
        this.drawComboMotif(ctx, theme.motif, Math.cos(a) * d, Math.sin(a) * d * 0.62, 3.2 + level);
      }
    }
    // ③ 连击进化：由每套塔吊的专属形态随连击质变，不常驻数字。
    this.drawComboEvolutionForm(ctx, id, stage, progress, fade);
    // ④ 5 连起塔身能量增强：用绝对坐标短促扫过塔身，随后立刻恢复。
    if (stage >= 3) this.drawComboTowerCharge(ctx, id, stage, progress, fade, fxX, fxY);
    // ⑤ 冰川 3 连里程碑：只短暂出现一次，不做常驻连击数。
    if (stage === 2 && id === "glacier" && progress < 0.32) {
      ctx.save();
      ctx.globalAlpha = fade * (1 - progress / 0.32);
      const textY = -BOX / 2 - 30 - progress * 14;
      ctx.fillStyle = "rgba(18,78,112,0.78)";
      ctx.fillRect(-48, textY - 13, 96, 17);
      ctx.fillStyle = "#ffffff";
      ctx.font = "600 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("完美连击 ×3", 0, textY);
      ctx.restore();
    }
    ctx.restore();
  }

  // 塔身能量增强：5 连/10 连时，沿塔身短促流过主题色充能带与扫描脉冲。
  // 从落箱局部坐标还原到绝对坐标绘制，不读写游戏状态；透明度随 life 衰减。
  drawComboTowerCharge(ctx, id, stage, progress, fade, fxX = 0, fxY = 0) {
    const theme = COMBO_THEME[id];
    if (!theme) return;
    const mastX = MAST_LEFT + 22;
    const top = BOOM_Y + 12;
    const bottom = Math.max(top + 60, Math.min(GROUND, fxY + 120));
    ctx.save();
    ctx.translate(-fxX, -fxY);
    const band = ctx.createLinearGradient(mastX, top, mastX, bottom);
    band.addColorStop(0, themeRgba(theme.hot, 0));
    band.addColorStop(0.35, themeRgba(theme.main, 0.55));
    band.addColorStop(1, themeRgba(theme.main, 0));
    ctx.fillStyle = band;
    ctx.globalAlpha = fade * (stage >= 4 ? 0.72 : 0.55);
    ctx.fillRect(mastX - 8, top, 16, bottom - top);
    ctx.strokeStyle = theme.hot;
    ctx.lineWidth = 1.6;
    const pulses = stage >= 4 ? 7 : 4;
    const t = this.worldTime || 0;
    for (let i = 0; i < pulses; i += 1) {
      const q = (t * 0.35 + i / pulses) % 1;
      const y = top + (bottom - top) * q;
      ctx.globalAlpha = fade * (0.22 + 0.5 * Math.sin(q * Math.PI)) * (1 - Math.abs(q - 0.5) * 0.4);
      ctx.beginPath();
      ctx.moveTo(mastX - 9, y);
      ctx.lineTo(mastX + 9, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 连击进化形态：1/3/5/10 四档，每套塔吊按自己的语言强化，绝不硬搬冰川的冰鸟。
  // 1 次落点小信号 → 3 次吊钩轨迹 → 5 次塔身充能+主题爆发 → 10 次专属虚影掠过。
  // 花瓣龙卷、深渊漩涡、翡翠藤蔓、极地暴雪、星云坍缩、蒸汽齿轮、纳米蜂群、
  // 凤凰火羽升腾是纯渲染，不读写任何游戏状态。
  drawComboEvolutionForm(ctx, id, tier, progress, fade) {
    const stage = Math.min(4, Math.max(1, tier));
    const theme = COMBO_THEME[id];
    if (!theme) return;
    const strong = stage >= 3;
    const ultimate = stage >= 4;
    const reach = ultimate ? 1.15 : strong ? 1 : stage >= 2 ? 0.78 : 0.5;
    const spin = progress * (strong ? 3.2 : 2.2);
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowBlur = 0;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = fade * (0.9 - progress * 0.2);
    ctx.fillStyle = theme.main;
    ctx.strokeStyle = theme.hot;

    // 1 次完美：只留一个落点小信号，不铺满画面。
    // 黑钢例外：落箱命中已经有撞击火花，连击层不再画第二个，避免重复。
    if (stage === 1 && id !== "blacksteel") {
      ctx.globalAlpha = fade * 0.9;
      this.drawComboMotif(ctx, theme.motif, 0, -BOX * 0.34, 2.6);
    }
    // 3 次完美：吊钩到落点之间是一条连续的主题光带，不再是断续折线/假冰霜。
    // 冰川用半透明冰雾带＋小冰晶，其他塔吊只做同构的主题光带，不硬搬冰元素。
    if (stage >= 2) {
      const topY = -BOX / 2 - 8;
      const length = 52 + stage * 6;
      const frost = ctx.createLinearGradient(0, topY - length, 0, topY);
      if (id === "glacier") {
        frost.addColorStop(0, "rgba(120,205,245,0)");
        frost.addColorStop(0.45, "rgba(176,229,255,0.62)");
        frost.addColorStop(1, "rgba(120,205,245,0)");
      } else {
        frost.addColorStop(0, themeRgba(theme.main, 0));
        frost.addColorStop(0.5, themeRgba(theme.main, 0.42));
        frost.addColorStop(1, themeRgba(theme.main, 0));
      }
      ctx.fillStyle = frost;
      ctx.globalAlpha = fade * (id === "glacier" ? 0.9 : 0.6);
      ctx.beginPath();
      ctx.moveTo(-7, topY + 4);
      ctx.quadraticCurveTo(-3, topY - length * 0.52, -1.5, topY - length);
      ctx.lineTo(1.5, topY - length);
      ctx.quadraticCurveTo(3, topY - length * 0.52, 7, topY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = id === "glacier" ? "#bfe9ff" : theme.hot;
      ctx.fillStyle = id === "glacier" ? "#ffffff" : theme.main;
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i += 1) {
        const q = (i + 0.5) / 4;
        const px = Math.sin(spin + i * 1.3) * 2.4;
        const py = topY - length * q;
        ctx.globalAlpha = fade * (0.7 - q * 0.2);
        if (id === "blacksteel") {
          ctx.fillStyle = theme.hot;
          ctx.beginPath();
          ctx.ellipse(px, py, 1.1 + q * 0.8, 2.2 + q * 1.2, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = theme.main;
        } else {
          this.drawComboMotif(ctx, theme.motif, px, py, 1.4 + q * 1.4);
        }
      }
      ctx.fillStyle = theme.main;
    }

    if (id === "sakura") {
      // 花瓣龙卷：两/三股花瓣沿螺旋上升、边升边散。
      const arms = strong ? 3 : 2;
      for (let arm = 0; arm < arms; arm += 1) {
        for (let i = 0; i < 7; i += 1) {
          const q = i / 6;
          const a = spin + (arm * Math.PI * 2) / arms + q * 2.4;
          const r = (12 + q * 34) * reach;
          ctx.globalAlpha = fade * (0.9 - q * 0.4);
          this.drawComboMotif(ctx, "petal", Math.cos(a) * r, -q * 46 * reach + Math.sin(a) * r * 0.3, (2.6 + q * 2.4) * reach);
        }
      }
    } else if (id === "abyss") {
      // 深海漩涡：多条旋臂向中心收拢，边缘抛出气泡。
      const arms = strong ? 3 : 2;
      ctx.lineWidth = (strong ? 3 : 2) * fade;
      ctx.strokeStyle = theme.main;
      for (let arm = 0; arm < arms; arm += 1) {
        ctx.beginPath();
        for (let i = 0; i <= 26; i += 1) {
          const q = i / 26;
          const a = spin + (arm * Math.PI * 2) / arms + q * Math.PI * 2.4;
          const r = (5 + q * 52) * reach;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r * 0.55 - q * 12;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.globalAlpha = fade * 0.7;
        ctx.stroke();
      }
      ctx.fillStyle = theme.hot;
      for (let i = 0; i < (strong ? 12 : 8); i += 1) {
        const a = spin * 1.4 + (i * Math.PI * 2) / 12;
        const r = (22 + (i % 4) * 11) * reach;
        ctx.globalAlpha = fade * (0.4 + 0.4 * Math.sin(i + spin));
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.55, 1.6 + (i % 3) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "jade") {
      // 翡翠藤蔓：从箱面生长的藤条抽枝长叶。
      const vines = strong ? 5 : 3;
      ctx.strokeStyle = theme.main;
      ctx.lineWidth = (strong ? 3.4 : 2.4) * fade;
      for (let v = 0; v < vines; v += 1) {
        const a = -Math.PI / 2 + (v - (vines - 1) / 2) * 0.55 + Math.sin(spin + v) * 0.12;
        const len = (38 + (v % 2) * 12) * reach;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10, 12);
        ctx.quadraticCurveTo(Math.cos(a) * len * 0.5 + Math.sin(spin) * 10, -len * 0.4, Math.cos(a) * len, -len);
        ctx.globalAlpha = fade * 0.85;
        ctx.stroke();
        ctx.fillStyle = theme.hot;
        for (let l = 1; l <= 3; l += 1) {
          const q = l / 4;
          this.drawComboMotif(ctx, "leaf", Math.cos(a) * len * q + (l % 2 ? 6 : -6), 12 - len * q, (2.4 + q * 1.6) * reach);
        }
      }
    } else if (id === "glacier") {
      // 极地暴雪：斜向雪线掠过 + 冰锥林立。
      ctx.strokeStyle = theme.hot;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < (strong ? 18 : 11); i += 1) {
        const y = -50 + ((i * 17 + progress * 90) % 110);
        const x = -60 + ((i * 31 + progress * 120) % 120);
        ctx.globalAlpha = fade * (0.35 + 0.45 * Math.abs(Math.sin(i + spin)));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 10, y + 6);
        ctx.stroke();
      }
      const shards = strong ? 7 : 5;
      ctx.fillStyle = theme.main;
      for (let i = 0; i < shards; i += 1) {
        const a = (Math.PI * 2 * i) / shards + spin * 0.2;
        const r = (24 + (i % 3) * 8) * reach;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r * 0.5;
        ctx.globalAlpha = fade * 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y + 10);
        ctx.lineTo(x - 4, y - 14 * reach);
        ctx.lineTo(x + 4, y - 14 * reach);
        ctx.closePath();
        ctx.fill();
      }
      // 5 连起：蓝色六角雪花＋白色亮芯向外爆发，浅色天空下也看得清。
      if (strong) {
        ctx.strokeStyle = "#3f9fd2";
        ctx.lineWidth = 1.2;
        const flakes = ultimate ? 28 : 18;
        for (let i = 0; i < flakes; i += 1) {
          const a = (Math.PI * 2 * i) / flakes + spin * 0.35;
          const q = (progress * 1.2 + (i % 5) * 0.12) % 1;
          const r = 12 + q * 66 * reach;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r * 0.55 - q * 10;
          ctx.globalAlpha = fade * (1 - q * 0.55) * 0.95;
          this.drawComboMotif(ctx, "ice", px, py, 2.4 + (i % 3) * 0.6);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(px, py, 1 + (i % 2) * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (id === "nebula") {
      // 星云坍缩：旋臂卷向中心黑洞，星芒被吸入。
      const arms = strong ? 4 : 2;
      ctx.strokeStyle = theme.main;
      ctx.lineWidth = (strong ? 3 : 2) * fade;
      for (let arm = 0; arm < arms; arm += 1) {
        ctx.beginPath();
        for (let i = 0; i <= 20; i += 1) {
          const q = i / 20;
          const a = spin + (arm * Math.PI * 2) / arms + q * 3;
          const r = (6 + q * 56) * reach;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r * 0.55;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.globalAlpha = fade * 0.7;
        ctx.stroke();
      }
      const holeR = (strong ? 22 : 14) * reach;
      const core = ctx.createRadialGradient(0, 0, 1, 0, 0, holeR * 1.8);
      core.addColorStop(0, "rgba(4,2,20,0.98)");
      core.addColorStop(0.5, themeRgba(theme.main, 0.7));
      core.addColorStop(1, themeRgba(theme.main, 0));
      ctx.fillStyle = core;
      ctx.globalAlpha = fade * 0.95;
      ctx.beginPath();
      ctx.arc(0, 0, holeR * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = theme.hot;
      for (let i = 0; i < (strong ? 8 : 5); i += 1) {
        const a = spin * 1.6 + (i * Math.PI * 2) / 8;
        const r = (30 + (i % 3) * 10) * reach;
        ctx.globalAlpha = fade * 0.8;
        this.drawComboMotif(ctx, "star", Math.cos(a) * r, Math.sin(a) * r * 0.55, 3.4 * reach);
      }
    } else if (id === "steampunk") {
      // 蒸汽机械：高压蒸汽团 + 抛飞的齿轮。
      const puffs = strong ? 7 : 4;
      for (let i = 0; i < puffs; i += 1) {
        const a = spin * 0.5 + (i * Math.PI * 2) / puffs;
        const r = (18 + i * 6) * reach;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.5 - 8;
        const pr = (16 + (i % 3) * 6) * reach;
        const puff = ctx.createRadialGradient(px, py, 1, px, py, pr);
        puff.addColorStop(0, themeRgba(theme.hot, 0.5));
        puff.addColorStop(1, themeRgba(theme.hot, 0));
        ctx.fillStyle = puff;
        ctx.globalAlpha = fade * 0.75;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = theme.main;
      ctx.strokeStyle = theme.hot;
      for (let i = 0; i < (strong ? 8 : 5); i += 1) {
        const dir = i % 2 ? 1 : -1;
        const q = progress * (0.7 + 0.04 * i);
        this.drawComboMotif(ctx, "gear", dir * (10 + q * 70 * reach), 10 - q * 56 * reach + q * q * 50, (3.4 + (i % 3)) * reach);
      }
    } else if (id === "nano") {
      // 纳米蜂群：六边力场层层扩张，蜂群单元沿力场巡游。
      ctx.strokeStyle = theme.main;
      ctx.lineWidth = 1.6;
      for (let ring = 0; ring < (strong ? 3 : 2); ring += 1) {
        const r = (20 + ring * 18 + progress * 10) * reach;
        ctx.globalAlpha = fade * (0.8 - ring * 0.2);
        ctx.beginPath();
        for (let i = 0; i <= 6; i += 1) {
          const a = (Math.PI * 2 * i) / 6 - Math.PI / 2 + spin * 0.15;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r * 0.6;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = theme.hot;
      const swarm = strong ? 14 : 9;
      for (let i = 0; i < swarm; i += 1) {
        const a = spin + (i * Math.PI * 2) / swarm;
        const r = (28 + (i % 4) * 11) * reach;
        ctx.globalAlpha = fade * (0.6 + 0.3 * Math.sin(i + spin));
        this.drawComboMotif(ctx, "hex", Math.cos(a) * r, Math.sin(a) * r * 0.6, 2.2 * reach);
      }
    } else if (id === "phoenix") {
      // 浴火重生：命中层已把凤凰换成「浑身火焰」的火凤素材，羽毛本身就是火。
      // 这里绝不再画任何环绕的火圈/锥形火舌，只叠加白热羽缘光与向上飘的火星；
      // 连击越高白热越亮、火星越多。素材与命中层同一变换，不会出现两只凤凰。
      const blaze = this.assets?.phoenixBlazeSprite || this.assets?.phoenixSprite;
      const t = this.worldTime || 0;
      const rise = progress * 18;
      const scale = 1.28 + progress * 0.18;
      if (blaze?.width) {
        ctx.save();
        ctx.translate(0, -rise);
        ctx.scale(scale, scale);
        ctx.globalAlpha = fade * (0.2 + stage * 0.08);
        ctx.shadowColor = "#fff2bc";
        ctx.shadowBlur = 14 + stage * 7;
        // 与 drawPhoenixSilhouette 同一位置同一尺寸，只出光晕。
        ctx.drawImage(blaze, -40, -58, 80, 104);
        ctx.restore();
      }
      // 火星：只从凤凰上半身向上飘散，不再绕凤凰排成一圈。
      const sparks = ultimate ? 22 : strong ? 16 : stage >= 2 ? 12 : 7;
      ctx.fillStyle = "#ffd68a";
      for (let i = 0; i < sparks; i += 1) {
        const q = (progress * 1.6 + i / sparks) % 1;
        const px = -32 + (i / sparks) * 64 + Math.sin(t * 2 + i * 1.7) * 6;
        const py = -20 - q * (70 + (i % 3) * 18);
        ctx.globalAlpha = fade * (1 - q) * 0.8;
        ctx.beginPath();
        ctx.arc(px, py, 0.9 + (i % 3) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "volt") {
      // 雷霆缠绕：细电弧绕箱旋升，与主放电（drawVoltBolt）互补。
      ctx.strokeStyle = theme.hot;
      ctx.lineWidth = 1.6;
      for (let arc = 0; arc < (strong ? 3 : 2); arc += 1) {
        ctx.beginPath();
        for (let i = 0; i <= 10; i += 1) {
          const q = i / 10;
          const a = spin * (arc % 2 ? -1 : 1) + q * Math.PI * 1.4 + arc * 2.1;
          const r = (26 + arc * 10) * reach;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r * 0.5 - q * 18;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y + Math.sin(i * 3 + spin) * 3);
        }
        ctx.globalAlpha = fade * 0.85;
        ctx.stroke();
      }
    } else if (id === "blacksteel") {
      // 黑钢熔炉：连击越高钢口越宽、淬火蒸汽越猛；打铁匠本身由落箱命中层画一次，
      // 这里只叠加更宽的锻缝与更盛的汽，不重复画人/锤，也不铺环与四芒。
      const markSize = (14 + progress * 10) * reach;
      const heat = 1 - Math.min(1, Math.max(0, (progress - 0.2) / 0.55));
      this.drawForgeQuench(ctx, 0, -5, markSize * 1.05, fade * (strong ? 1 : 0.72), progress * 0.9);
      this.drawForgeWeldMark(ctx, 0, 0, markSize, fade * 0.9, strong ? 1.15 : 1, heat);
    } else if (id === "aureate") {
      // 鎏金圣殿：金色日冕环由箱心荡开，小冠尖沿环巡游，与鎏金圣殿箱同语汇。
      ctx.strokeStyle = theme.main;
      ctx.fillStyle = theme.hot;
      for (let ring = 0; ring < (strong ? 3 : 2); ring += 1) {
        const r = (22 + ring * 16 + progress * 12) * reach;
        ctx.lineWidth = ring === 0 ? 2.2 : 1;
        ctx.globalAlpha = fade * (0.75 - ring * 0.18);
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
      }
      const crowns = strong ? 8 : 5;
      for (let i = 0; i < crowns; i += 1) {
        const a = spin * 0.5 + (i * Math.PI * 2) / crowns;
        const r = (32 + (i % 2) * 14) * reach;
        ctx.globalAlpha = fade * 0.8;
        this.drawComboMotif(ctx, "crown", Math.cos(a) * r, Math.sin(a) * r * 0.54, 2 * reach);
      }
    }
    // 10 连专属虚影：常规游戏由独立生命周期绘制；静态预览直接走这里。
    // 凤凰例外：不做飞天虚影，10 连质变就是上面停在箱顶的浴火形态。
    if (ultimate && !this.chainEcho && id !== "phoenix") this.drawComboPhantom(ctx, id, theme, progress, fade);
    ctx.restore();
  }

  // 冰/火凤凰每满 5 连专属：整幅背景里的巨大幻影特写。
  // 静止不动、只做忽隐忽现：放大头部让凤凰俯视盯着玩家，明暗呼吸叠高频闪烁，
  // 配合极淡的雾/火底光与粒子强化「幻影」而非贴图。纯渲染，只消费 settleCargo() 写入的状态。
  drawBackgroundPhantom(ctx) {
    const fx = this.chainEcho;
    if (!fx?.background || (fx.id !== "glacier" && fx.id !== "phoenix")) return;
    const isFire = fx.id === "phoenix";
    const q = Math.max(0, Math.min(1, (fx.total - fx.life) / fx.total));
    const smooth = (v) => {
      const c = Math.max(0, Math.min(1, v));
      return c * c * (3 - 2 * c);
    };
    const envelope = smooth(q / 0.12) * smooth((1 - q) / 0.32);
    if (envelope <= 0.002) return;
    const t = this.worldTime || 0;
    // 忽隐忽现：低频明暗呼吸（约 2 秒一轮）＋高频闪烁，最低仍留一层微光，不用硬切。
    const breathe = 0.5 + 0.5 * Math.sin(t * 3.1 + Math.sin(t * 0.9) * 1.4);
    const shimmer = 0.78 + 0.22 * Math.sin(t * 11.3);
    const alpha = envelope * (0.12 + 0.5 * breathe) * shimmer;

    // 主素材：正面昂首、盯着玩家的凤凰特写；旧三帧侧身素材只在弱网兜底。
    const grand = isFire ? this.assets?.phoenixGrand : this.assets?.icePhoenixGrand;
    const fallback = [
      this.assets?.icePhoenixSprite,
      this.assets?.icePhoenixUp || this.assets?.icePhoenixSprite,
      this.assets?.icePhoenixDown || this.assets?.icePhoenixSprite,
    ].filter((frame) => frame?.width);
    const art = grand?.width ? grand : fallback[0];
    if (!art?.width) return;

    // 静止特写：放大到头部占画面重点，并把头锚在塔吊下方的画面中部正视玩家。
    // 绝不飞行，只做极轻微的呼吸浮动；两张素材头部纵向位置不同，分别补偿。
    const cx = W * 0.5 + Math.sin(t * 0.45) * 5;
    const h = Math.max(H * 1.18, (W / (art.width / art.height)) * 1.5);
    const headFrac = isFire ? 0.28 : 0.54;
    const cy = H * 0.44 + (0.5 - headFrac) * h + Math.sin(t * 0.7) * 4;
    const tilt = Math.sin(t * 0.6) * 0.012;
    const pulse = 1 + Math.sin(t * 1.7) * 0.012;

    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    // 底光：从凤凰背后透出的雾/火辉光，让它像从场景深处浮现而不是贴纸。
    const veil = ctx.createRadialGradient(cx, cy, 6, cx, cy, h * 0.62);
    if (isFire) {
      veil.addColorStop(0, `rgba(255,148,48,${alpha * 0.2})`);
      veil.addColorStop(1, "rgba(190,48,12,0)");
    } else {
      veil.addColorStop(0, `rgba(174,226,255,${alpha * 0.18})`);
      veil.addColorStop(1, "rgba(120,190,255,0)");
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = veil;
    ctx.beginPath();
    ctx.ellipse(cx, cy, h * 0.62, h * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawFrame = (sprite, a, dx, dy, sx, sy, glow) => {
      const w = h * (sprite.width / sprite.height);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(cx + dx, cy + dy);
      ctx.rotate(tilt);
      ctx.scale(sx, sy);
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 18;
      }
      ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
      ctx.restore();
    };
    if (grand?.width) {
      // 轮廓光：浅色天空下冰凤也能读出轮廓；深色场景里火凤保持锐利不抢戏。
      drawFrame(grand, alpha * 0.8, 0, 0, pulse, pulse,
        isFire ? "#8f2b0a" : "#2f6fa8");
      drawFrame(grand, alpha, 0, 0, pulse, pulse, 0);
    } else if (fallback.length) {
      // 兜底三帧扇翅：中→上→中→下，相邻帧交叉淡变。
      const pos = (t * 1.2 % 1) * 4;
      const idx = Math.floor(pos) % 4;
      const mix = pos - Math.floor(pos);
      const seq = [0, 1, 0, 2];
      const frame = fallback[Math.min(seq[idx], fallback.length - 1)];
      const next = fallback[Math.min(seq[(idx + 1) % 4], fallback.length - 1)];
      drawFrame(frame, alpha * (1 - mix), 0, 0, 1, 1, isFire ? "#8f2b0a" : "#2f6fa8");
      drawFrame(next, alpha * mix, 0, 0, 1, 1, 0);
    }

    // 环绕粒子：冰屑雪花 / 火星余烬，固定相位缓慢漂移，强化「幻影」质感。
    ctx.fillStyle = isFire ? "#ffd08a" : "#e8faff";
    for (let i = 0; i < 26; i += 1) {
      const seed = i * 2.399963;
      const drift = (t * (isFire ? 0.3 : 0.22) + i / 26) % 1;
      const px = cx + Math.cos(seed) * h * 0.34 + Math.sin(t * 1.3 + i) * 7;
      const py = cy + Math.sin(seed) * h * 0.3 + (isFire ? -1 : 1) * drift * h * 0.22;
      ctx.globalAlpha = alpha * (1 - drift) * 0.6;
      ctx.beginPath();
      ctx.arc(px, py, 0.9 + (i % 4) * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 独立的 10 连虚影生命周期：每满 10 连触发一次，0.85 秒后自动消失。
  // 不读写判定数值，只消费 settleCargo() 写入的纯视觉状态。
  drawComboPhantomSweep(ctx) {
    const fx = this.chainEcho;
    // 冰/火凤凰的幻影改由背景层绘制，不再画塔顶附近那只小凤凰，避免同屏两只。
    if (!fx || fx.background) return;
    const progress = (fx.total - fx.life) / fx.total;
    const theme = COMBO_THEME[fx.id] || { main: "#8fd8f5", hot: "#eafaff", motif: "ice" };
    // 虚影以当前塔顶箱子为落点：从画面下方升起 → 箱边短暂停留 → 继续上升淡出。
    this.drawComboPhantom(ctx, fx.id, theme, progress, 1, this.towerTopX(), this.towerTopScreenY());
  }

  // 10 连虚影：凤凰从画面下方扇翅升起 → 在塔顶箱子旁短暂停留 → 继续上升淡出。
  // 冰川用三帧冰凤凰做真正的扇翅循环（中→上→中→下）＋交叉淡变，火凤复用用户参考素材；
  // 尾随残影和冰屑让出现/消散都丝滑，停留只占生命的一小段，绝不长期挡画面。
  // 其他塔吊用主题符号组成轻量虚影，不硬搬冰鸟。纯渲染，不读写任何游戏判定状态。
  drawComboPhantom(ctx, id, theme, progress, fade, baseX = W / 2, baseY = H * 0.72) {
    // 凤凰按用户要求不飞天：它的连击质变换成原地浴火，不进入任何掠过/飞行虚影。
    if (id === "phoenix") return;
    const q = Math.max(0, Math.min(1, progress));
    if (q >= 1) return;
    const smooth = (v) => {
      const c = Math.max(0, Math.min(1, v));
      return c * c * (3 - 2 * c);
    };
    const flap = q * 2.6; // 0.85 秒内约 2.6 次振翅，能看清翅膀起落
    const vertical = id === "glacier";
    let x;
    let y;
    let tilt;
    let scale;
    let alpha;
    if (vertical) {
      // 三段轨迹：下方升起(0~0.40) → 箱边悬停(0.40~0.62) → 向上飞离(0.62~1)。
      const riseEnd = 0.4;
      const hoverEnd = 0.62;
      if (q < riseEnd) {
        const u = q / riseEnd;
        const e = smooth(u);
        x = baseX - 30 * (1 - e) + Math.sin(u * Math.PI) * 8;
        y = baseY + 140 + (baseY - 108 - (baseY + 140)) * e;
      } else if (q < hoverEnd) {
        const u = (q - riseEnd) / (hoverEnd - riseEnd);
        x = baseX + Math.sin(u * Math.PI * 2) * 6;
        y = baseY - 108 + Math.sin(u * Math.PI * 2) * 4;
      } else {
        const u = (q - hoverEnd) / (1 - hoverEnd);
        const e = smooth(u);
        x = baseX + e * 30;
        y = baseY - 108 - e * 280;
      }
      alpha = fade * smooth(q / 0.12) * smooth((1 - q) / 0.38) * 0.95;
      tilt = -0.12 + Math.sin(flap * Math.PI * 2) * 0.02;
      scale = 0.9 + smooth(q) * 0.1 - smooth(Math.max(0, (q - 0.78) / 0.22)) * 0.06;
    } else {
      x = baseX - W * 0.88 + q * W * 1.76;
      y = baseY - 96 - Math.sin(q * Math.PI) * 28 + Math.sin(flap * Math.PI * 2) * 4;
      // 缓入缓出的单峰包络：进场 0.14、退场 0.24，末尾自然化霜而不是硬切。
      alpha = fade * smooth(q / 0.14) * smooth((1 - q) / 0.24) * 0.95;
      tilt = -0.05 + Math.sin(q * Math.PI * 2) * 0.045;
      scale = 0.94 + Math.sin(q * Math.PI) * 0.06;
    }
    if (alpha <= 0.002) return;

    ctx.save();
    ctx.globalCompositeOperation = "source-over";

    if (id === "glacier") {
      const mid = this.assets?.icePhoenixSprite;
      const up = this.assets?.icePhoenixUp || mid;
      const down = this.assets?.icePhoenixDown || mid;
      if (mid?.width) {
        const frames = [mid, up, down];
        const seq = [0, 1, 0, 2];
        const pos = (flap % 1) * 4;
        const idx = Math.floor(pos) % 4;
        const mix = pos - Math.floor(pos);
        const drawFrame = (frame, a, dx, dy, s) => {
          const w = 208 * (frame.width / frame.height);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.translate(x + dx, y + dy);
          ctx.rotate(tilt);
          ctx.scale(scale * s, scale * s);
          ctx.drawImage(frame, -w / 2, -104, w, 208);
          ctx.restore();
        };
        // 残影：向上飞时残影留在下方，跟着当前姿态拖出两层极淡的冰影。
        drawFrame(frames[seq[idx]], alpha * 0.1, -10, vertical ? 14 : 5, 0.97);
        drawFrame(frames[seq[idx]], alpha * 0.05, -20, vertical ? 26 : 9, 0.94);
        // 相邻帧交叉淡变：翅膀是连续扇动，不是几张硬切的静态图。
        drawFrame(frames[seq[idx]], alpha * (1 - mix), 0, 0, 1);
        drawFrame(frames[seq[(idx + 1) % 4]], alpha * mix, 0, 0, 1);
        // 尾迹冰屑：淡出时仍有细碎闪光，消散显得柔和美丽。
        ctx.fillStyle = "#eaf9ff";
        for (let i = 0; i < 14; i += 1) {
          const t = i / 14;
          ctx.globalAlpha = alpha * (1 - t) * 0.55;
          ctx.beginPath();
          ctx.arc(
            vertical ? x - 8 - t * 20 : x - 24 - t * 120,
            vertical ? y + 30 + t * 76 + Math.sin(i * 2.3 + q * 8) * 6
              : y + 12 + Math.sin(i * 2.3 + q * 8) * 10 + t * 16,
            1.1 + (i % 3) * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // 素材未加载时的兜底冰鸟，保证预览与弱网环境也能看到轮廓。
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = "#79cdf0";
        ctx.fillStyle = "rgba(150,220,250,0.72)";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(x - 42, y + 10);
        ctx.quadraticCurveTo(x - 22, y - 22, x, y - 2);
        ctx.quadraticCurveTo(x + 22, y - 22, x + 42, y + 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(x, y + 2, 6, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // 其余塔吊不硬搬冰鸟：让各自的主题符号组成一道掠过的能量影。
      ctx.fillStyle = theme.main;
      ctx.strokeStyle = theme.hot;
      for (let i = 0; i < 7; i += 1) {
        const px = x - 28 + i * 9;
        const py = y + Math.sin(q * Math.PI + i * 0.7) * 8;
        ctx.globalAlpha = alpha * (0.5 + 0.5 * Math.sin((i / 7) * Math.PI));
        if (id === "blacksteel") {
          ctx.fillStyle = theme.hot;
          ctx.beginPath();
          ctx.ellipse(px, py, 1.4 + (i % 3) * 0.4, 3.2 + (i % 2) * 1.2, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = theme.main;
        } else {
          this.drawComboMotif(ctx, theme.motif, px, py, 2.2 + (i % 3) * 0.8);
        }
      }
    }
    ctx.restore();
  }

  drawSignatureFx(ctx, id, accent, progress, life) {
    const cfg = CRANE_FX[id];
    if (!cfg) return;
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.fillStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    const glow = cfg.glow;
    const fade = Math.max(0, Math.min(1, life)) * 0.8;
    const impact = cfg.impact;

    if (impact === "iceBurst") {
      // 极地冰川：霜雾炸开 → 六根冰棱从箱面炸起 → 六角冰晶护盾定格 → 冰屑飞散。
      const radius = 22 + progress * 46;
      const bloom = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
      bloom.addColorStop(0, "rgba(240,253,255,0.95)");
      bloom.addColorStop(0.45, "rgba(150,220,255,0.55)");
      bloom.addColorStop(1, "rgba(90,170,235,0)");
      ctx.fillStyle = bloom;
      ctx.globalAlpha = fade * 0.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // 六根冰棱：带高光棱面的实心三角冰刺，比原来的一圈细线更有力量。
      ctx.lineJoin = "round";
      for (let i = 0; i < 6; i += 1) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * i) / 6 + progress * 0.16);
        const len = 18 + progress * 30;
        const width = 5 + (i % 2) * 2;
        const shard = ctx.createLinearGradient(0, 0, len, 0);
        shard.addColorStop(0, "rgba(104,195,240,0.35)");
        shard.addColorStop(0.62, "rgba(210,244,255,0.9)");
        shard.addColorStop(1, "#ffffff");
        ctx.fillStyle = shard;
        ctx.strokeStyle = "#dff6ff";
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = fade * (0.85 - progress * 0.2);
        ctx.beginPath();
        ctx.moveTo(3, -width);
        ctx.lineTo(len, 0);
        ctx.lineTo(3, width);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(93,172,220,0.7)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(4, 0); ctx.lineTo(len - 2, 0);
        ctx.stroke();
        ctx.restore();
      }

      // 六角冰晶护盾：双层棱面 + 六条雪花分叉，命中后短暂定格。
      ctx.globalAlpha = fade * (0.85 - progress * 0.25);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 2;
      for (let layer = 0; layer < 2; layer += 1) {
        const r = radius * (layer === 0 ? 0.78 : 0.52);
        ctx.beginPath();
        for (let i = 0; i <= 6; i += 1) {
          const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r * 0.82;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = fade * 0.9;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6;
        const c = Math.cos(a);
        const s = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(c * 7, s * 7 * 0.82);
        ctx.lineTo(c * (radius * 0.7), s * (radius * 0.7) * 0.82);
        ctx.stroke();
        const bx = c * radius * 0.46;
        const by = s * radius * 0.46 * 0.82;
        ctx.beginPath();
        ctx.moveTo(bx - s * 5, by + c * 4);
        ctx.lineTo(bx + s * 5, by - c * 4);
        ctx.moveTo(bx - c * 5, by - s * 4);
        ctx.lineTo(bx + c * 5, by + s * 4);
        ctx.stroke();
      }

      // 飞散冰屑：尖三角碎片沿六角方向抛出。
      ctx.fillStyle = "#f4fdff";
      for (let i = 0; i < 10; i += 1) {
        const a = (Math.PI * 2 * i) / 10 + 0.18;
        const d = radius + 5 + (i % 3) * 6;
        const px = Math.cos(a) * d;
        const py = Math.sin(a) * d * 0.7;
        ctx.globalAlpha = fade * (1 - progress * 0.55);
        ctx.beginPath();
        ctx.moveTo(px, py - 2.4);
        ctx.lineTo(px + 1.7, py + 1.8);
        ctx.lineTo(px - 1.7, py + 1.8);
        ctx.closePath(); ctx.fill();
      }
    } else if (impact === "voltBurst") {
      // 雷霆：蓝白落点冲击波，三层同心环 + 电火花 + 十字爆芒。
      const radius = 18 + progress * 52;
      ctx.globalAlpha = fade * 0.55;
      ctx.strokeStyle = "#2f6dff";
      ctx.lineWidth = 8 * (1 - progress * 0.55);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = "#63b9ff";
      ctx.lineWidth = 3.6 * (1 - progress * 0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.86, radius * 0.39, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.62, radius * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#eaf8ff";
      for (let i = 0; i < 12; i += 1) {
        const a = (Math.PI * 2 * i) / 12 + progress;
        const d = radius * (0.72 + (i % 3) * 0.14);
        ctx.globalAlpha = fade * (1 - progress * 0.65);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.46, 1.4 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = fade * (1 - progress * 0.4);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = (Math.PI * 2 * i) / 4;
        ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
        ctx.lineTo(Math.cos(a) * (20 + progress * 14), Math.sin(a) * (12 + progress * 8));
      }
      ctx.stroke();
    } else if (impact === "petalBurst") {
      // 樱花命中：落点先绽开一朵五瓣樱花，再飘散一圈旋转花瓣。
      this.drawSakuraBloom(ctx, progress, fade, glow);
      const spin = progress * 0.9;
      for (let i = 0; i < 6; i += 1) {
        ctx.save();
        ctx.rotate(spin + (Math.PI * 2 * i) / 6);
        ctx.translate(0, -(20 + progress * 34));
        ctx.fillStyle = i % 2 ? glow : "#ffc9da";
        ctx.globalAlpha = fade * (1 - progress * 0.4) * 0.8;
        ctx.beginPath();
        ctx.moveTo(0, 7);
        ctx.quadraticCurveTo(-9, 2, 0, -9);
        ctx.quadraticCurveTo(9, 2, 0, 7);
        ctx.fill();
        ctx.restore();
      }
    } else if (impact === "sonarBurst") {
      // 深海命中：声呐同心波 + 一串上浮的气泡 + 一条小青鱼从波心一掠而过。
      const radius = 22 + progress * 46;
      ctx.strokeStyle = glow;
      ctx.globalAlpha = fade * 0.9;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = fade * 0.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.6, radius * 0.27, 0, 0, Math.PI * 2);
      ctx.stroke();
      // 上浮气泡。
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 7; i += 1) {
        const bx = Math.sin(i * 2.1) * 26;
        const p = (progress * 1.3 + i * 0.14) % 1;
        ctx.globalAlpha = fade * (1 - p) * 0.7;
        ctx.beginPath();
        ctx.arc(bx, 8 - p * 40, 1.6 + (i % 3) * 0.8, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 小青鱼剪影：随进度横掠波心，尾巴摆动。
      if (progress < 0.7) {
        const fx = -40 + progress * 100;
        ctx.fillStyle = glow;
        ctx.globalAlpha = fade * 0.85;
        ctx.save();
        ctx.translate(fx, -6 + Math.sin(progress * 9) * 4);
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(-14, -4 + Math.sin(progress * 16) * 2);
        ctx.lineTo(-14, 4 + Math.sin(progress * 16) * 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (impact === "leafBurst") {
      // 翡翠命中：温润玉璧涟漪（双同心环）+ 向外舒卷的竹叶，落稳瞬间绽放。
      // 主色用深翠绿，浅玉色只作内环高光，保证浅色天空下清晰可见。
      const ink = "#2f8f66";
      const radius = 18 + progress * 30;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = fade * 0.95;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = glow;
      ctx.globalAlpha = fade * 0.7;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.62, radius * 0.43, 0, 0, Math.PI * 2);
      ctx.stroke();
      // 竹叶舒卷：叶片沿环向外展开并轻微旋转，带一条叶脉。
      ctx.strokeStyle = ink;
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6 + 0.15 + progress * 0.25;
        const d = radius * 0.8 + 4;
        ctx.save();
        ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.7);
        ctx.rotate(a + Math.PI / 2);
        ctx.globalAlpha = fade * (1 - progress * 0.3);
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.quadraticCurveTo(4.2, 0, 0, 7);
        ctx.quadraticCurveTo(-4.2, 0, 0, -7);
        ctx.stroke();
        ctx.restore();
      }
      // 一条小玉龙从涟漪里腾起、盘旋一闪而过（呼应「玉龙青玉」主题）。
      this.drawJadeDragon(ctx, progress, fade, ink, glow);
    } else if (impact === "starBurst") {
      // 星云爆发：先铺一圈柔和的星云光晕，再叠四角星光，最后点缀星屑。
      const haloR = 20 + progress * 30;
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, haloR);
      halo.addColorStop(0, glow);
      halo.addColorStop(0.5, "rgba(126, 224, 255, 0.28)");
      halo.addColorStop(1, "rgba(126, 224, 255, 0)");
      ctx.globalAlpha = fade * 0.55;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = glow;
      const reach = 16 + progress * 34;
      const thin = 2.6 * (1 - progress * 0.5);
      for (let i = 0; i < 4; i += 1) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * i) / 4 + progress * 0.4);
        ctx.beginPath();
        ctx.moveTo(0, -reach);
        ctx.lineTo(thin, 0);
        ctx.lineTo(0, reach);
        ctx.lineTo(-thin, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = fade * 0.8;
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, reach * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = glow;
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6 + progress;
        const sr = reach * (0.5 + (i % 2) * 0.28);
        ctx.globalAlpha = fade * (0.5 + 0.3 * Math.sin(progress * 8 + i));
        ctx.beginPath();
        ctx.arc(Math.cos(a) * sr, Math.sin(a) * sr, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (impact === "airImpact") {
      // 蒸汽铁师常规命中：箱口一小团压缩空气炸开＋单层气环；大炮留给独立事件。
      const ring = 14 + progress * 26;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4 * (1 - progress * 0.6);
      ctx.globalAlpha = fade * 0.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring, ring * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = glow;
      ctx.globalAlpha = fade * 0.3;
      ctx.beginPath();
      ctx.arc(0, 0, 12 + progress * 20, 0, Math.PI * 2);
      ctx.fill();
    } else if (impact === "steamBurst") {
      // 蒸汽铁师命中：黄铜压力表亮起 + 落点喷出一圈蒸汽环 + 弹出的小齿轮碎屑。
      const ring = 16 + progress * 32;
      ctx.strokeStyle = "#e9d9ae";
      ctx.lineWidth = 7 * (1 - progress * 0.6);
      ctx.globalAlpha = fade * 0.55;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring, ring * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = glow;
      ctx.lineWidth = 2;
      ctx.globalAlpha = fade * 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring * 0.72, ring * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
      // 齿轮碎屑：小圆齿轮向外弹出并旋转。
      ctx.strokeStyle = "#d8a24a";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6 + 0.2;
        const d = 14 + progress * 30;
        ctx.save();
        ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.7);
        ctx.rotate(a + progress * 3);
        ctx.globalAlpha = fade * (1 - progress * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 6; k += 1) {
          const ka = (Math.PI * 2 * k) / 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ka) * 4, Math.sin(ka) * 4);
          ctx.lineTo(Math.cos(ka) * 6, Math.sin(ka) * 6);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (impact === "phoenixBurst") {
      // 烈焰凤凰命中：凤凰从箱面升起，连续完美时浑身浴火（羽毛本身即火焰）。
      // 不再画落点橙色火环——用户指出那是"一圈三角形火圈"，不是身上冒火。
      this.drawPhoenixSilhouette(ctx, progress, fade);
      // 升腾的余烬。
      ctx.fillStyle = glow;
      for (let i = 0; i < 6; i += 1) {
        const px = (i - 2.5) * 8;
        const rise = 10 + progress * (30 + (i % 2) * 12);
        ctx.globalAlpha = fade * (1 - progress * 0.55);
        ctx.beginPath();
        ctx.arc(px + Math.sin(progress * 6 + i) * 3, -rise, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (impact === "holoBurst") {
      // 纳米隐者：纳米蜂群先收束成核心，再展开三层旋转六边力场与扫描面；
      // PERFECT 只是命中事件上的固定装饰字，不读判定/分数。
      const hex = 22 + progress * 34;
      ctx.lineJoin = "round";
      // 外部柔光核心。
      const core = ctx.createRadialGradient(0, 0, 2, 0, 0, hex);
      core.addColorStop(0, "rgba(214,255,248,0.9)");
      core.addColorStop(0.4, "rgba(57,230,207,0.35)");
      core.addColorStop(1, "rgba(57,230,207,0)");
      ctx.fillStyle = core;
      ctx.globalAlpha = fade * 0.75;
      ctx.beginPath(); ctx.arc(0, 0, hex, 0, Math.PI * 2); ctx.fill();

      // 三层六边环：错速反向旋转，中心留空。
      for (let layer = 0; layer < 3; layer += 1) {
        const r = hex * (1 - layer * 0.22);
        const spin = progress * (layer % 2 ? -4.2 : 3.4);
        ctx.strokeStyle = layer === 0 ? glow : layer === 1 ? "#8ffff0" : "#d8fff8";
        ctx.lineWidth = layer === 0 ? 2.6 : 1.3;
        ctx.globalAlpha = fade * (0.9 - layer * 0.22);
        ctx.beginPath();
        for (let i = 0; i <= 6; i += 1) {
          const a = (Math.PI * 2 * i) / 6 - Math.PI / 2 + spin;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r * 0.72;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // 纳米蜂群：18 颗粒子从外圈向中心收束，命中后沿环散开。
      ctx.fillStyle = "#d8fff8";
      for (let i = 0; i < 18; i += 1) {
        const a = (Math.PI * 2 * i) / 18 + progress * 0.9;
        const gather = Math.min(1, progress * 1.6);
        const d = hex * (1.28 - gather * 0.92) * (0.86 + (i % 3) * 0.1);
        ctx.globalAlpha = fade * (0.5 + 0.4 * Math.sin(progress * 8 + i));
        ctx.fillRect(Math.cos(a) * d - 1.2, Math.sin(a) * d * 0.72 - 1.2, 2.4, 2.4);
      }

      // 扫描面：横扫力场，带一条高亮扫描线与两侧数据柱。
      const scanY = -hex * 0.7 + progress * hex * 1.4;
      ctx.strokeStyle = "#d8fff8";
      ctx.globalAlpha = fade * 0.75;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-hex * 0.96, scanY); ctx.lineTo(hex * 0.96, scanY);
      ctx.stroke();
      ctx.globalAlpha = fade * 0.4;
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i += 1) {
        const bx = -hex * 0.8 + i * hex * 0.53;
        ctx.beginPath();
        ctx.moveTo(bx, -hex * 0.72);
        ctx.lineTo(bx, hex * 0.72);
        ctx.stroke();
      }

      // 中心数据核心：菱形 + 小十字，强调“精准锁定”而不是一团光。
      ctx.fillStyle = "#eafffb";
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.moveTo(0, -7); ctx.lineTo(7, 0); ctx.lineTo(0, 7); ctx.lineTo(-7, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = glow;
      ctx.globalAlpha = fade * 0.9;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-13, 0); ctx.lineTo(-9, 0);
      ctx.moveTo(9, 0); ctx.lineTo(13, 0);
      ctx.moveTo(0, -13); ctx.lineTo(0, -9);
      ctx.moveTo(0, 9); ctx.lineTo(0, 13);
      ctx.stroke();

      ctx.globalAlpha = fade * 0.95;
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#d8fff8";
      ctx.fillText("PERFECT", 0, -hex * 0.72 - 8);
    } else if (impact === "forgeHammer") {
      // 黑钢熔炉：一个打铁匠站在箱子左侧，侧脸朝箱，抡大锤砸在箱面上沿。
      // 撞击火花与锤头落点重合（不是凭空一条弧线），随后淬火冒汽收锤。
      const strikeX = -BOX * 0.16;
      const strikeY = -BOX * 0.5;   // 箱子上表面
      const heat = 1 - Math.min(1, Math.max(0, (progress - 0.3) / 0.5));
      // 加强 = 每 5 次锤击砸出一圈强气浪向四周扩散，不再靠连击档位把火花放大。
      // height 只作为"锤击计数"触发节奏，不参与落点、稳定性、分数等任何判定。
      const everyFifth = this.height > 0 && this.height % 5 === 0;
      // ③ 淬火蒸汽：锤落之后(0.34+)从撞击点翻卷上升。
      if (progress > 0.34) {
        const q = (progress - 0.34) / 0.66;
        this.drawForgeQuench(ctx, strikeX, strikeY - 4, 20 + q * 16, fade * 0.85, q);
      }
      // ① 撞击火花：锤头接触箱面瞬间(0.3)最亮，之后冷却熄灭。
      if (progress > 0.26) {
        const spark = 22 + Math.min(1, (progress - 0.26) / 0.08) * 18;
        this.drawForgeWeldMark(ctx, strikeX, strikeY, spark, fade * 0.98, 1, heat);
      }
      // 每 5 次这一锤格外重：接触瞬间炸开一圈强气浪向四周扩散。
      if (everyFifth && progress > 0.3) {
        const wp = (progress - 0.3) / 0.7;
        this.drawForgePulse(ctx, strikeX, strikeY, wp, Math.min(1, fade * 1.5));
      }
      // 打铁匠：0~0.14 举锤蓄力，0.14~0.34 抡下砸中箱面，0.34~0.95 收势退场。
      if (progress < 0.95) {
        const swing = Math.min(1, Math.max(0, (progress - 0.14) / 0.2));
        const smithAlpha = fade * Math.min(1, (progress + 0.04) / 0.1) * Math.min(1, (0.95 - progress) / 0.22);
        this.drawForgeSmith(ctx, -BOX * 0.78, -BOX * 0.3, 92, smithAlpha, swing);
      }
    } else if (impact === "sanctumBurst") {
      // 鎏金圣殿：箱面绽开金色日冕光环 + 小冠尖上升，与鎏金圣殿箱联动。
      const reach = 24 + progress * 40;
      const bloom = ctx.createRadialGradient(0, 0, 2, 0, 0, reach);
      bloom.addColorStop(0, "rgba(255,252,228,0.95)");
      bloom.addColorStop(0.5, "rgba(255,215,122,0.4)");
      bloom.addColorStop(1, "rgba(170,120,40,0)");
      ctx.fillStyle = bloom;
      ctx.globalAlpha = fade * 0.7;
      ctx.beginPath(); ctx.ellipse(0, 0, reach, reach * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = glow;
      for (let i = 0; i < 3; i += 1) {
        const r = reach * (0.48 + i * 0.28);
        ctx.lineWidth = i === 0 ? 2.2 : 1;
        ctx.globalAlpha = fade * (0.7 - i * 0.18);
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = "#fff8dc";
      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI * 2 * i) / 8 + progress * 0.3;
        const d = reach * (0.42 + (i % 2) * 0.24);
        ctx.globalAlpha = fade * 0.8;
        this.drawComboMotif(ctx, "crown", Math.cos(a) * d, Math.sin(a) * d * 0.5 - progress * 12, 1.6);
      }
    }
    ctx.restore();
  }

  // —— 命中特效的辅助剪影：只接收绘制上下文与 progress/life 进度，绝不读游戏状态。——

  // 红金火凤：按用户参考图重画——头朝左、长颈S形、右翼向上炸开、
  // 尾羽卷成下半圆火环；改用大片实心火羽剪影，去掉细碎线条带来的蝴蝶感。
  drawPhoenixSilhouette(ctx, progress, fade) {
    const rise = progress * 18;
    const scale = 1.28 + progress * 0.18;
    const flap = Math.sin(progress * Math.PI);
    // 有参考图素材时直接用用户提供的红金火凤：保留原画的头冠、双翼与尾环层次，
    // 程序绘制版本只作为素材未加载时的兜底。
    // 连续完美（stage≥1）直接用浑身火焰的浴火素材：火在羽毛上，不是绕一圈。
    const stage = chainTier(this.perfectChain);
    const sprite = stage >= 1
      ? (this.assets?.phoenixBlazeSprite || this.assets?.phoenixSprite)
      : this.assets?.phoenixSprite;
    if (sprite?.width && sprite?.height) {
      ctx.save();
      ctx.translate(0, -rise);
      ctx.scale(scale, scale);
      ctx.globalAlpha = fade;
      ctx.shadowColor = stage >= 1 ? "#ffbe4a" : "#ff6a1f";
      ctx.shadowBlur = stage >= 1 ? 18 : 10;
      ctx.drawImage(sprite, -40, -58, 80, 104);
      if (stage >= 1) {
        // 浅色天空下白热火焰容易糊成一片：补一层极淡暗红描边保住羽翼轮廓。
        ctx.globalAlpha = fade * 0.3;
        ctx.shadowColor = "rgba(120,28,10,0.55)";
        ctx.shadowBlur = 3;
        ctx.drawImage(sprite, -40, -58, 80, 104);
      }
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(0, -rise);
    ctx.scale(scale, scale);
    ctx.globalAlpha = fade;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 燃烧光晕。
    const aura = ctx.createRadialGradient(0, -6, 3, 0, -6, 54);
    aura.addColorStop(0, "rgba(255,158,52,0.36)");
    aura.addColorStop(0.52, "rgba(226,54,18,0.15)");
    aura.addColorStop(1, "rgba(180,30,10,0)");
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.ellipse(0, -6, 46, 50, 0, 0, Math.PI * 2); ctx.fill();

    // 实心火羽：宽大的叶片状剪影，末端收成火焰尖，金红渐变。
    const feather = (bx, by, tipX, tipY, w, cx, cy, colorA, colorB, inner) => {
      const grad = ctx.createLinearGradient(bx, by, tipX, tipY);
      grad.addColorStop(0, colorA);
      grad.addColorStop(1, colorB);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - w * 0.42, by);
      ctx.bezierCurveTo(bx - w * 1.05 + cx * 0.3, by - cy * 0.45,
        tipX - w * 0.62 + cx, tipY + cy * 0.22, tipX, tipY);
      ctx.bezierCurveTo(tipX + w * 0.62 + cx, tipY + cy * 0.22,
        bx + w * 1.05 + cx * 0.3, by - cy * 0.45, bx + w * 0.42, by);
      ctx.closePath(); ctx.fill();
      if (inner) {
        ctx.strokeStyle = "rgba(255,238,160,0.7)";
        ctx.lineWidth = Math.max(0.9, w * 0.13);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo((bx + tipX) / 2 + cx * 0.55, (by + tipY) / 2 + cy * 0.18, tipX, tipY);
        ctx.stroke();
      }
    };

    // 尾羽火环：改成有厚度的实心月牙，而非三根细线。
    const ring = ctx.createLinearGradient(-48, 26, 30, -22);
    ring.addColorStop(0, "#ffd45f");
    ring.addColorStop(0.45, "#ff6a1f");
    ring.addColorStop(1, "#a81e0b");
    ctx.fillStyle = ring;
    ctx.globalAlpha = fade * 0.96;
    ctx.beginPath();
    ctx.moveTo(6, 15);
    ctx.bezierCurveTo(-26, 36, -54, 19, -52, -7);
    ctx.bezierCurveTo(-50, -30, -30, -40, -13, -29);
    ctx.bezierCurveTo(-30, -27, -39, -16, -36, -3);
    ctx.bezierCurveTo(-32, 12, -12, 19, 3, 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#ffe08a";
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = fade * 0.6;
    ctx.beginPath();
    ctx.moveTo(-4, 14);
    ctx.bezierCurveTo(-26, 25, -43, 14, -43, -5);
    ctx.bezierCurveTo(-42, -20, -29, -29, -16, -24);
    ctx.stroke();
    ctx.globalAlpha = fade;

    // 火环上的五片尾羽：宽大、末端尖细。
    const tails = [
      [-36, 24, -44, 10], [-46, 9, -40, -7], [-37, -11, -22, -20],
      [-16, -23, 4, -24], [8, -18, 26, -10],
    ];
    tails.forEach(([tx, ty, cx, cy], i) => {
      feather(3, 11, tx, ty, 6.8 - i * 0.35, cx, cy,
        "#ff8a1f", i % 2 ? "#ffd45f" : "#c62c12", false);
    });

    // 远侧左翼：三片暗红火羽，压在身体后面。
    ctx.globalAlpha = fade * 0.82;
    for (let k = 0; k < 3; k += 1) {
      const tx = -14 - k * 11;
      const ty = -30 - k * 8 - flap * 5;
      feather(-5, -10, tx, ty, 9 - k * 1.2,
        -12 - k * 5, -13 - k * 4, "#a81e0b", "#ff7a1f", false);
    }
    ctx.globalAlpha = fade;

    // 主翼：五片向右上炸开的金红大羽，是参考图最有力的剪影。
    for (let k = 0; k < 5; k += 1) {
      const tx = 10 + k * 11 + flap * 4;
      const ty = -28 - k * 8 - flap * 7 + (k === 4 ? 7 : 0);
      feather(2, -10, tx, ty, 11.5 - k * 1.2,
        11 + k * 4, -15 - k * 4,
        k < 2 ? "#ffd45f" : "#ff8a1f", k < 2 ? "#ff9a2b" : "#b62c12", true);
    }

    // 身体：厚实的S形红金躯干。
    ctx.strokeStyle = "#7f1608";
    ctx.lineWidth = 2;
    const body = ctx.createLinearGradient(0, 16, -6, -24);
    body.addColorStop(0, "#c62c12");
    body.addColorStop(0.5, "#ff7a1f");
    body.addColorStop(1, "#ffe08a");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(4, 17);
    ctx.bezierCurveTo(13, 8, 10, -8, -2, -23);
    ctx.bezierCurveTo(-11, -14, -8, 5, 4, 17);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // 长颈：S形弯向左侧，外深红内亮金。
    ctx.strokeStyle = "#a81e0b";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-3, -20);
    ctx.bezierCurveTo(9, -31, -4, -42, -20, -44);
    ctx.stroke();
    ctx.strokeStyle = "#ffd45f";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 头：朝左，尖喙、三束凤冠、锐利眼睛。
    ctx.fillStyle = "#ff9a2b";
    ctx.beginPath(); ctx.ellipse(-21, -44, 6, 4.8, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe6a0";
    ctx.beginPath();
    ctx.moveTo(-26, -45); ctx.lineTo(-37, -43); ctx.lineTo(-26, -40);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i += 1) {
      feather(-18, -47, -12 + i * 5, -60 - i * 4 - flap * 2, 3,
        -9 + i * 3, -9, "#ffe6a0", "#e33a18", false);
    }
    ctx.fillStyle = "#fff6d4";
    ctx.beginPath(); ctx.arc(-22, -45, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7a1206";
    ctx.beginPath(); ctx.arc(-23, -45, 1.2, 0, Math.PI * 2); ctx.fill();

    // 上飘火星。
    ctx.fillStyle = "#ffcf5a";
    for (let i = 0; i < 6; i += 1) {
      const px = -36 + i * 13 + Math.sin(progress * 6 + i) * 3;
      const py = 20 - (progress * 38 + i * 7) % 52;
      ctx.globalAlpha = fade * 0.5 * (1 - progress * 0.3);
      ctx.beginPath(); ctx.arc(px, py, 1.2 + (i % 2) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 玉龙剪影：一条盘旋腾起的小青龙，随进度上升、由透明到清晰再淡出。
  drawJadeDragon(ctx, progress, fade, ink, glow) {
    if (progress < 0.12 || progress > 0.85) return;
    const p = (progress - 0.12) / 0.73;
    ctx.save();
    ctx.translate(0, -p * 26 + 6);
    ctx.globalAlpha = fade * Math.sin(p * Math.PI) * 0.9;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // 蜿蜒龙身：正弦波。
    ctx.beginPath();
    for (let i = 0; i <= 20; i += 1) {
      const dx = -30 + i * 3;
      const dy = Math.sin(i * 0.55 + p * 5) * (8 - Math.abs(i - 10) * 0.25);
      if (i === 0) ctx.moveTo(dx, dy); else ctx.lineTo(dx, dy);
    }
    ctx.stroke();
    // 龙首（右端）：小三角 + 触角 + 点睛。
    const hx = 30;
    const hy = Math.sin(20 * 0.55 + p * 5) * (8 - Math.abs(20 - 10) * 0.25);
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx + 3, hy - 3); ctx.lineTo(hx + 9, hy - 7);
    ctx.moveTo(hx + 2, hy - 4); ctx.lineTo(hx + 5, hy - 10);
    ctx.stroke();
    ctx.fillStyle = "#ffd977";
    ctx.beginPath();
    ctx.arc(hx + 2, hy - 1, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 樱花绽放：五片带缺口的粉瓣从中心张开，中心一点花蕊。
  drawSakuraBloom(ctx, progress, fade, glow) {
    const open = Math.min(1, progress * 2.6);
    const radius = 6 + open * 13;
    ctx.save();
    ctx.globalAlpha = fade * (1 - progress * 0.3);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 8;
    for (let i = 0; i < 5; i += 1) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 5);
      ctx.fillStyle = i % 2 ? "#ffd9e6" : glow;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-7, -radius * 0.5, -6, -radius, 0, -radius);
      ctx.bezierCurveTo(6, -radius, 7, -radius * 0.5, 0, 0);
      ctx.fill();
      // 花瓣尖端的小缺口。
      ctx.fillStyle = "#fff3f7";
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.lineTo(-2, -radius + 4);
      ctx.lineTo(2, -radius + 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCraneFlair(ctx) {
    const id = this.craneStyle.id;
    const theme = COMBO_THEME[id];
    if (!theme) return;
    const tier = visualTier(chainTier(this.perfectChain));
    const t = this.worldTime || 0;
    const hook = this.hookPosition();
    const boomY = BOOM_Y + this.chromeShift();
    const x0 = MAST_LEFT + 34;
    const x1 = JIB_RIGHT - 26;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = theme.main;
    ctx.strokeStyle = theme.hot;

    // 沿吊臂流动的主题符号：让塔吊本身"活着"，而不是只在落箱瞬间冒特效。
    // 黑钢熔炉例外：已有下方专属暗红熔渣，再叠公共四芒火星会和箱顶锻缝重复。
    if (id !== "blacksteel") {
      const count = tier === 2 ? 11 : tier === 1 ? 8 : 5;
      for (let i = 0; i < count; i += 1) {
        const q = (t * 0.12 + i / count) % 1;
        const x = x0 + (x1 - x0) * q;
        const y = boomY - 5 + Math.sin(t * 2 + i * 1.7) * 5;
        ctx.globalAlpha = (0.24 + tier * 0.12) * (1 - Math.abs(q - 0.5) * 0.55);
        this.drawComboMotif(ctx, theme.motif, x, y, 2.4 + tier * 0.7);
      }
    }

    // 吊钩处不再画公共光环/环绕符号：外层的圈子会干扰落点判断，
    // 只保留沿吊臂流动的专属主题元素与命中时的落点特效。

    if (id === "phoenix") {
      // 塔臂不点火：只在吊钩留一枚极淡的火种，浴火表现全部留给落箱与连击。
      ctx.globalAlpha = 0.28 + tier * 0.08;
      ctx.fillStyle = "#ffb347";
      ctx.beginPath();
      ctx.arc(hook.x, hook.hookY, 2.4 + tier * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "nebula") {
      // 星云：吊臂上的星轨与吊钩的微型黑洞光环。
      const stars = tier === 2 ? 12 : 8;
      for (let i = 0; i < stars; i += 1) {
        const q = (t * 0.08 + i / stars) % 1;
        const x = x0 + (x1 - x0) * q;
        const y = boomY - 8 + Math.sin(t * 1.6 + i * 2.3) * 7;
        ctx.globalAlpha = 0.3 + 0.35 * Math.abs(Math.sin(t * 3 + i));
        ctx.fillStyle = i % 3 === 0 ? "#ffffff" : theme.main;
        ctx.beginPath();
        ctx.arc(x, y, 0.9 + (i % 3) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "volt") {
      // 雷霆：吊臂上流动的细电弧，吊钩电火花。
      ctx.strokeStyle = "#a9d8ff";
      ctx.lineWidth = 1;
      for (let i = 0; i < (tier === 2 ? 6 : 3); i += 1) {
        const x = x0 + ((t * 0.18 + i / 6) % 1) * (x1 - x0);
        ctx.globalAlpha = 0.3 + 0.35 * Math.abs(Math.sin(t * 7 + i));
        ctx.beginPath();
        ctx.moveTo(x - 5, boomY - 3);
        ctx.lineTo(x, boomY - 9);
        ctx.lineTo(x + 4, boomY - 2);
        ctx.lineTo(x + 9, boomY - 8);
        ctx.stroke();
      }
    } else if (id === "blacksteel") {
      // 黑钢熔炉：吊臂上滚过几粒暗红熔渣，吊钩一点橙热。
      ctx.fillStyle = "#ff5a2e";
      for (let i = 0; i < (tier === 2 ? 5 : 3); i += 1) {
        const x = x0 + ((t * 0.11 + i / 5) % 1) * (x1 - x0);
        const y = boomY - 7 + Math.sin(t * 1.2 + i) * 2;
        ctx.globalAlpha = 0.3 + 0.24 * Math.abs(Math.sin(t + i));
        ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 2) * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.24;
      ctx.beginPath(); ctx.arc(hook.x, hook.hookY, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (id === "aureate") {
      // 鎏金圣殿：吊臂上滑过几枚金色小冠尖，吊钩留一点金辉。
      ctx.fillStyle = "#ffe9a8";
      for (let i = 0; i < (tier === 2 ? 5 : 3); i += 1) {
        const x = x0 + ((t * 0.08 + i / 5) % 1) * (x1 - x0);
        const y = boomY - 8 + Math.sin(t * 1.1 + i) * 3;
        ctx.globalAlpha = 0.3 + 0.22 * Math.sin(t + i);
        this.drawComboMotif(ctx, "crown", x, y, 2.4);
      }
      ctx.globalAlpha = 0.24;
      ctx.beginPath(); ctx.arc(hook.x, hook.hookY, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawCrane(ctx) {
    const hook = this.hookPosition();
    const artwork = this.assets[`crane${this.craneStyle.spriteIndex}`];
    const layout = artwork?.width ? this.craneArtworkLayout(artwork) : null;
    if (layout) {
      this.drawCraneArtwork(ctx, artwork, layout);
      this.drawSafetyOfficer(ctx, layout.driverX, layout.driverY, officerTheme(this.craneStyle));
    } else this.drawProceduralCrane(ctx);
    this.drawTrolley(ctx, layout);

    const space = this.height >= ALTITUDE.orbit;
    const sheave = this.sheavePoint(layout);
    const rope = this.ropeColors();
    ctx.save();
    const highContrastBackground = ["night", "aurora", "cyber"].includes(this.backgroundStyle.id);
    ctx.strokeStyle = space || highContrastBackground ? "#c5d0d8" : rope.line;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sheave.x, sheave.y);
    ctx.lineTo(hook.x, hook.hookY);
    ctx.stroke();
    ctx.strokeStyle = rope.stripe;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sheave.x + 0.6, sheave.y);
    ctx.lineTo(hook.x + 0.6, hook.hookY);
    ctx.stroke();
    if (CRANE_SIGNATURE_FX.has(this.craneStyle.id)) {
      this.drawSignatureRope(ctx, sheave, hook);
    }
    this.drawCraneIdle(ctx, sheave, hook);
    ctx.translate(hook.x, hook.hookY);
    this.drawCraneHook(ctx);
    ctx.restore();

    if (this.state === "swing") {
      this.drawBox(ctx, hook.x, hook.boxY, getZone(this.height).material);
    }
  }

  drawProceduralCrane(ctx) {
    const craneColor = this.craneStyle.fill;
    const dark = this.craneStyle.edge;
    const mastX = MAST_LEFT + 13;
    const boomY = BOOM_Y + this.chromeShift();
    ctx.save();
    ctx.globalAlpha = this.height >= 47 ? 0.9 : 1;
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.strokeStyle = dark;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(mastX, boomY - 16);
    ctx.lineTo(mastX, H + 24);
    ctx.moveTo(MAST_LEFT, boomY);
    ctx.lineTo(JIB_RIGHT, boomY);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = craneColor;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = this.craneStyle.accent;
    for (let y = boomY - 8; y < H + 24; y += 34) {
      ctx.strokeRect(mastX - 13, y, 26, 34);
      ctx.beginPath();
      ctx.moveTo(mastX - 13, y);
      ctx.lineTo(mastX + 13, y + 34);
      ctx.moveTo(mastX + 13, y);
      ctx.lineTo(mastX - 13, y + 34);
      ctx.stroke();
    }
    ctx.strokeRect(MAST_LEFT, boomY - 12, JIB_RIGHT - MAST_LEFT, 24);
    for (let x = MAST_LEFT + 4; x < JIB_RIGHT - 34; x += 38) {
      ctx.beginPath();
      ctx.moveTo(x, boomY - 12);
      ctx.lineTo(x + 38, boomY + 12);
      ctx.moveTo(x + 38, boomY - 12);
      ctx.lineTo(x, boomY + 12);
      ctx.stroke();
    }
    ctx.fillStyle = this.craneStyle.accent;
    ctx.globalAlpha = 0.85;
    for (let x = MAST_LEFT + 58; x < JIB_RIGHT - 16; x += 76) {
      ctx.beginPath();
      ctx.arc(x, boomY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = dark;
    ctx.fillRect(ROPE_ANCHOR_X - 15, boomY - 9, 30, 18);
    ctx.fillStyle = this.craneStyle.accent;
    ctx.fillRect(ROPE_ANCHOR_X - 7, boomY - 5, 14, 10);
    this.drawMascot(ctx, dark, boomY);
    ctx.restore();
  }

  drawMascot(ctx, dark, boomY) {
    ctx.save();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = dark;
    this.roundRect(ctx, MAST_LEFT + 16, boomY + 12, 36, 28, 5);
    ctx.fill();
    ctx.fillStyle = "#9dd9e5";
    this.roundRect(ctx, MAST_LEFT + 20, boomY + 16, 27, 16, 3);
    ctx.fill();
    ctx.fillStyle = "#efc49a";
    ctx.beginPath();
    ctx.arc(MAST_LEFT + 33, boomY + 24, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffc857";
    ctx.beginPath();
    ctx.arc(MAST_LEFT + 33, boomY + 21, 7, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#26343a";
    ctx.fillRect(MAST_LEFT + 29, boomY + 24, 2, 2);
    ctx.fillRect(MAST_LEFT + 35, boomY + 24, 2, 2);

    ctx.restore();
  }

  drawImperialCraneDetails(ctx, boomY) {
    ctx.save();
    ctx.shadowColor = "#d3a342";
    ctx.shadowBlur = 6;
    ctx.strokeStyle = "#d3a342";
    ctx.lineWidth = 2;
    for (let x = 102; x < 330; x += 58) {
      ctx.beginPath();
      ctx.arc(x, boomY, 10, 0, Math.PI);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#171512";
    ctx.beginPath();
    ctx.moveTo(40, boomY + 14);
    ctx.lineTo(91, boomY + 14);
    ctx.lineTo(82, boomY + 7);
    ctx.lineTo(50, boomY + 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#d3a342";
    ctx.stroke();

    for (const x of [112, 340]) {
      ctx.strokeStyle = "#8b6a31";
      ctx.beginPath();
      ctx.moveTo(x, boomY + 15);
      ctx.lineTo(x, boomY + 34);
      ctx.stroke();
      ctx.fillStyle = "#b92d25";
      this.roundRect(ctx, x - 5, boomY + 31, 10, 15, 4);
      ctx.fill();
      ctx.fillStyle = "#ffb25a";
      ctx.fillRect(x - 1, boomY + 34, 2, 8);
    }

    ctx.translate(350, boomY);
    ctx.fillStyle = "#171512";
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(4, -12);
    ctx.lineTo(14, -4);
    ctx.lineTo(7, 7);
    ctx.lineTo(-9, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#d3a342";
    ctx.stroke();
    ctx.fillStyle = "#ff664f";
    ctx.beginPath();
    ctx.arc(5, -4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawTower(ctx) {
    const presentLift = this.state === "idle" ? IDLE_STACK_LIFT : 0;
    const groundY = GROUND + this.camera - presentLift;
    ctx.save();
    ctx.translate(W / 2 - this.cameraX, groundY);
    ctx.rotate(this.angle);
    for (let i = 0; i < this.blocks.length; i += 1) {
      const block = this.blocks[i];
      this.drawBox(ctx, block.x, -(i + 0.5) * BOX_H, block.material);
    }
    ctx.restore();

    // 首页 idle 不再在画布里画深色地面块：那会和 HTML/微信的底部面板叠成
    // 上下两块（画布块从 GROUND-IDLE_STACK_LIFT≈534 起，面板从 81%≈561 起），
    // 中间露出一条天空缝。底部面板由 UI 层统一绘制，画布只负责箱子与其落点。
    if (this.state !== "idle") {
      const ground = ctx.createLinearGradient(0, groundY, 0, H);
      ground.addColorStop(0, "#6f5944");
      ground.addColorStop(1, "#382f29");
      ctx.fillStyle = ground;
      ctx.fillRect(56, groundY, W - 56, H - groundY);
      ctx.fillStyle = "rgba(255,255,255,.08)";
      ctx.fillRect(56, groundY, W - 56, 3);
    }
  }

  drawFrostShield(ctx) {
    if (this.skin.id !== "frost" || !(this.frostShield > 0)) return;
    const life = this.frostShield;
    const progress = Math.min(1, Math.max(0, 1 - life));
    const x = this.towerTopX();
    const y = this.towerTopScreenY() + BOX_H / 2;
    ctx.save();
    ctx.shadowBlur = 0;
    const ring = Math.min(1, progress / 0.34);
    const radius = 30 + ring * 40;
    // 冰晶箱皮的护盾只做轻描边，不能盖住塔吊皮肤的主题特效。
    ctx.globalAlpha = (1 - ring) * 0.48;
    ctx.strokeStyle = "rgba(186,236,248,.9)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * (radius - 3), y + Math.sin(angle) * (radius - 3));
      ctx.lineTo(x + Math.cos(angle) * (radius + 4), y + Math.sin(angle) * (radius + 4));
      ctx.stroke();
    }
    if (life > 0.22) {
      const shield = Math.min(1, (life - 0.22) / 0.1);
      ctx.fillStyle = "#e7f8ff";
      ctx.strokeStyle = "rgba(126,206,228,.98)";
      ctx.lineWidth = 1.4;
      const half = BOX / 2;
      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * Math.PI * 2 + Math.PI / 12;
        const edge = half / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
        const px = Math.cos(angle);
        const py = Math.sin(angle);
        const tx = -py;
        const ty = px;
        ctx.globalAlpha = 0.16 * shield;
        ctx.beginPath();
        ctx.moveTo(x + px * (edge + 12), y + py * (edge + 12));
        ctx.lineTo(x + px * (edge + 2) + tx * 4.5, y + py * (edge + 2) + ty * 4.5);
        ctx.lineTo(x + px * (edge + 2) - tx * 4.5, y + py * (edge + 2) - ty * 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawLandingWord(ctx) {
    if (!this.landingText || !(this.landingTextTime > 0)) return;
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = Math.min(1, this.landingTextTime / 0.18);
    ctx.fillStyle = this.craneStyle.accent;
    ctx.font = "700 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(this.landingText, this.towerTopX(), this.towerTopScreenY() - 16);
    ctx.restore();
  }

  drawLandingFeedback(ctx) {
    if (!this.feedback || this.zoneBanner) return;
    const fade = clamp(this.feedback.time / 0.3, 0, 1);
    const subtitle = this.perfectChain >= 2 && this.feedback.key !== "risky"
      ? `精准连击 × ${this.perfectChain}`
      : (this.mascotText || this.feedback.subtitle);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(W / 2, BOOM_Y + this.chromeShift() + 42);
    ctx.fillStyle = "rgba(8,23,30,.9)";
    ctx.strokeStyle = this.feedback.color;
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, -96, -16, 192, 32, 12);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = this.feedback.color;
    ctx.font = "800 13px sans-serif";
    ctx.fillText(this.feedback.title, 0, -1);
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.font = "600 10px sans-serif";
    ctx.fillText(subtitle, 0, 12);
    ctx.restore();
  }

  drawBox(ctx, x, y, material) {
    const baseColors = BOX_COLORS[material] || BOX_COLORS.WOOD;
    const colors = this.skin.id === "wood"
      ? baseColors
      : [this.skin.fill, this.skin.edge];
    ctx.save();
    ctx.translate(x, y);
    const charged = this.perfectChain >= 3;
    ctx.shadowColor = charged ? this.skin.accent : "rgba(21,38,45,.18)";
    ctx.shadowBlur = charged ? 10 + Math.sin(this.swingTime * 4) * 4 : 8;
    ctx.shadowOffsetY = 5;
    const cargoArtwork = this.assets[`cargo${this.skin.spriteIndex}`];
    if (Number.isInteger(this.skin.spriteIndex) && cargoArtwork) {
      // 所有独立素材都是正面实心矩形：去掉投影，避免叠箱时下缘出现假缝隙
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.drawImage(cargoArtwork, -BOX / 2, -BOX_H / 2, BOX, BOX_H);
      this.drawSkinEffect(ctx, charged, BOX, BOX_H);
      ctx.restore();
      return;
    }
    ctx.fillStyle = colors[0];
    ctx.strokeStyle = colors[1];
    ctx.lineWidth = 3;
    this.traceBoxShape(ctx, this.skin.shape || "crate");
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = "transparent";
    ctx.lineWidth = 2;
    ctx.strokeStyle = this.skin.id === "wood" ? colors[1] : this.skin.accent;
    if (this.skin.shape === "crate" || this.skin.shape === "reinforced") {
      ctx.beginPath();
      ctx.moveTo(-BOX / 2 + 5, -BOX_H / 2 + 5);
      ctx.lineTo(BOX / 2 - 5, BOX_H / 2 - 5);
      ctx.moveTo(BOX / 2 - 5, -BOX_H / 2 + 5);
      ctx.lineTo(-BOX / 2 + 5, BOX_H / 2 - 5);
      ctx.stroke();
    }
    if (material === "SPACE" || material === "CRYSTAL") {
      ctx.fillStyle = "rgba(255,255,255,.65)";
      ctx.fillRect(-21, -15, 18, 6);
    }
    if (this.skin.id === "midnight") {
      ctx.shadowColor = this.skin.accent;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = this.skin.accent;
      ctx.strokeRect(-BOX / 2 + 7, -BOX_H / 2 + 7, BOX - 14, BOX_H - 14);
    } else if (this.skin.id === "festival") {
      ctx.fillStyle = this.skin.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.skin.edge;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("福", 0, 4);
    } else if (this.skin.id === "gold") {
      ctx.fillStyle = this.skin.accent;
      for (const px of [-24, 24]) for (const py of [-16, 16]) {
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.skin.id === "glass") {
      ctx.fillStyle = "rgba(255,255,255,.38)";
      ctx.beginPath();
      ctx.moveTo(-24, -17);
      ctx.lineTo(4, -17);
      ctx.lineTo(-16, 17);
      ctx.lineTo(-27, 17);
      ctx.closePath();
      ctx.fill();
    } else if (this.skin.id === "cosmos") {
      ctx.fillStyle = "#243b54";
      ctx.fillRect(-13, -9, 26, 18);
      ctx.fillStyle = this.skin.accent;
      ctx.fillRect(-8, -4, 16, 3);
    } else if (this.skin.id === "mech") {
      ctx.fillStyle = this.skin.edge;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.skin.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 5 + Math.sin(this.swingTime * 3) * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-27, -4, 9, 8);
      ctx.fillRect(18, -4, 9, 8);
    } else if (this.skin.id === "dragon") {
      ctx.shadowColor = this.skin.accent;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = this.skin.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0.2, Math.PI * 1.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, -7);
      ctx.lineTo(7, 0);
      ctx.lineTo(-4, 7);
      ctx.stroke();
    }
    this.drawSkinEffect(ctx, charged, BOX, BOX_H);
    ctx.restore();
  }

  drawSkinEffect(ctx, charged, width, height) {
    const id = this.skin.id;
    const t = this.worldTime;
    const pulse = 0.45 + Math.abs(Math.sin(t * 1.6)) * 0.55;
    const glow = charged ? 1 : 0.72;
    ctx.save();
    ctx.shadowBlur = 0;
    if (id !== "wood") {
      ctx.beginPath();
      ctx.rect(-width / 2 + 10, -height / 2 + 10, width - 20, height - 16);
      ctx.clip();
    }
    ctx.globalCompositeOperation = id === "wood" ? "source-over" : "lighter";
    if (id === "wood") {
      const insetX = width * 0.1;
      const insetY = height * 0.14;
      const corners = [
        [-width / 2 + insetX, -height / 2 + insetY],
        [width / 2 - insetX, -height / 2 + insetY],
        [-width / 2 + insetX, height / 2 - insetY],
        [width / 2 - insetX, height / 2 - insetY],
      ];
      const active = Math.floor(t * 0.6) % corners.length;
      corners.forEach(([x, y], index) => {
        ctx.globalAlpha = index === active ? 0.85 : 0.2;
        ctx.fillStyle = "#f4f1ea";
        ctx.beginPath();
        ctx.arc(x, y, index === active ? 1.5 : 0.9, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (id === "festival") {
      const lamp = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
      lamp.addColorStop(0, `rgba(255,244,210,${0.9 * glow})`);
      lamp.addColorStop(0.35, `rgba(255,70,48,${0.55 * pulse})`);
      lamp.addColorStop(1, "rgba(255,40,20,0)");
      ctx.fillStyle = lamp;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "midnight") {
      const lights = [[-12, -6], [0, -6], [12, -6], [-12, 6], [0, 6], [12, 6]];
      lights.forEach(([x, y], index) => {
        const on = 0.25 + Math.abs(Math.sin(t * 2.2 + index * 0.9)) * 0.75;
        ctx.fillStyle = `rgba(120,255,236,${on * glow})`;
        ctx.shadowColor = "#62e5dc";
        ctx.shadowBlur = 8;
        ctx.fillRect(x - 2, y - 2, 4, 4);
      });
    } else if (id === "gold") {
      const scan = Math.sin(t * 1.1) * 10;
      const gleam = ctx.createLinearGradient(-16, 0, 16, 0);
      gleam.addColorStop(0, "rgba(255,220,120,0)");
      gleam.addColorStop(0.5, `rgba(255,248,210,${0.85 * glow})`);
      gleam.addColorStop(1, "rgba(255,220,120,0)");
      ctx.fillStyle = gleam;
      ctx.fillRect(-16, scan - 3, 32, 6);
    } else if (id === "glass") {
      const sheen = Math.sin(t * 0.9) * 10;
      ctx.fillStyle = `rgba(255,255,255,${0.28 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.moveTo(-6 + sheen, -12);
      ctx.lineTo(2 + sheen, -12);
      ctx.lineTo(-4 + sheen, 12);
      ctx.lineTo(-12 + sheen, 12);
      ctx.closePath();
      ctx.fill();
    } else if (id === "reactor") {
      [-9, 9].forEach((x, index) => {
        const on = 0.35 + Math.abs(Math.sin(t * 3 + index * Math.PI)) * 0.65;
        const lamp = ctx.createRadialGradient(x, 0, 1, x, 0, 10);
        lamp.addColorStop(0, `rgba(255,244,170,${on})`);
        lamp.addColorStop(1, "rgba(255,180,40,0)");
        ctx.fillStyle = lamp;
        ctx.beginPath();
        ctx.arc(x, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (id === "cosmos") {
      for (let i = 0; i < 6; i += 1) {
        const phase = t * 0.9 + (i / 6) * Math.PI * 2;
        ctx.fillStyle = i % 2 ? "#d8fbff" : "#ffe7a2";
        ctx.globalAlpha = 0.55 + pulse * 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(phase) * 12, Math.sin(phase) * 7, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "dragonRelic") {
      ctx.fillStyle = `rgba(210,246,255,${0.35 + pulse * 0.4})`;
      ctx.fillRect(-12, -1, 24, 3);
      for (let i = 0; i < 5; i += 1) {
        const rise = ((t * 10 + i * 6) % 22) - 11;
        ctx.globalAlpha = 0.35 + (1 - Math.abs(rise) / 11) * 0.45;
        ctx.beginPath();
        ctx.arc(-10 + i * 5, rise, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "mech") {
      const ring = (t * 0.5) % 1;
      ctx.strokeStyle = `rgba(255,170,120,${0.7 * (1 - ring) * glow})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 4 + ring * 10, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === "dragon") {
      ctx.strokeStyle = `rgba(206,150,255,${0.4 + pulse * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, t * 0.8, t * 0.8 + Math.PI * 0.9);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,236,180,${0.7 * glow})`;
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "jadePalace") {
      const scan = Math.sin(t * 1.1) * 8;
      const bar = ctx.createLinearGradient(-14, 0, 14, 0);
      bar.addColorStop(0, "rgba(160,230,255,0)");
      bar.addColorStop(0.5, `rgba(210,250,255,${0.8 * glow})`);
      bar.addColorStop(1, "rgba(160,230,255,0)");
      ctx.fillStyle = bar;
      ctx.fillRect(-14, scan - 2, 28, 4);
    } else if (id === "orbitalPod") {
      ctx.strokeStyle = `rgba(206,170,255,${0.45 + pulse * 0.4})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 7, t * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      const core = ctx.createRadialGradient(0, 0, 1, 0, 0, 8);
      core.addColorStop(0, `rgba(255,250,255,${charged ? 0.95 : 0.7})`);
      core.addColorStop(1, "rgba(190,140,255,0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "pharaoh") {
      // 法老箱：圣甲虫 emblem 处泛起青金呼吸光。
      const glowR = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
      glowR.addColorStop(0, `rgba(127,227,236,${0.5 * pulse})`);
      glowR.addColorStop(1, "rgba(60,160,200,0)");
      ctx.fillStyle = glowR;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(127,227,236,${0.4 * pulse})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 8, t * 0.3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === "rune") {
      // 符文箱：符文阵缓缓旋转，中心水晶脉冲。
      ctx.strokeStyle = `rgba(143,180,255,${0.45 + pulse * 0.4})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 11, t * 0.6, t * 0.6 + Math.PI * 1.4);
      ctx.stroke();
      ctx.strokeStyle = "rgba(180,150,255,0.5)";
      ctx.beginPath();
      ctx.arc(0, 0, 7, -t * 0.9, -t * 0.9 + Math.PI);
      ctx.stroke();
      const crystal = ctx.createRadialGradient(0, -10, 0, 0, -10, 7);
      crystal.addColorStop(0, `rgba(220,235,255,${0.7 + pulse * 0.3})`);
      crystal.addColorStop(1, "rgba(120,160,255,0)");
      ctx.fillStyle = crystal;
      ctx.beginPath();
      ctx.arc(0, -10, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  traceBoxShape(ctx, shape) {
    if (shape === "chest") {
      ctx.beginPath();
      ctx.moveTo(-30, 23);
      ctx.lineTo(-30, -10);
      ctx.quadraticCurveTo(-30, -23, -16, -23);
      ctx.lineTo(16, -23);
      ctx.quadraticCurveTo(30, -23, 30, -10);
      ctx.lineTo(30, 23);
      ctx.closePath();
    } else if (shape === "vault") {
      ctx.beginPath();
      ctx.moveTo(-23, -24);
      ctx.lineTo(23, -24);
      ctx.lineTo(32, -15);
      ctx.lineTo(32, 15);
      ctx.lineTo(23, 24);
      ctx.lineTo(-23, 24);
      ctx.lineTo(-32, 15);
      ctx.lineTo(-32, -15);
      ctx.closePath();
    } else if (shape === "prism") {
      ctx.beginPath();
      ctx.moveTo(-22, -24);
      ctx.lineTo(22, -24);
      ctx.lineTo(32, 0);
      ctx.lineTo(22, 24);
      ctx.lineTo(-22, 24);
      ctx.lineTo(-32, 0);
      ctx.closePath();
    } else if (shape === "pod") {
      this.roundRect(ctx, -32, -24, 64, 48, 18);
    } else if (shape === "capsule") {
      ctx.beginPath();
      ctx.moveTo(-25, -24);
      ctx.lineTo(25, -24);
      ctx.lineTo(32, -11);
      ctx.lineTo(27, 0);
      ctx.lineTo(32, 11);
      ctx.lineTo(25, 24);
      ctx.lineTo(-25, 24);
      ctx.lineTo(-32, 11);
      ctx.lineTo(-27, 0);
      ctx.lineTo(-32, -11);
      ctx.closePath();
    } else if (shape === "hex") {
      ctx.beginPath();
      ctx.moveTo(-20, -24);
      ctx.lineTo(20, -24);
      ctx.lineTo(32, 0);
      ctx.lineTo(20, 24);
      ctx.lineTo(-20, 24);
      ctx.lineTo(-32, 0);
      ctx.closePath();
    } else if (shape === "reinforced") {
      ctx.beginPath();
      ctx.moveTo(-27, -24);
      ctx.lineTo(27, -24);
      ctx.lineTo(32, -19);
      ctx.lineTo(32, 19);
      ctx.lineTo(27, 24);
      ctx.lineTo(-27, 24);
      ctx.lineTo(-32, 19);
      ctx.lineTo(-32, -19);
      ctx.closePath();
    } else {
      this.roundRect(ctx, -BOX / 2, -BOX_H / 2, BOX, BOX_H, 3);
    }
  }

  roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
  }

  drawHud(ctx) {
    if (this.state === "idle") return;
    // HUD 固定在屏幕坐标：先复位到视图基准变换，避免前面任一特效残留的 translate
    // 把层数/目标框推到画面下方（用户反馈「上面的层数跑到下面」）。
    ctx.save();
    const hudScale = this.pixelRatio * this.viewScale;
    ctx.setTransform(hudScale, 0, 0, hudScale, this.viewOffsetX * this.pixelRatio, this.viewOffsetY * this.pixelRatio);
    const top = this.chromeShift();
    // 右侧竖排仪表：层数与区域从顶部挪到画面右侧，避免压住塔臂/天空。
    // 一层半透明胶囊卡只保留大号层数 + 区域，中心始终留空给箱子。
    const cardW = 58;
    const cardH = 84;
    const cardX = W - cardW - 12;
    const cardY = H * 0.24 + top;
    ctx.fillStyle = "rgba(8,24,33,.5)";
    this.roundRect(ctx, cardX, cardY, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.13)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px sans-serif";
    ctx.fillText(String(this.height).padStart(2, "0"), cardX + cardW / 2, cardY + 36);
    ctx.font = "700 9px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fillText("层", cardX + cardW / 2, cardY + 48);

    const zoneName = getZone(this.height).name;
    ctx.font = "700 9px sans-serif";
    const zoneW = Math.min(cardW - 12, ctx.measureText(zoneName).width + 12);
    ctx.fillStyle = "rgba(123,216,255,.16)";
    this.roundRect(ctx, cardX + (cardW - zoneW) / 2, cardY + 54, zoneW, 17, 8.5);
    ctx.fill();
    ctx.fillStyle = "#cceeff";
    ctx.fillText(zoneName, cardX + cardW / 2, cardY + 66);

    ctx.textAlign = "left";

    const nextZone = ZONES.find((zone) => zone.from > this.height);
    if (nextZone && !this.zoneBanner && !this.feedback) {
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      const hint = `再 ${nextZone.from - this.height} 层进入${nextZone.name}`;
      const hintWidth = ctx.measureText(hint).width + 18;
      ctx.fillStyle = "rgba(8,20,32,.72)";
      const hintY = BOOM_Y + this.chromeShift() + 22;
      this.roundRect(ctx, W / 2 - hintWidth / 2, hintY, hintWidth, 20, 10);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.92)";
      ctx.fillText(hint, W / 2, hintY + 14);
      ctx.textAlign = "left";
    }

    if (this.challenge && !this.challenge.complete && !this.zoneBanner) {
      // 目标只保留一行描边文字，不再压一块深色卡片在塔臂上。
      const label = `目标 · ${this.challenge.title}  ${this.challenge.progress}/${this.challenge.target}`;
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "left";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(8,20,32,.78)";
      ctx.strokeText(label, 14, top + HEADER_H + 13);
      ctx.fillStyle = "#ffd56a";
      ctx.fillText(label, 14, top + HEADER_H + 13);
    }

    if (this.messageTime > 0) {
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "rgba(20,42,52,.45)";
      ctx.lineWidth = 5;
      ctx.strokeText(this.message, W / 2, 205);
      ctx.fillText(this.message, W / 2, 205);
    }
    ctx.restore();
  }
}
