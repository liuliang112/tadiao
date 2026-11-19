import { BACKGROUNDS, backgroundById, craneById, skinById } from "./catalog.js";

const W = 390;
const H = 693;
const BOX = 64;
const BOX_H = BOX;
const GROUND = 590;
const IDLE_STACK_LIFT = 56;
const HEADER_H = 64;
const BOOM_Y = 108;
const ROPE_LENGTH = 168;
const MAX_SWING_ANGLE = 0.72;
const ROPE_ANCHOR_X = 196;
const ROPE_ANCHOR_Y = BOOM_Y + 8;
const MAST_LEFT = 6;
const JIB_RIGHT = Math.round(ROPE_ANCHOR_X + Math.sin(MAX_SWING_ANGLE) * ROPE_LENGTH + 46);
const CARGO_ART = [
  "wood", "neon", "rescue", "gold", "glass", "orbital",
  "mech", "quantum", "deepsea", "hazard", "lunar", "carbon", "frost",
];
const CRANE_ART = ["industrial", "blacksteel", "neon", "royal", "lunar", "skyhook", "solar", "orbital"];
const CRANE_FRAME = { mastX: 149, jibRight: 700, boomY: 186, boomDepth: 68, driver: [220, 285] };
const CRANE_LAYOUTS = Array.from({ length: 8 }, () => ({ ...CRANE_FRAME }));
CRANE_LAYOUTS[5].boomDepth = 88;
CRANE_LAYOUTS[7].boomDepth = 78;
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

export class StackGame {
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
    this.craneStyle = craneById("industrial");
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
      ...CARGO_ART.map((name, index) => [`cargo${index}`, `/art/cargo-${name}.png${name === "frost" ? "?v=ice4" : ""}`]),
      ...CRANE_ART.map((name, index) => [`crane${index}`, `/art/crane-${name}.png?v=tier5`]),
      ...BACKGROUND_ART.map((name, index) => [`background${index}`, `/art/background-${name}.jpg`]),
      ["trafficBird", "/art/traffic-bird.png?v=2"],
      ["trafficPlane", "/art/traffic-plane.png?v=2"],
      ["trafficUfo", "/art/traffic-ufo.png?v=2"],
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
    if (this.state === "swing") this.drop();
  }

  reset() {
    this.blocks = [{ x: 0, level: 0, material: "WOOD" }];
    this.height = 0;
    this.score = 0;
    this.combo = 0;
    this.cleanHeight = 0;
    this.assisted = false;
    this.usedContinue = false;
    this.stability = 70;
    this.angle = 0;
    this.angularVelocity = 0;
    this.targetAngle = 0;
    this.swingTime = -Math.PI / 2;
    this.worldTime = 0;
    this.dropBox = null;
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
    this.landingText = "";
    this.landingTextTime = 0;
    this.frostShield = 0;
    this.demoMode = false;
    this.demoTimer = 0.5;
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

  drop() {
    if (this.state !== "swing") return;
    const position = this.hookPosition();
    let velocityX = position.velocityX;
    if (this.demoMode) {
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
    return Math.sin(this.swingTime) * MAX_SWING_ANGLE;
  }

  hookX() {
    return this.hookPosition().x;
  }

  hookPosition() {
    const angle = this.swingAngle();
    const lift = this.chromeShift();
    const phaseVelocity = (Math.PI * 2) / this.period();
    const angularVelocity = Math.cos(this.swingTime) * MAX_SWING_ANGLE * phaseVelocity;
    return {
      x: ROPE_ANCHOR_X + Math.sin(angle) * ROPE_LENGTH,
      hookY: ROPE_ANCHOR_Y + lift + Math.cos(angle) * ROPE_LENGTH,
      boxY: ROPE_ANCHOR_Y + lift + Math.cos(angle) * ROPE_LENGTH + BOX_H / 2 + 7,
      velocityX: Math.cos(angle) * angularVelocity * ROPE_LENGTH * 0.82,
      velocityY: -Math.sin(angle) * angularVelocity * ROPE_LENGTH * 0.28,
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
    if (this.landingTextTime > 0) this.landingTextTime = Math.max(0, this.landingTextTime - dt);
    if (this.frostShield > 0) this.frostShield = Math.max(0, this.frostShield - dt);
    this.messageTime = Math.max(0, this.messageTime - dt);
    this.updateTower(dt);
    this.updateCamera(dt);
    this.updateCelebrations(dt);

    if (this.demoMode && this.state === "swing") {
      this.demoTimer -= dt;
      if (this.demoTimer <= 0) {
        this.drop();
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
      const landingY = this.towerTopScreenY();
      if (box.y + BOX_H / 2 >= landingY) this.land();
    }
  }

  updateTower(dt) {
    const firmness = this.stability / 100;
    const spring = lerp(3.4, 12, firmness);
    const damping = lerp(1.15, 4.6, firmness);
    const acceleration = (this.targetAngle - this.angle) * spring - this.angularVelocity * damping;
    this.angularVelocity += acceleration * dt;
    this.angle += this.angularVelocity * dt;

    if (this.state !== "idle" && Math.abs(this.angle) > 0.21) {
      this.gameOver("塔倒了");
    }
  }

  updateCamera(dt) {
    const desired = Math.max(0, this.blocks.length * BOX_H - 82);
    this.camera = lerp(this.camera, desired, clamp(dt * 5.5, 0, 1));
    const horizontalTarget = this.towerTopWorldX() - W / 2;
    const follow = lerp(1.8, 4.8, this.stability / 100);
    this.cameraX = lerp(this.cameraX, horizontalTarget, clamp(dt * follow, 0, 1));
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
    this.angularVelocity += direction * strength * (1.05 + heightFactor * 0.016) * softened;
  }

  land() {
    const box = this.dropBox;
    const topX = this.towerTopX();
    if (this.height === 1) box.x = lerp(box.x, topX, 0.38);
    const offset = box.x - topX;
    const ratio = Math.abs(offset) / BOX;

    if (ratio > (this.height > 0 && this.height < 3 ? 0.58 : 0.45)) {
      this.craneFx = { mode: "break", life: 0.42, x: box.x, y: box.y };
      this.dropBox = null;
      this.gameOver("没接住");
      return;
    }

    const softened = this.height < 3 ? 0.5 : 1;
    if (ratio <= 0.08) box.x = topX;
    const localX = box.x + this.cameraX - W / 2 - Math.sin(this.angle) * this.blocks.length * BOX_H;
    this.blocks.push({ x: localX, level: this.blocks.length, material: box.material });
    this.craneFx = {
      mode: "hit",
      life: 1,
      x: box.x,
      y: box.y,
    };
    if (this.skin.id === "frost") this.frostShield = 0.72;
    this.height += 1;
    if (!this.assisted) this.cleanHeight = this.height;
    this.dropBox = null;

    if (ratio <= 0.08) {
      this.combo += 1;
      this.stability = clamp(this.stability + (this.combo >= 4 ? 14 : 9), 0, 100);
      this.score += Math.round(150 * Math.min(1 + this.combo * 0.1, 3));
      const calm = this.combo >= 4 ? 0.42 : 0.7;
      this.targetAngle *= calm;
      this.angularVelocity *= this.combo >= 4 ? 0.35 : 0.62;
    } else if (ratio <= 0.2) {
      this.combo = 0;
      this.stability = clamp(this.stability - 6 * softened, 0, 100);
      this.score += 100;
      this.nudgeTower(Math.sign(offset) || 1, ratio * 0.55, softened);
    } else {
      this.combo = 0;
      this.stability = clamp(this.stability - 20 * softened, 0, 100);
      this.score += 100;
      this.nudgeTower(Math.sign(offset) || 1, ratio, softened);
    }
    if (this.challenge && !this.challenge.complete) {
      if (ratio <= 0.08) this.challenge.progress += 1;
      else if (ratio > 0.2) this.challenge.progress = 0;
      if (this.challenge.progress >= this.challenge.target) {
        this.challenge.complete = true;
        this.score += 220 + this.challenge.target * 80;
        this.message = "高度目标完成";
        this.emit("onChallenge", { ...this.challenge, score: this.score });
      }
    }
    this.showLandingFeedback(ratio);
    if (this.height === 1) this.message = "落得越准，塔身越稳";
    else if (ratio <= 0.08 && this.combo >= 3) this.message = this.combo >= 5 ? "塔身稳住了" : "正在稳住";
    else this.message = "";
    if (this.challenge?.complete) this.message = "高度目标完成";
    this.messageTime = this.message ? (this.height === 1 ? 2.2 : 1.2) : 0;
    this.checkZoneChange();
    this.state = "settle";
    setTimeout(() => {
      if (this.state === "settle") {
        this.swingTime = this.pendingSwingTime ?? -Math.PI / 2;
        this.state = "swing";
        this.demoTimer = this.demoMode ? 0.2 : 0.5;
      }
    }, this.demoMode ? 130 : 360);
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

    this.emit("onFeedback", { rating: rating.key, combo: this.combo, stability: this.stability });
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

  gameOver(reason) {
    if (this.state === "over" || this.state === "idle") return;
    this.state = "over";
    this.message = reason;
    this.messageTime = 4;
    this.emit("onGameOver", { ...this.snapshot(), reason, canContinue: !this.usedContinue });
  }

  continueGame() {
    if (this.state !== "over" || this.usedContinue) return;
    this.assisted = true;
    this.usedContinue = true;
    this.angle *= 0.35;
    this.targetAngle *= 0.25;
    this.angularVelocity = 0;
    this.stability = Math.max(this.stability, 55);
    this.dropBox = null;
    this.state = "swing";
    this.message = "继续爬，好友榜已定格";
    this.messageTime = 2.2;
    this.emit("onContinue", this.snapshot());
  }

  snapshot() {
    return {
      height: this.height,
      cleanHeight: this.cleanHeight,
      score: this.score,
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
      this.update(dt);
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
    this.paintScreenBackdrop(ctx);
    this.applyTransform();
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
    this.drawCrane(ctx);
    this.drawTower(ctx);
    this.drawCelebration(ctx);
    if (this.dropBox) this.drawBox(ctx, this.dropBox.x, this.dropBox.y, this.dropBox.material);
    this.drawCraneAim(ctx);
    this.drawFrostAim(ctx);
    this.drawCraneFx(ctx);
    this.drawFrostShield(ctx);
    this.drawLandingWord(ctx);
    this.drawHud(ctx);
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

  paintScreenBackdrop(ctx) {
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
    ctx.fillStyle = this.backgroundStyle?.top || "#8ec8ee";
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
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
    for (const drop of this.rainDrops) {
      const speed = speeds[drop.layer];
      const length = lengths[drop.layer];
      drop.y += speed * dt;
      drop.x -= speed * drop.drift * dt;
      if (drop.y > 700) {
        if (drop.layer === 2 && this.splashes.length < 18) {
          this.splashes.push({ x: drop.x, life: 0.22 });
        }
        drop.y = -length;
        drop.x = (drop.x + 137) % 410;
      }
      if (drop.x < -20) drop.x += 430;
      ctx.strokeStyle = `rgba(${color},${alphas[drop.layer]})`;
      ctx.lineWidth = drop.layer === 2 ? 1.45 : 1;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - length * drop.drift, drop.y + length);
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
    if (this.height >= ALTITUDE.deep && this.height < ALTITUDE.comet) this.drawUfo(ctx);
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

  drawUfoBeam(ctx, x, y, targetX, targetY) {
    const dx = targetX - x;
    const dy = Math.max(40, targetY - y);
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;
    const pulse = 0.72 + Math.sin(this.worldTime * 2.4) * 0.18;
    const originX = x + ux * 18;
    const originY = y + uy * 10;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.beginPath();
    ctx.moveTo(originX + px * 5, originY + py * 5);
    ctx.lineTo(originX - px * 5, originY - py * 5);
    ctx.lineTo(targetX - px * 11, targetY - py * 11);
    ctx.lineTo(targetX + px * 11, targetY + py * 11);
    ctx.closePath();
    const cone = ctx.createLinearGradient(originX, originY, targetX, targetY);
    cone.addColorStop(0, `rgba(226,250,255,${0.72 * pulse})`);
    cone.addColorStop(0.18, `rgba(120,214,255,${0.34 * pulse})`);
    cone.addColorStop(1, "rgba(120,214,255,0.04)");
    ctx.fillStyle = cone;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(originX + px * 1.4, originY + py * 1.4);
    ctx.lineTo(originX - px * 1.4, originY - py * 1.4);
    ctx.lineTo(targetX - px * 2.2, targetY - py * 2.2);
    ctx.lineTo(targetX + px * 2.2, targetY + py * 2.2);
    ctx.closePath();
    ctx.fillStyle = `rgba(255,255,255,${0.62 * pulse})`;
    ctx.fill();
    ctx.translate(targetX, targetY);
    ctx.scale(1, 0.38);
    ctx.fillStyle = `rgba(186,242,255,${0.42 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawUfo(ctx) {
    const flight = this.worldTime;
    const travel = (flight * 0.055) % 2;
    const path = travel <= 1 ? travel : 2 - travel;
    const x = 140 + path * 190 + Math.sin(flight * 1.7) * 8;
    const y = 158 + Math.sin(flight * 0.75) * 10;
    const tilt = Math.sin(flight * 0.75) * 0.08 + Math.cos(flight * 1.9) * 0.04;
    const targetX = this.towerTopX();
    const targetY = this.towerTopScreenY();
    const ufo = this.assets.trafficUfo;
    if (ufo) {
      this.drawUfoBeam(ctx, x, y, targetX, targetY);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      this.drawTrafficSprite(ctx, ufo, 0, 0, 132, false);
      const windowPulse = 0.65 + Math.sin(flight * 2.4) * 0.25;
      ctx.fillStyle = `rgba(38,20,69,${windowPulse})`;
      ctx.strokeStyle = `rgba(130,242,255,${windowPulse})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -5, 18, 6, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#bff7ff";
      ctx.beginPath();
      ctx.arc(0, -7, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1e4963";
      ctx.beginPath();
      ctx.ellipse(-1.7, -7.5, 1.2, 2.1, 0, 0, Math.PI * 2);
      ctx.ellipse(1.7, -7.5, 1.2, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    const beam = 0.12 + Math.max(0, Math.sin(flight * 3.8)) * 0.1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = `rgba(110,255,245,${beam})`;
    ctx.beginPath();
    ctx.moveTo(-26, 8);
    ctx.lineTo(28, 8);
    ctx.lineTo(78, 210);
    ctx.lineTo(-76, 210);
    ctx.fill();
    ctx.shadowColor = "#6ef7ff";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#d9fbff";
    ctx.beginPath();
    ctx.ellipse(0, 4, 46, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6d63ff";
    ctx.beginPath();
    ctx.arc(0, -2, 16, Math.PI, 0);
    ctx.fill();
    for (let i = 0; i < 6; i += 1) {
      const pulse = Math.sin(this.swingTime * 8 - i) > 0;
      ctx.fillStyle = pulse ? "#73fff2" : "#245d68";
      ctx.beginPath();
      ctx.arc(-30 + i * 12, 8, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawCelebration(ctx) {
    if (this.combo < 3 || this.state === "idle") return;
    const topX = this.towerTopX();
    const topY = this.towerTopScreenY();
    const strength = Math.min(1, (this.combo - 2) / 10);
    const ringCount = Math.min(3, Math.floor(this.combo / 5));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 2 + strength * 2;
    ctx.shadowColor = "#6cecff";
    ctx.shadowBlur = 14;
    const pulses = [];
    for (let ring = 0; ring < Math.max(ringCount, 1); ring += 1) {
      const pulse = ((this.worldTime * 0.55 + ring / 3) % 1 + 1) % 1;
      pulses.push(pulse);
      if (ring < ringCount) {
        ctx.strokeStyle = `rgba(105,237,255,${0.24 + strength * 0.38})`;
        ctx.globalAlpha = 1 - pulse;
        ctx.beginPath();
        ctx.ellipse(topX, topY + 24, 26 + pulse * 70, 9 + pulse * 22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    const count = 12;
    const spin = this.worldTime * 0.85;
    for (let i = 0; i < count; i += 1) {
      const pulse = pulses[i % pulses.length];
      const angle = spin + (i / count) * Math.PI * 2;
      const rx = 26 + pulse * 70;
      const ry = 9 + pulse * 22;
      const x = topX + Math.cos(angle) * rx;
      const y = topY + 24 + Math.sin(angle) * ry;
      ctx.fillStyle = i % 3 === 0 ? "#fff6c2" : i % 3 === 1 ? "#8af4ff" : "#c4b0ff";
      ctx.globalAlpha = 0.55 + strength * 0.35;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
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
    const scale = (JIB_RIGHT - MAST_LEFT) / Math.max(1, jibRight - mastX);
    const lift = this.chromeShift();
    const layout = {
      scale,
      destX: MAST_LEFT - mastX * scale,
      destY: BOOM_Y + lift - boomY * scale,
      width,
      height,
      jibScreenTop: BOOM_Y + lift - profile.boomDepth * sourceScale * scale * 0.5,
      jibScreenBottom: BOOM_Y + lift + profile.boomDepth * sourceScale * scale * 0.5,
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
    const isBright = id === "lunar" || id === "solar";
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
    if (id === "lunar") {
      pulley(14, 11, "#dce5e8", "#273640");
      ctx.fillStyle = "#273640";
      this.roundRect(ctx, -5, -2, 10, 8, 2);
      ctx.fill();
      ctx.strokeStyle = "#4fc7e8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, 3);
      ctx.lineTo(-2, 7);
      ctx.lineTo(0, 5);
      ctx.lineTo(2, 7);
      ctx.lineTo(4, 3);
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
    if (id === "lunar") return { line: "#3e4c58", stripe: "#d5e4ee" };
    if (id === "solar") return { line: "#5a4524", stripe: "#f0d48a" };
    if (id === "neon") return { line: "#243044", stripe: "#7ee7e2" };
    if (id === "skyhook") return { line: "#2c2644", stripe: "#c9a6e8" };
    if (id === "imperialDragon") return { line: "#3a3224", stripe: "#d3a342" };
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

  drawSafetyOfficer(ctx, x, y) {
    const pull = Math.sin((this.worldTime || 0) * 2.6);
    const lean = pull * 1.05;
    ctx.save();
    ctx.translate(x - 1, y + 2);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const skin = "#f3c3a2";
    const vest = "#f0b429";
    const ink = "#1c282e";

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
    ctx.fillStyle = "#fff4c8";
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
    ctx.fillStyle = "#d89a14";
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
    ctx.fillStyle = "#ff3b30";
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
    ctx.globalAlpha = breath;
    ctx.strokeStyle = "rgba(176,226,238,.95)";
    ctx.lineWidth = 1.15;
    ctx.strokeRect(-reach, -reach, reach * 2, reach * 2);
    ctx.globalAlpha = breath + 0.12;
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

  drawCraneAim(ctx) {
    const box = this.aimBox();
    if (!box || this.skin.id === "frost") return;
    const id = this.craneStyle.id;
    const accent = this.craneStyle.accent;
    const ring = id === "lunar";
    const cross = id === "industrial" || id === "solar";
    ctx.save();
    ctx.translate(box.x, box.y);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.3;
    if (ring) {
      ctx.beginPath();
      ctx.arc(0, 0, BOX / 2 + 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (cross) {
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-5, 0);
      ctx.moveTo(5, 0);
      ctx.lineTo(18, 0);
      ctx.moveTo(0, -18);
      ctx.lineTo(0, -5);
      ctx.moveTo(0, 5);
      ctx.lineTo(0, 18);
      ctx.stroke();
      ctx.globalAlpha = 0.45;
      ctx.strokeRect(-BOX / 2 - 6, -BOX / 2 - 6, BOX + 12, BOX + 12);
    } else {
      this.strokeAimCorners(ctx, BOX / 2 + 7, 11);
    }
    ctx.restore();
  }

  drawCraneFx(ctx) {
    const fx = this.craneFx;
    if (!fx || (this.skin.id === "frost" && fx.mode === "hit")) return;
    const id = this.craneStyle.id;
    const accent = this.craneStyle.accent;
    const progress = fx.mode === "hit" ? 1 - fx.life : 1 - fx.life / 0.42;
    ctx.save();
    ctx.translate(fx.x, fx.y);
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

  drawCrane(ctx) {
    const hook = this.hookPosition();
    const artwork = this.assets[`crane${this.craneStyle.spriteIndex}`];
    const layout = artwork?.width ? this.craneArtworkLayout(artwork) : null;
    if (layout) {
      this.drawCraneArtwork(ctx, artwork, layout);
      this.drawSafetyOfficer(ctx, layout.driverX, layout.driverY);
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

    const idleHome = this.state === "idle";
    const ground = ctx.createLinearGradient(0, groundY, 0, H);
    ground.addColorStop(0, idleHome ? "#14262f" : "#6f5944");
    ground.addColorStop(1, idleHome ? "#14262f" : "#382f29");
    ctx.fillStyle = ground;
    ctx.fillRect(56, groundY, W - 56, H - groundY);
    if (!idleHome) {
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
    const radius = 34 + ring * 52;
    ctx.globalAlpha = (1 - ring) * 0.88;
    ctx.strokeStyle = "rgba(186,236,248,.98)";
    ctx.lineWidth = 2.2;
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
        ctx.globalAlpha = 0.32 * shield;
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
    const subtitle = this.combo >= 2 && this.feedback.key !== "risky"
      ? `精准连击 × ${this.combo}`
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
    const charged = this.combo >= 3;
    ctx.shadowColor = charged ? this.skin.accent : "rgba(21,38,45,.18)";
    ctx.shadowBlur = charged ? 10 + Math.sin(this.swingTime * 4) * 4 : 8;
    ctx.shadowOffsetY = 5;
    const cargoArtwork = this.assets[`cargo${this.skin.spriteIndex}`];
    if (Number.isInteger(this.skin.spriteIndex) && cargoArtwork) {
      if (this.skin.id === "frost") {
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      } else {
        ctx.shadowColor = "rgba(0,0,0,.25)";
        ctx.shadowBlur = 4;
      }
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
    const top = this.chromeShift();
    ctx.fillStyle = "rgba(9,25,34,.78)";
    ctx.fillRect(0, top, W, HEADER_H);
    this.roundRect(ctx, 12, top + 10, 156, 44, 12);
    ctx.fillStyle = "rgba(255,255,255,.08)";
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.08)";
    this.roundRect(ctx, 176, top + 10, 156, 44, 12);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(String(this.height).padStart(2, "0"), 22, top + 38);
    ctx.font = "bold 11px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,.72)";
    ctx.fillText(getZone(this.height).name, 62, top + 37);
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
      ctx.fillStyle = "rgba(8,20,32,.78)";
      this.roundRect(ctx, 12, top + HEADER_H + 6, 156, 31, 10);
      ctx.fill();
      ctx.fillStyle = "#ffd56a";
      ctx.font = "bold 10px sans-serif";
      ctx.fillText(`目标 · ${this.challenge.title}`, 22, top + HEADER_H + 19);
      ctx.fillStyle = "rgba(255,255,255,.76)";
      ctx.font = "bold 9px sans-serif";
      ctx.fillText(`${this.challenge.subtitle}  ${this.challenge.progress}/${this.challenge.target}`, 22, top + HEADER_H + 30);
    }

    ctx.font = "bold 10px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,.78)";
    ctx.fillText("塔身平衡", 188, top + 28);
    ctx.fillStyle = "rgba(255,255,255,.16)";
    this.roundRect(ctx, 188, top + 36, 132, 8, 4);
    ctx.fill();
    ctx.fillStyle = this.stability > 45 ? "#51b57b" : "#ef713f";
    this.roundRect(ctx, 188, top + 36, 132 * (this.stability / 100), 8, 4);
    ctx.fill();

    if (this.messageTime > 0) {
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "rgba(20,42,52,.45)";
      ctx.lineWidth = 5;
      ctx.strokeText(this.message, W / 2, 205);
      ctx.fillText(this.message, W / 2, 205);
    }
  }
}
