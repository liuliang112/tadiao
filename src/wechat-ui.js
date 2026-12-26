import { setMusicEnabled, setSfxEnabled, startMusic } from "./audio.js";
import { prepareShareCard } from "./platform.js";
import { SCENES } from "./game.js";
import {
  BACKGROUNDS,
  COIN_PACKS,
  CRANE_CATALOG,
  CURRENCY_NAME,
  LEGACY_BACKDROP_KEY,
  SKINS,
  WELCOME_GIFT,
  sortByRank,
  backgroundById,
  craneById,
  skinById,
  formatBolts,
} from "./catalog.js";
import {
  milestoneLedger,
  redeemMilestoneReward,
  dailyShareTicket,
  redeemDailyShareTicket,
} from "./rewards.js";

const W = 390;
const H = 693;
// 自动演示 / 场景跳转是开发测试入口，手机试玩时默认屏蔽：不绘制按钮，也不响应触摸热区。
// 内部 API（toggleAuto / jumpToScene）仍保留，需要调试时把这里改为 true 即可。
const DEMO_TOOLS_ENABLED = false;
const TABS = [
  ["skins", "箱子"],
  ["cranes", "塔吊"],
  ["backgrounds", "背景"],
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// 成就描述最多两行：按字逐个测量宽度，超长时在末行补省略号，避免压到下方的奖励图。
function wrapCanvasText(ctx, text, maxWidth, maxLines = 2) {
  const chars = [...String(text || "")];
  const lines = [];
  let line = "";
  for (const char of chars) {
    const candidate = line + char;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = char;
      if (lines.length === maxLines) break;
    } else {
      line = candidate;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && lines.join("").length < chars.length) {
    let last = lines[maxLines - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

// 二级页统一深青，与网页端一致；只靠标题和强调色区分页面。
// 首页等非二级页返回 null，保留实时画布背景。
const SECONDARY_BG = "#10262f";
const SCREEN_THEME = {
  shop: SECONDARY_BG,
  achievements: SECONDARY_BG,
  rank: SECONDARY_BG,
  settings: SECONDARY_BG,
};
const screenBg = (screen) => SCREEN_THEME[screen] || null;

export class WechatUI {
  constructor(game, platform) {
    this.game = game;
    this.platform = platform;
    this.screen = "home";
    this.tab = "skins";
    this.page = 0;
    this.achievementPage = 0;
    this.loading = false;
    this.paymentEnabled = false;
    this.toast = "";
    this.toastUntil = 0;
    this.pendingExchange = null;
    this.adBusy = "";
    this.sharedCanvas = null;
    this.rankTimer = 0;
    this.result = null;
    this.sceneOpen = false;
    this.pauseOpen = false;
    this.welcomeOpen = !platform.load(WELCOME_GIFT.flag, false);
    this.bestClean = Number(platform.load("bestClean", 0));
    this.bestExplore = Number(platform.load("bestExplore", 0));
    this.bolts = Number(platform.load("bolts", 100));
    this.coins = Number(platform.load("coins", 0));
    this.equippedSkin = platform.load("equippedSkin", "wood");
    this.equippedCrane = platform.load("equippedCrane", "sakura");
    // 背景装扮只存在 backdropId；老存档读旧键，读到就沿用它并立刻写回新键，只迁移一次。
    const storedBackdrop = platform.load("backdropId", "");
    this.backdropId = storedBackdrop || platform.load(LEGACY_BACKDROP_KEY, "daybreak");
    if (!storedBackdrop) platform.save("backdropId", this.backdropId);
    this.ownedSkins = this.validOwned(platform.load("ownedSkins", ["wood"]), SKINS, "wood");
    this.ownedCranes = this.validOwned(platform.load("ownedCranes", ["sakura"]), CRANE_CATALOG, "sakura");
    this.ownedBackgrounds = this.validOwned(
      platform.load("ownedBackgrounds", ["daybreak"]),
      BACKGROUNDS,
      "daybreak",
    );
    if (platform.load("economy") !== "nuts-v2") {
      this.ownedSkins = ["wood"];
      this.ownedCranes = ["sakura"];
      this.ownedBackgrounds = ["daybreak"];
      this.equippedSkin = "wood";
      this.equippedCrane = "sakura";
      this.backdropId = "daybreak";
      if (this.bolts >= 9999) this.bolts = 240;
      platform.save("economy", "nuts-v2");
      this.save();
    }
    if (this.bolts <= 0 && this.bestClean <= 0 && this.bestExplore <= 0) {
      this.bolts = 100;
      this.save();
    }
    if (platform.isDeveloperPreview()) {
      this.bestClean = Math.max(this.bestClean, 999);
      this.bestExplore = Math.max(this.bestExplore, 999);
      this.bolts = Math.max(this.bolts, 99999);
      this.ownedSkins = SKINS.map((item) => item.id);
      this.ownedCranes = CRANE_CATALOG.map((item) => item.id);
      this.ownedBackgrounds = BACKGROUNDS.map((item) => item.id);
      platform.save("bestClean", this.bestClean);
      platform.save("bestExplore", this.bestExplore);
      this.save();
    }
    this.sfxOn = platform.load("sfxOn", true) !== false;
    this.musicOn = platform.load("musicOn", true) !== false;
    setSfxEnabled(this.sfxOn);
    setMusicEnabled(this.musicOn);
    this.game.hooks.onPaint = (ctx) => this.draw(ctx);
    // 不透明二级页面：底层背景按页同色铺满，避免顶部安全区透出首页画面。
    this.game.hooks.backdropColor = () => screenBg(this.screen);
    // 旧存档里 equippedSkin 可能指向已下架的箱皮（熔火锻箱/鎏金圣殿箱），回退到免费套。
    if (!SKINS.some((item) => item.id === this.equippedSkin)) this.equippedSkin = "wood";
    this.game.setSkin(this.equippedSkin);
    // 旧存档里 equippedCrane 可能指向已下架的塔吊，回退到免费套。
    if (!CRANE_CATALOG.some((item) => item.id === this.equippedCrane)) this.equippedCrane = CRANE_CATALOG[0].id;
    this.game.setCrane(this.equippedCrane);
    this.game.setBackground(this.backdropId);
    this.refreshWallet();
  }

  validOwned(value, catalog, fallback) {
    const ids = new Set(catalog.map((item) => item.id));
    const owned = Array.isArray(value) ? value.filter((id) => ids.has(id)) : [];
    if (!owned.includes(fallback)) owned.unshift(fallback);
    return owned;
  }

  save() {
    const values = {
      bolts: this.bolts,
      coins: this.coins,
      equippedSkin: this.equippedSkin,
      ownedSkins: this.ownedSkins,
      equippedCrane: this.equippedCrane,
      ownedCranes: this.ownedCranes,
      backdropId: this.backdropId,
      ownedBackgrounds: this.ownedBackgrounds,
    };
    Object.entries(values).forEach(([key, value]) => this.platform.save(key, value));
  }

  async refreshWallet() {
    const wallet = await this.platform.getWallet();
    if (!wallet.success) return;
    this.coins = Number(wallet.balance || 0);
    this.paymentEnabled = Boolean(wallet.paymentEnabled);
    const owned = Array.isArray(wallet.ownedItems) ? wallet.ownedItems : [];
    for (const id of owned) {
      if (SKINS.some((item) => item.id === id) && !this.ownedSkins.includes(id)) this.ownedSkins.push(id);
      if (CRANE_CATALOG.some((item) => item.id === id) && !this.ownedCranes.includes(id)) this.ownedCranes.push(id);
      if (BACKGROUNDS.some((item) => item.id === id) && !this.ownedBackgrounds.includes(id)) {
        this.ownedBackgrounds.push(id);
      }
    }
    this.save();
    this.game.render();
  }

  showToast(message) {
    this.toast = message;
    this.toastUntil = Date.now() + 2200;
    this.game.render();
  }

  onStart() {
    this.screen = "play";
    this.sceneOpen = false;
    this.pauseOpen = false;
  }

  onGameOver(result) {
    this.result = result;
    this.screen = "result";
    this.pauseOpen = false;
    this.game.paused = false;
    const earned = result.assisted || result.demoMode
      ? 0
      : Math.min(120, 12 + result.cleanHeight * 3 + Math.floor(result.score / 300) * 2);
    this.result.earnedBolts = earned;
    this.bolts += earned;
    this.bestClean = Math.max(this.bestClean, result.cleanHeight);
    this.bestExplore = Math.max(this.bestExplore, result.height);
    this.platform.save("bestClean", this.bestClean);
    this.platform.save("bestExplore", this.bestExplore);
    this.save();
  }

  openHome() {
    this.stopRankRefresh();
    this.platform.hideSharedCanvas?.();
    this.game.reset();
    this.game.state = "idle";
    this.screen = "home";
    this.sceneOpen = false;
    this.pauseOpen = false;
    this.game.paused = false;
    this.game.render();
  }

  openRank() {
    this.sharedCanvas = this.platform.openFriendRank();
    this.screen = "rank";
    this.stopRankRefresh();
    this.rankTimer = setInterval(() => {
      if (this.screen !== "rank") this.stopRankRefresh();
      else this.game.render();
    }, 400);
    this.game.render();
  }

  stopRankRefresh() {
    if (!this.rankTimer) return;
    clearInterval(this.rankTimer);
    this.rankTimer = 0;
  }

  items() {
    if (this.tab === "skins") return sortByRank(SKINS);
    if (this.tab === "cranes") return sortByRank(CRANE_CATALOG);
    if (this.tab === "backgrounds") return BACKGROUNDS;
    return COIN_PACKS;
  }

  ownedFor(item) {
    if (this.tab === "skins") return this.ownedSkins.includes(item.id);
    if (this.tab === "cranes") return this.ownedCranes.includes(item.id);
    if (this.tab === "backgrounds") return this.ownedBackgrounds.includes(item.id);
    return false;
  }

  equippedFor(item) {
    if (this.tab === "skins") return this.equippedSkin === item.id;
    if (this.tab === "cranes") return this.equippedCrane === item.id;
    if (this.tab === "backgrounds") return this.backdropId === item.id;
    return false;
  }

  price(item) {
    if (item.price === 0) return "免费";
    return `${item.price} ${CURRENCY_NAME}`;
  }

  roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  panel(ctx, x, y, width, height, radius = 14, fill = "rgba(13,35,45,.94)") {
    ctx.fillStyle = fill;
    this.roundRect(ctx, x, y, width, height, radius);
    ctx.fill();
  }

  button(ctx, x, y, width, height, text, primary = false, radius = 10) {
    ctx.fillStyle = primary ? "#ffc857" : "#e5e5ea";
    this.roundRect(ctx, x, y, width, height, radius);
    ctx.fill();
    try {
      ctx.fillStyle = primary ? "#14262f" : "#1c1c1e";
      ctx.font = "bold 17px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x + width / 2, y + height / 2 + 1);
    } catch (error) {
      console.error(error);
    }
  }

  drawSwitch(ctx, x, y, on) {
    ctx.fillStyle = on ? "#34c759" : "#e9e9eb";
    this.roundRect(ctx, x, y, 51, 31, 16);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(on ? x + 35 : x + 16, y + 15.5, 13.5, 0, Math.PI * 2);
    ctx.fill();
  }

  draw(ctx = this.game.ctx) {
    if (this.screen === "play") this.drawPlayTools(ctx);
    else if (this.screen === "home") this.drawHome(ctx);
    else if (this.screen === "shop") this.drawShop(ctx);
    else if (this.screen === "result") this.drawResult(ctx);
    else if (this.screen === "rank") this.drawRank(ctx);
    else if (this.screen === "settings") this.drawSettings(ctx);
    else if (this.screen === "achievements") this.drawAchievements(ctx);
    if (this.pendingExchange) this.drawExchange(ctx);
    if (this.welcomeOpen) this.drawWelcome(ctx);
    if (this.toast && Date.now() < this.toastUntil) {
      this.panel(ctx, 68, 620, 254, 38, 19, "rgba(5,17,24,.92)");
      ctx.fillStyle = "#fff";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.toast, W / 2, 639);
    }
  }

  // 游戏内右上角暂停/退出：真机没有网页版的 × 退出键，这里给一个常驻暂停入口，
  // 面板提供「继续游戏 / 退出本局」。位于层数仪表卡上方，不遮挡塔身与箱子。
  drawPauseButton(ctx, top) {
    const x = 342;
    const y = 14 + top;
    ctx.fillStyle = "rgba(8,24,33,.6)";
    this.roundRect(ctx, x, y, 34, 34, 11);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.18)";
    ctx.lineWidth = 1;
    this.roundRect(ctx, x, y, 34, 34, 11);
    ctx.stroke();
    ctx.fillStyle = "#eaf6f8";
    this.roundRect(ctx, x + 12, y + 10, 3.5, 14, 1.5);
    ctx.fill();
    this.roundRect(ctx, x + 19, y + 10, 3.5, 14, 1.5);
    ctx.fill();
  }

  drawPausePanel(ctx, top) {
    ctx.fillStyle = "rgba(4,14,20,.72)";
    ctx.fillRect(0, top, W, H - top);
    this.panel(ctx, 44, 200 + top, 302, 260, 22, "#f4f7f7");
    ctx.textAlign = "center";
    ctx.fillStyle = "#7d9098";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("PAUSED", W / 2, 238 + top);
    ctx.fillStyle = "#2c2446";
    ctx.font = "bold 23px sans-serif";
    ctx.fillText("游戏暂停", W / 2, 278 + top);
    ctx.fillStyle = "#5d717a";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`当前 ${this.game.height} 层 · ${this.game.zoneName}`, W / 2, 306 + top);
    this.button(ctx, 68, 330 + top, 254, 50, "继续游戏", true);
    this.button(ctx, 68, 392 + top, 254, 50, "退出本局");
  }

  openPause() {
    if (this.game.state === "over") return;
    this.sceneOpen = false;
    this.pauseOpen = true;
    this.game.paused = true;
    this.game.render();
  }

  resumeGame() {
    this.pauseOpen = false;
    this.game.paused = false;
    this.game.render();
  }

  // 游戏内演示工具：自动演示开关 + 场景跳转入口，均位于底部松钩区两侧，避免遮挡塔身。
  drawPlayTools(ctx) {
    const top = this.game.chromeShift();
    this.drawPauseButton(ctx, top);
    if (this.pauseOpen) {
      this.drawPausePanel(ctx, top);
      return;
    }
    if (!DEMO_TOOLS_ENABLED) return;
    const y = 626;
    this.button(ctx, 12, y, 104, 40, this.game.autoMode ? "停止自动" : "自动演示");
    this.button(ctx, 124, y, 104, 40, "场景跳转");
    if (this.sceneOpen) {
      ctx.fillStyle = "rgb(7 18 25 / 97%)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("场景跳转", 20, 50);
      this.button(ctx, 316, 20, 54, 36, "×");
      SCENES.forEach((scene, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        const x = 16 + col * 184;
        const sy = 74 + row * 94;
        this.button(ctx, x, sy, 174, 80, "");
        ctx.fillStyle = "#14262f";
        ctx.textAlign = "center";
        ctx.font = "bold 15px sans-serif";
        ctx.fillText(scene.name, x + 87, sy + 34);
        ctx.fillStyle = "#7a5a00";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(`${scene.from} 层`, x + 87, sy + 56);
        ctx.fillStyle = "#4a5b62";
        ctx.font = "11px sans-serif";
        ctx.fillText(scene.caption, x + 87, sy + 72);
      });
    }
  }

  drawHome(ctx) {
    const top = this.game.chromeShift();
    // 塔臂末端的右下方浮动胶囊：配重块在上、每日分享在下，替代顶部 logo/钱包和底部黄条。
    const boltY = 144 + top;
    this.panel(ctx, 260, boltY, 112, 28, 14, "rgba(8,24,33,.62)");
    ctx.strokeStyle = "rgba(255,255,255,.14)";
    ctx.lineWidth = 1;
    this.roundRect(ctx, 260, boltY, 112, 28, 14);
    ctx.stroke();
    this.drawNutLogo(ctx, 276, boltY + 14, 8);
    ctx.font = "600 11px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#eaf6f8";
    ctx.fillText(CURRENCY_NAME, 288, boltY + 14);
    ctx.textAlign = "right";
    ctx.font = "bold 12px sans-serif";
    ctx.fillStyle = "#ffd98a";
    ctx.fillText(formatBolts(this.bolts), 364, boltY + 14);

    const share = dailyShareTicket(this.platform);
    const shareY = boltY + 36;
    this.panel(ctx, 172, shareY, 200, 28, 14,
      share.claimed ? "rgba(8,24,33,.56)" : "rgba(30,30,12,.62)");
    ctx.strokeStyle = share.claimed ? "rgba(255,255,255,.12)" : "rgba(255,200,87,.42)";
    this.roundRect(ctx, 172, shareY, 200, 28, 14);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = "bold 11px sans-serif";
    ctx.fillStyle = share.claimed ? "#7f9aa5" : "#ffc857";
    ctx.fillText("◆", 186, shareY + 14);
    ctx.textAlign = "left";
    ctx.font = "600 9px sans-serif";
    ctx.fillStyle = share.claimed ? "#9fb8c2" : "#ffe6a1";
    ctx.fillText(share.claimed
      ? "今日分享奖励已领 · 明天再来"
      : `今日战绩发好友 · 领 ${share.nuts} ${CURRENCY_NAME}`, 199, shareY + 14);

    // 单一底部面板：顶边对齐箱子落点（534，约 77%），画布不再另画一块地面，
    // 避免「画布地面块 + UI 面板块」上下叠成两块、中间露天空缝。
    const panelTop = 534;
    ctx.fillStyle = "#14262f";
    ctx.fillRect(0, panelTop, W, H - panelTop);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("塔吊叠叠乐", 20, panelTop + 22);
    ctx.textAlign = "right";
    ctx.font = "12px sans-serif";
    ctx.fillText(`${this.bestClean} 层 · ${craneById(this.equippedCrane).name}`, 370, panelTop + 21);
    this.button(ctx, 20, panelTop + 32, 350, 48, "开始吊装", true);
    // 四个入口改成有底色的实体按钮，高度与字号加大，避免小字挤在面板底部。
    ["成就", "工坊", "好友榜", "设置"].forEach((label, index) => {
      const bx = 20 + index * 89;
      this.panel(ctx, bx, panelTop + 90, 83, 46, 10, "rgba(255,255,255,.08)");
      ctx.fillStyle = "#fff";
      ctx.font = "600 14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx + 41.5, panelTop + 113);
    });
  }

  // 二级页面统一的返回键：手绘大号箭头 + 半透明圆形底，尺寸不再依赖
  // sans-serif 里偏小的 ‹ 字形，真机上更醒目；圆形位置与顶部返回热区对齐。
  drawBackHeader(ctx, top, title, baseline) {
    const cy = baseline - 9;
    const cx = 34;
    ctx.fillStyle = "rgba(255,255,255,.10)";
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy - 9);
    ctx.lineTo(cx - 2, cy);
    ctx.lineTo(cx + 6, cy + 9);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(title, 66, baseline);
  }

  drawRank(ctx) {
    const top = this.game.chromeShift();
    ctx.fillStyle = screenBg("rank");
    // 不透明二级页面铺满整屏（含顶部胶囊安全区），否则 0~top 会透出底层首页画面。
    ctx.fillRect(0, 0, W, H);
    this.drawBackHeader(ctx, top, "好友榜", 42 + top);
    if (this.sharedCanvas) {
      ctx.drawImage(this.sharedCanvas, 24, 92, 342, 470);
      return;
    }
    this.panel(ctx, 24, 78, 342, 72, 16, "#eef7f9");
    ctx.fillStyle = "#ef713f";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("1", 40, 120);
    ctx.fillStyle = "#17313e";
    ctx.fillText("我", 74, 120);
    ctx.textAlign = "right";
    ctx.fillText(`${this.bestClean} 层`, 346, 120);
  }

  drawSettings(ctx) {
    const top = this.game.chromeShift();
    ctx.fillStyle = screenBg("settings");
    ctx.fillRect(0, 0, W, H);
    this.drawBackHeader(ctx, top, "设置", 42 + top);
    this.panel(ctx, 16, 96 + top, 358, 112, 12, "#fff");
    ctx.fillStyle = "#e5e5ea";
    ctx.fillRect(32, 152 + top, 326, 1);
    this.settingRow(ctx, 96 + top, "音效", this.sfxOn);
    this.settingRow(ctx, 152 + top, "背景音乐", this.musicOn);
  }

  settingRow(ctx, y, label, on) {
    ctx.fillStyle = "#1c1c1e";
    ctx.font = "17px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 32, y + 28);
    this.drawSwitch(ctx, 307, y + 12, on);
  }

  toggleSfx() {
    this.sfxOn = !this.sfxOn;
    setSfxEnabled(this.sfxOn);
    this.platform.save("sfxOn", this.sfxOn);
    this.game.render();
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    setMusicEnabled(this.musicOn);
    this.platform.save("musicOn", this.musicOn);
    if (this.musicOn) startMusic();
    this.game.render();
  }

  // 高度里程页：本项目自绘的「路线段 + 徽章卡片」版式，不使用任务列表/右侧按钮/分页按键，
  // 避免与审核给出的雷同页面在信息结构、按钮位置和视觉重心上撞车。
  milestoneCardRect(index, top) {
    const col = index % 2;
    const row = Math.floor(index / 2);
    return { x: 16 + col * 186, y: 166 + top + row * 214, width: 172, height: 198 };
  }

  // 统一的配重块 logo：上窄下宽的混凝土配重、顶部吊耳、中间一道吊装槽。
  // 内部字段仍沿用 nut(s) 命名，这里只换图标画法；首页胶囊与成就卡共用同一造型。
  drawNutLogo(ctx, cx, cy, radius) {
    const height = radius * 1.35;
    const topWidth = radius * 1.2;
    const bottomWidth = radius * 1.7;
    const top = cy - height / 2;
    const bottom = cy + height / 2;
    ctx.save();
    // 顶部吊耳：小圆环，尺寸很小也保留一圈深色轮廓。
    ctx.strokeStyle = "#7d4f0b";
    ctx.lineWidth = Math.max(1, radius * .2);
    ctx.beginPath();
    ctx.arc(cx, top - radius * .12, radius * .3, Math.PI, Math.PI * 2);
    ctx.stroke();
    // 梯形块体：上窄下宽，和圆形/六角形的货币图标明显不同。
    const metal = ctx.createLinearGradient(cx - bottomWidth / 2, top, cx + bottomWidth / 2, bottom);
    metal.addColorStop(0, "#fff2c2");
    metal.addColorStop(.45, "#ffc857");
    metal.addColorStop(1, "#a86c0e");
    ctx.beginPath();
    ctx.moveTo(cx - topWidth / 2, top);
    ctx.lineTo(cx + topWidth / 2, top);
    ctx.lineTo(cx + bottomWidth / 2, bottom);
    ctx.lineTo(cx - bottomWidth / 2, bottom);
    ctx.closePath();
    ctx.fillStyle = metal;
    ctx.fill();
    // 顶面亮边 + 底面暗边，让 8px 小图标也能看出厚度。
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fillRect(cx - topWidth / 2, top, topWidth, Math.max(1, height * .12));
    ctx.fillStyle = "rgba(80,45,4,.5)";
    ctx.fillRect(cx - bottomWidth / 2, bottom - Math.max(1, height * .12), bottomWidth, Math.max(1, height * .12));
    // 中间的吊装槽：小尺寸下最清晰的一块深色细节。
    ctx.fillStyle = "rgba(22,24,20,.82)";
    ctx.fillRect(
      cx - radius * .26,
      top + height * .3,
      radius * .52,
      Math.max(1.5, height * .16),
    );
    // 大图标再补两道竖向凹槽，小图标不画以免糊成一团。
    if (radius >= 12) {
      ctx.fillStyle = "rgba(80,45,4,.38)";
      const groove = Math.max(1, radius * .08);
      const grooveTop = top + height * .5;
      const grooveHeight = height * .36;
      ctx.fillRect(cx - radius * .42, grooveTop, groove, grooveHeight);
      ctx.fillRect(cx + radius * .34, grooveTop, groove, grooveHeight);
    }
    ctx.restore();
  }

  // 卡片中部放「奖励本身」：塔吊/箱皮用已加载的真实素材，配重块用统一的块状图标。
  drawMilestoneRewardArt(ctx, entry, rect) {
    // 统一的展示框：所有奖励图按同一个尺寸居中裁切填满，尺度一致、等比不变形。
    // 卡片顶部新增条件描述后，图框收小一档，把高度留给文字。
    const artSize = 62;
    const x = rect.x + (rect.width - artSize) / 2;
    const y = rect.y + 76;
    const w = artSize;
    const h = artSize;
    ctx.save();
    this.roundRect(ctx, x, y, w, h, 8);
    ctx.clip();
    ctx.fillStyle = "rgba(12,9,28,.45)";
    ctx.fillRect(x, y, w, h);
    if (entry.nuts) {
      this.drawNutLogo(ctx, x + w / 2, y + h / 2, 18);
    } else if (entry.item?.type === "crane") {
      const crane = craneById(entry.item.id);
      const art = this.game.assets[`crane${crane.spriteIndex}`];
      if (art?.width) {
        // 塔吊是竖长图，塔臂集中在顶部。按宽度缩放、从顶部取景，
        // 让缩略图里能看清横向塔臂（与网页端 object-position: center 6% 一致）。
        const scale = w / art.width;
        const dh = art.height * scale;
        ctx.drawImage(art, 0, 0, art.width, art.height, x, y, w, dh);
      }
    } else if (entry.item?.type === "skin") {
      const skin = skinById(entry.item.id);
      // 碳纤维箱用烘焙了中心光环的预览图，游戏内仍是原图＋动态特效。
      const art = skin.id === "orbitalPod"
        ? this.game.assets.cargoCarbonFx || this.game.assets[`cargo${skin.spriteIndex}`]
        : this.game.assets[`cargo${skin.spriteIndex}`];
      // 与工坊 drawProductArt 的箱皮绘制完全一致：整图拉伸填满方框，
      // 不再用 cover 裁切，避免成就卡裁掉箱子边缘灯条后和工坊看到的不是同一个样子。
      if (art?.width) ctx.drawImage(art, x, y, w, h);
    }
    ctx.restore();
  }

  drawAchievements(ctx) {
    const top = this.game.chromeShift();
    ctx.fillStyle = screenBg("achievements");
    ctx.fillRect(0, 0, W, H);
    this.drawBackHeader(ctx, top, "高度里程", 42 + top);
    const states = milestoneLedger(this.platform, this.bestClean);
    const pageSize = 4;
    const pages = Math.max(1, Math.ceil(states.length / pageSize));
    this.achievementPage = clamp(this.achievementPage, 0, pages - 1);
    const claimedCount = states.filter((entry) => entry.claimed).length;

    // 顶部总览：高度 / 已领取 / 配重块三列，视觉重心与「任务列表」完全不同。
    this.panel(ctx, 18, 72 + top, 354, 54, 16, "#1c3a44");
    ctx.strokeStyle = "rgba(255,255,255,.08)";
    ctx.lineWidth = 1;
    [136, 254].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 82 + top);
      ctx.lineTo(x, 116 + top);
      ctx.stroke();
    });
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const stats = [
      { x: 77, label: "最高", value: `${this.bestClean} 层` },
      { x: 195, label: "已领取", value: `${claimedCount}/${states.length}` },
      { x: 313, label: CURRENCY_NAME, value: formatBolts(this.bolts) },
    ];
    stats.forEach((item) => {
      ctx.fillStyle = "#9db8bd";
      ctx.font = "10px sans-serif";
      ctx.fillText(item.label, item.x, 90 + top);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText(item.value, item.x, 113 + top);
    });

    const visible = states.slice(
      this.achievementPage * pageSize,
      this.achievementPage * pageSize + pageSize,
    );
    const from = visible[0]?.height || 0;
    const to = visible.at(-1)?.height || 0;
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffc857";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`第 ${this.achievementPage + 1} 段 · ${from}—${to} 层`, 22, 150 + top);
    ctx.textAlign = "right";
    ctx.fillStyle = "#8fa8b2";
    ctx.font = "10px sans-serif";
    ctx.fillText(`共 ${pages} 段`, 368, 150 + top);

    visible.forEach((entry, index) => {
      const rect = this.milestoneCardRect(index, top);
      const accent = entry.claimed ? "#ffc857" : entry.unlocked ? "#7de0e8" : "#4f7180";
      const fill = entry.claimed ? "#243b33" : entry.unlocked ? "#22505a" : "#1b3138";
      this.panel(ctx, rect.x, rect.y, rect.width, rect.height, 18, fill);
      ctx.strokeStyle = entry.unlocked && !entry.claimed ? accent : "rgba(255,255,255,.08)";
      ctx.lineWidth = entry.unlocked && !entry.claimed ? 2 : 1;
      this.roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 18);
      ctx.stroke();

      // 徽章并入标题行左侧（与网页端 .milestone-card-head 同构），
      // 标题跟在徽章右侧，条件描述整体下沉到徽章下方并独占整行宽度，
      // 避免圆形徽章压住描述首行、也和标题拉开 8px 的呼吸位。
      const badgeRadius = 15;
      const badgeX = rect.x + 14 + badgeRadius;
      const badgeY = rect.y + 14 + badgeRadius;
      const badgeBottom = badgeY + badgeRadius;
      ctx.fillStyle = entry.claimed ? "#ffc857" : entry.unlocked ? "#7de0e8" : "#355560";
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, badgeRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = entry.unlocked || entry.claimed ? "#10242b" : "#a9c6d6";
      ctx.font = `bold ${String(entry.height).length >= 4 ? 10 : 12}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(entry.height), badgeX, badgeY + 1);

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px sans-serif";
      const titleX = badgeX + badgeRadius + 8;
      ctx.fillText(entry.title || "高度奖励", titleX, badgeY + 5, rect.x + rect.width - 14 - titleX);

      // 条件描述最多两行，明确写出「叠到多少层」；缺失时用同一条条件兜底，避免出现空文案。
      // 首行基线下沉到徽章底边以下 5px，行高 12px，两行也不会碰到徽章或下方的奖励图。
      ctx.fillStyle = "#9fbcc8";
      ctx.font = "10px sans-serif";
      const descLines = wrapCanvasText(ctx, entry.desc || `叠到 ${entry.height} 层即可领取。`, 144, 2);
      descLines.forEach((line, lineIndex) => {
        ctx.fillText(line, rect.x + 14, badgeBottom + 13 + lineIndex * 12, 144);
      });

      this.drawMilestoneRewardArt(ctx, entry, rect);

      // 奖励文字统一放在图框下方，避免和标题、条件描述挤在同一个文字块里。
      ctx.fillStyle = "#ffd77a";
      ctx.font = "bold 10px sans-serif";
      ctx.fillText(entry.reward || "奖励准备中", rect.x + 14, rect.y + 150, 144);

      const status = entry.claimed
        ? "已领取 · 仓库可查看"
        : entry.unlocked
          ? "可领取 · 点卡片"
          : `距解锁 ${Math.max(0, entry.height - this.bestClean)} 层`;
      ctx.fillStyle = entry.claimed ? "#ffd979" : entry.unlocked ? "#b8f0f5" : "#9db8bd";
      ctx.font = "10px sans-serif";
      ctx.fillText(status, rect.x + 14, rect.y + 167, 144);

      // 六格吊装刻度替代连续进度条：一格一格数，比一根长条更像工地仪表。
      const ratio = clamp(this.bestClean / Math.max(1, entry.height), 0, 1);
      const lit = Math.ceil(ratio * 6);
      const tickWidth = 19;
      const tickGap = 5.8;
      for (let tick = 0; tick < 6; tick += 1) {
        ctx.fillStyle = tick < lit ? accent : "rgba(255,255,255,.1)";
        this.roundRect(ctx, rect.x + 14 + tick * (tickWidth + tickGap), rect.y + 181, tickWidth, 4, 2);
        ctx.fill();
      }
    });

    ctx.textAlign = "center";
    ctx.fillStyle = "#9db8bd";
    ctx.font = "11px sans-serif";
    ctx.fillText(
      `第 ${this.achievementPage + 1}/${pages} 段 · 上下滑动切换 · 点卡片领取`,
      W / 2,
      628 + top,
    );
    ctx.textAlign = "left";
  }

  drawShop(ctx) {
    const top = this.game.chromeShift();
    ctx.fillStyle = screenBg("shop");
    ctx.fillRect(0, 0, W, H);
    this.drawBackHeader(ctx, top, "吊装工坊", 38 + top);
    ctx.textAlign = "right";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(`${CURRENCY_NAME} ${formatBolts(this.bolts)}`, 370, 37 + top);
    TABS.forEach(([id, label], index) => {
      const x = 16 + index * 91;
      this.panel(ctx, x, 58 + top, 84, 34, 17, this.tab === id ? "#f1f5f4" : "transparent");
      ctx.fillStyle = this.tab === id ? "#10262f" : "#9db8bd";
      ctx.textAlign = "center";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(label, x + 42, 80 + top);
    });
    const items = this.items();
    const pageSize = 6;
    const pages = Math.max(1, Math.ceil(items.length / pageSize));
    this.page = clamp(this.page, 0, pages - 1);
    items.slice(this.page * pageSize, this.page * pageSize + pageSize).forEach((item, index) => {
      this.drawProduct(ctx, item, index);
    });
    if (pages > 1) {
      ctx.fillStyle = "#bcd6db";
      ctx.font = "13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${this.page + 1} / ${pages} · 上下滑动翻页`, 195, 658);
    }
  }

  drawProduct(ctx, item, index) {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = 16 + col * 181;
    const y = 105 + row * 177 + this.game.chromeShift();
    const selected = this.equippedFor(item);
    this.panel(ctx, x, y, 172, 166, 14, "#1c3540");
    ctx.strokeStyle = selected ? "#ffc857" : "rgba(255,255,255,.1)";
    ctx.lineWidth = selected ? 2 : 1;
    this.roundRect(ctx, x, y, 172, 166, 14);
    ctx.stroke();
    this.drawProductArt(ctx, item, x + 8, y + 8, 156, 82);
    ctx.textAlign = "left";
    ctx.fillStyle = item.rank === "顶级" ? "#ffc857"
      : item.rank === "稀有" ? "#d7a6ff"
        : item.rank === "高级" ? "#7eb6ff" : "#8cd6ad";
    ctx.font = "bold 9px sans-serif";
    // 背景分类没有 rank/label 字段，不能回落到付费货币名，统一显示「场景」。
    const categoryLabel = this.tab === "backgrounds"
      ? "场景"
      : item.rank || item.label || "吊钩币";
    ctx.fillText(categoryLabel, x + 10, y + 104);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(item.name || `${item.coins} 吊钩币`, x + 10, y + 122);
    ctx.fillStyle = "#9db8bd";
    ctx.font = "bold 9px sans-serif";
    const owned = this.ownedFor(item);
    let status = this.price(item);
    if (this.tab === "coins") status = this.paymentEnabled ? `¥${item.price}` : "尚未开通";
    else if (selected) status = "使用中";
    else if (owned) status = "已拥有";
    else if (item.unlock > 0 && item.price > 0) status = `${item.unlock} 层 · ${item.price} ${CURRENCY_NAME}`;
    ctx.fillText(status, x + 10, y + 145);
  }

  drawProductArt(ctx, item, x, y, width, height) {
    ctx.save();
    this.roundRect(ctx, x, y, width, height, 8);
    ctx.clip();
    ctx.fillStyle = "#0d1c26";
    ctx.fillRect(x, y, width, height);
    if (this.tab === "skins") {
      const art = item.id === "orbitalPod"
        ? this.game.assets.cargoCarbonFx || this.game.assets[`cargo${item.spriteIndex}`]
        : this.game.assets[`cargo${item.spriteIndex}`];
      const side = height;
      const boxX = x + (width - side) / 2;
      if (art?.width) ctx.drawImage(art, boxX, y, side, side);
      else {
        ctx.fillStyle = item.fill;
        ctx.fillRect(boxX, y, side, side);
      }
    } else if (this.tab === "cranes") {
      const art = this.game.assets[`crane${item.spriteIndex}`];
      if (art?.width && art?.height) {
        const sy = art.height * (90 / 1280);
        const sh = art.height * (360 / 1280);
        ctx.drawImage(art, 0, sy, art.width, sh, x, y, width * 1.75, height * 1.75);
      }
    } else if (this.tab === "backgrounds") {
      const art = this.game.assets[`background${item.spriteIndex}`];
      if (art?.width) ctx.drawImage(art, x, y, width, height);
      else {
        const gradient = ctx.createLinearGradient(0, y, 0, y + height);
        gradient.addColorStop(0, item.top);
        gradient.addColorStop(1, item.bottom);
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, width, height);
      }
    } else {
      ctx.fillStyle = "#ffc857";
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("◆", x + width / 2, y + 42);
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(`${item.coins} 吊钩币`, x + width / 2, y + 64);
    }
    ctx.restore();
  }

  drawResult(ctx) {
    const top = this.game.chromeShift();
    ctx.fillStyle = "rgba(18,12,34,.82)";
    ctx.fillRect(0, top, W, H - top);
    this.panel(ctx, 28, 88 + top, 334, 520, 24, "#eff3f3");
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#2c2446";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(this.result?.reason || "塔倒了", W / 2, 132 + top);
    ctx.font = "bold 48px sans-serif";
    ctx.fillText(`${this.result?.height || 0} 层`, W / 2, 190 + top);
    ctx.fillStyle = "#b3a9c9";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`到达${this.result?.zone || "工地"}`, W / 2, 218 + top);
    const earned = this.result?.earnedBolts || 0;
    ctx.fillStyle = "#2c2446";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(earned > 0 ? `本局${CURRENCY_NAME} +${earned}` : `本局没有新${CURRENCY_NAME}`, W / 2, 250 + top);
    const buttons = [];
    let y = 286 + top;
    const adContinue = Boolean(this.result?.canAdContinue) && this.platform.rewardAdAvailable?.("continue");
    const adCoins = Boolean(this.platform.rewardAdAvailable?.("coins"));
    if (this.result?.canContinue) {
      buttons.push({ id: "continue", y, h: 48 });
      this.button(ctx, 44, y, 302, 48, "免费续吊一次");
    } else if (adContinue) {
      const label = this.platform.isRewardAdPreview?.("continue") ? "（预览）" : "";
      buttons.push({ id: "ad-continue", y, h: 48 });
      this.button(ctx, 44, y, 302, 48,
        this.adBusy === "continue" ? "广告加载中…" : `看广告续吊一次${label}`, true);
    }
    y += 58;
    buttons.push({ id: "retry", y, h: 48 });
    this.button(ctx, 44, y, 302, 48, "重新开始", true);
    y += 58;
    buttons.push({ id: "share", y, h: 48 });
    const shareState = dailyShareTicket(this.platform);
    this.button(ctx, 44, y, 302, 48, shareState.claimed
      ? "发给好友比一层（今日分享奖励已领）"
      : `发给好友比一层 · 领 ${shareState.nuts} ${CURRENCY_NAME}`);
    y += 58;
    buttons.push({ id: "home", y, h: 48 });
    this.button(ctx, 44, y, 302, 48, "返回首页");
    if (adCoins) {
      y += 58;
      const label = this.platform.isRewardAdPreview?.("coins") ? "（预览）" : "";
      buttons.push({ id: "ad-coins", y, h: 48 });
      this.button(ctx, 44, y, 302, 48,
        this.adBusy === "coins" ? "广告加载中…" : `看广告领 30 ${CURRENCY_NAME}${label}`);
    }
    this.resultButtons = buttons;
  }

  async watchRewardAd(scene) {
    if (this.adBusy) return;
    this.adBusy = scene;
    this.game.render();
    let result;
    try {
      result = await this.platform.showRewardAd(scene);
    } catch {
      result = { success: false, reason: "广告暂时不可用" };
    }
    this.adBusy = "";
    if (!result.success) {
      this.showToast(result.reason || "要看完广告才能拿到奖励");
      return;
    }
    const preview = result.simulated ? "预览：" : "";
    if (scene === "continue") {
      if (this.screen !== "result" || !this.result?.canAdContinue) return;
      this.game.continueGame({ rewarded: true });
      this.screen = "play";
      this.showToast(`${preview}续吊成功，好友榜已定格`);
    } else {
      this.bolts += 30;
      this.save();
      this.showToast(`${preview}${CURRENCY_NAME} +30`);
    }
  }

  async activateItem(item) {
    if (this.tab === "coins") {
      if (this.loading) return;
      if (!this.paymentEnabled) {
        this.showToast("暂未开通");
        return;
      }
      this.loading = true;
      const result = await this.platform.purchaseCoins(item);
      this.loading = false;
      if (!result.success) this.showToast(result.reason);
      else {
        this.coins = Number(result.balance ?? this.coins);
        this.save();
        this.showToast(result.pending
          ? result.reason
          : "已到账");
      }
      return;
    }
    const owned = this.ownedFor(item);
    if (!owned) {
      if (this.bestClean < item.unlock) {
        this.showToast(`到 ${item.unlock} 层才能换`);
        return;
      }
      if (this.bolts < item.price) {
        this.showToast(`${CURRENCY_NAME}不够`);
        return;
      }
      this.pendingExchange = item;
      this.game.render();
      return;
    }
    if (this.tab === "skins") {
      this.equippedSkin = item.id;
      this.game.setSkin(item.id);
    } else if (this.tab === "cranes") {
      this.equippedCrane = item.id;
      this.game.setCrane(item.id);
      prepareShareCard(item.id);
    } else {
      this.backdropId = item.id;
      this.game.setBackground(item.id);
    }
    this.save();
    this.game.render();
  }

  confirmExchange() {
    const item = this.pendingExchange;
    this.pendingExchange = null;
    if (!item) return;
    if (this.bestClean < item.unlock || this.bolts < item.price) {
      this.showToast(this.bolts < item.price ? `${CURRENCY_NAME}不够` : `到 ${item.unlock} 层才能换`);
      return;
    }
    this.bolts -= item.price;
    if (this.tab === "skins") this.ownedSkins.push(item.id);
    if (this.tab === "cranes") this.ownedCranes.push(item.id);
    if (this.tab === "backgrounds") this.ownedBackgrounds.push(item.id);
    this.activateItem(item);
    this.showToast(`已兑换${item.name}`);
  }

  drawExchange(ctx) {
    const item = this.pendingExchange;
    const top = this.game.chromeShift();
    ctx.fillStyle = "rgba(4,14,20,.72)";
    ctx.fillRect(0, top, W, H - top);
    this.panel(ctx, 36, 188, 318, 292, 22, "#f4f7f7");
    ctx.textAlign = "center";
    ctx.fillStyle = "#7d9098";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("确认兑换", W / 2, 224);
    ctx.fillStyle = "#2c2446";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(item.name, W / 2, 262);
    ctx.fillStyle = "#5d717a";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`花费 ${item.price} ${CURRENCY_NAME}`, W / 2, 300);
    ctx.fillText(`兑换后还剩 ${formatBolts(this.bolts - item.price)} ${CURRENCY_NAME}`, W / 2, 324);
    this.button(ctx, 58, 372, 120, 48, "再想想");
    this.button(ctx, 196, 372, 136, 48, "确认兑换", true);
  }

  drawWelcome(ctx) {
    const top = this.game.chromeShift();
    ctx.fillStyle = "rgba(3,10,18,.88)";
    ctx.fillRect(0, top, W, H - top);
    this.panel(ctx, 18, 126 + top, 354, 452, 24, "#17364a");
    ctx.strokeStyle = "rgba(255,214,122,.6)";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, 18, 126 + top, 354, 452, 24);
    ctx.stroke();
    ctx.fillStyle = "#ffc857";
    ctx.beginPath();
    ctx.arc(W / 2, 164 + top, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3b2a08";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("◆", W / 2, 165 + top);
    ctx.fillStyle = "#ffd98a";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("FIRST LOGIN · 新人启程礼", W / 2, 200 + top);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("欢迎登塔，工程师！", W / 2, 230 + top);
    ctx.fillStyle = "#a9c6d6";
    ctx.font = "11px sans-serif";
    ctx.fillText("首次登录即领顶级装备，直接开吊不需等待", W / 2, 256 + top);

    const cards = [
      { name: "顶级塔吊 ×1", desc: "雷霆风暴 · 蓝白电击连锁落点", art: this.game.assets[`crane${craneById("volt").spriteIndex}`] },
      { name: "顶级箱皮 ×1", desc: "量子磁箱 · 幽蓝磁力光纹", art: this.game.assets[`cargo${skinById("dragon").spriteIndex}`] },
    ];
    cards.forEach((card, i) => {
      const y = 282 + top + i * 86;
      this.panel(ctx, 34, y, 322, 74, 13, "rgba(5,17,28,.72)");
      if (card.art?.width) {
        ctx.save();
        this.roundRect(ctx, 42, y + 7, 60, 60, 9);
        ctx.clip();
        const side = card.art.width < card.art.height ? card.art.width : card.art.height;
        ctx.drawImage(card.art, (card.art.width - side) / 2, 0, side, side, 42, y + 7, 60, 60);
        ctx.restore();
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "#fff3d4";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText(card.name, 116, y + 28);
      ctx.fillStyle = "#a7c4d2";
      ctx.font = "10px sans-serif";
      ctx.fillText(card.desc, 116, y + 52);
    });
    ctx.textAlign = "center";
    ctx.fillStyle = "#9fd8e8";
    ctx.font = "10px sans-serif";
    ctx.fillText("领取后自动装备「雷霆风暴」与「量子磁箱」", W / 2, 470 + top);
    ctx.fillStyle = "#ffc857";
    this.roundRect(ctx, 40, 490 + top, 310, 52, 14);
    ctx.fill();
    ctx.fillStyle = "#2a2006";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("确定领取，立即解锁", W / 2, 517 + top);
  }

  // 点卡片领取：写入已领标记交给 redeemMilestoneReward，这里只负责把奖励落到本地仓库。
  // 三类奖励共用一个「类型 → 仓库数组」的分发表，避免三份几乎一样的 if 分支。
  redeemMilestoneCard(id) {
    const granted = redeemMilestoneReward(this.platform, id, this.bestClean);
    if (!granted.ok) {
      this.showToast(granted.reason);
      return;
    }
    this.bolts += granted.nuts;
    const shelves = {
      crane: this.ownedCranes,
      skin: this.ownedSkins,
      background: this.ownedBackgrounds,
    };
    const shelf = granted.item ? shelves[granted.item.type] : null;
    if (shelf && !shelf.includes(granted.item.id)) shelf.push(granted.item.id);
    this.save();
    this.game.render();
    this.showToast(`成就达成，${granted.reward}`);
  }

  settleShareTicket() {
    const state = dailyShareTicket(this.platform);
    if (state.claimed || !redeemDailyShareTicket(this.platform)) {
      this.showToast("今日分享奖励已领，明天再来");
      return;
    }
    this.bolts += state.nuts;
    this.save();
    this.game.render();
    this.showToast(`分享成功，${state.nuts} ${CURRENCY_NAME}已入库`);
  }

  async shareFromHome() {
    const sent = await this.platform.share();
    if (sent) this.settleShareTicket();
    else this.showToast("分享未完成，今日奖励未发放");
  }

  claimWelcomeGift() {
    this.platform.save(WELCOME_GIFT.flag, true);
    for (const id of WELCOME_GIFT.cranes) if (!this.ownedCranes.includes(id)) this.ownedCranes.push(id);
    for (const id of WELCOME_GIFT.skins) if (!this.ownedSkins.includes(id)) this.ownedSkins.push(id);
    this.equippedCrane = WELCOME_GIFT.equipCrane;
    this.equippedSkin = WELCOME_GIFT.equipSkin;
    prepareShareCard(this.equippedCrane);
    this.game.setCrane(this.equippedCrane);
    this.game.setSkin(this.equippedSkin);
    this.save();
    this.welcomeOpen = false;
    this.showToast("顶级装备已解锁，雷霆风暴已装备");
  }

  // 工坊用上下滑动翻页：手指向上滑看下一页，向下滑看上一页。
  // 只在工坊页且没有兑换确认弹窗时生效，避免误触其它界面。
  swipeShop(direction) {
    if (this.screen !== "shop" || this.pendingExchange || this.welcomeOpen) return;
    const pages = Math.max(1, Math.ceil(this.items().length / 6));
    if (pages <= 1) return;
    const next = clamp(this.page + (direction === "up" ? 1 : -1), 0, pages - 1);
    if (next === this.page) return;
    this.page = next;
    this.game.render();
  }

  // 高度里程页同样用上下滑动切段；不展示上一页/下一页按钮，版式与雷同页面拉开。
  swipeMilestoneSegments(direction) {
    if (this.screen !== "achievements" || this.welcomeOpen) return;
    const states = milestoneLedger(this.platform, this.bestClean);
    const pages = Math.max(1, Math.ceil(states.length / 4));
    if (pages <= 1) return;
    const next = clamp(this.achievementPage + (direction === "up" ? 1 : -1), 0, pages - 1);
    if (next === this.achievementPage) return;
    this.achievementPage = next;
    this.game.render();
  }

  async touch(x, y) {
    if (this.welcomeOpen) {
      const top = this.game.chromeShift();
      if (y >= 490 + top && y <= 542 + top && x >= 40 && x <= 350) this.claimWelcomeGift();
      return;
    }
    if (this.screen === "play") {
      const top = this.game.chromeShift();
      // 暂停面板打开时只响应「继续 / 退出」，吞掉落箱与其它入口，避免误操作。
      if (this.pauseOpen) {
        if (y >= 330 + top && y < 380 + top && x >= 68 && x <= 322) this.resumeGame();
        else if (y >= 392 + top && y < 442 + top && x >= 68 && x <= 322) this.openHome();
        return;
      }
      // 右上角暂停按钮（层数仪表卡上方）。
      if (y >= 14 + top && y < 48 + top && x >= 342 && x <= 376) {
        this.openPause();
        return;
      }
      if (this.sceneOpen) {
        if (y >= 20 && y < 56 && x >= 316 && x <= 370) {
          this.sceneOpen = false;
          this.game.render();
          return;
        }
        const index = SCENES.findIndex((_, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const bx = 16 + col * 184;
          const by = 74 + row * 94;
          return x >= bx && x <= bx + 174 && y >= by && y <= by + 80;
        });
        if (index >= 0) {
          this.game.jumpToScene(SCENES[index].from);
          this.sceneOpen = false;
          this.game.render();
        }
        return;
      }
      if (DEMO_TOOLS_ENABLED && y >= 626 && y < 666) {
        if (x >= 12 && x <= 116) {
          startMusic();
          this.game.toggleAuto();
          this.game.render();
        } else if (x >= 124 && x <= 228) {
          this.sceneOpen = true;
          this.game.render();
        }
        return;
      }
      if (this.game.state === "swing") this.game.releaseCargo();
      return;
    }
    if (this.screen === "home") {
      const top = this.game.chromeShift();
      if (y >= 132 + top && y < 160 + top && x >= 172 && x <= 372) this.shareFromHome();
      else if (y >= 566 && y < 614) this.game.start();
      else if (y >= 624 && y < 670) {
        if (x < 103) {
          this.screen = "achievements";
          this.achievementPage = 0;
          this.game.render();
        } else if (x < 192) {
          this.screen = "shop";
          this.game.render();
        } else if (x < 281) this.openRank();
        else {
          this.screen = "settings";
          this.game.render();
        }
      }
      return;
    }
    if (this.screen === "settings") {
      const shift = this.game.chromeShift();
      if (y < 78 + shift) this.openHome();
      else if (y >= 96 + shift && y < 152 + shift) this.toggleSfx();
      else if (y >= 152 + shift && y < 208 + shift) this.toggleMusic();
      return;
    }
    if (this.screen === "achievements") {
      const shift = this.game.chromeShift();
      if (y < 74 + shift) {
        this.openHome();
        return;
      }
      const states = milestoneLedger(this.platform, this.bestClean);
      const pages = Math.max(1, Math.ceil(states.length / 4));
      this.achievementPage = clamp(this.achievementPage, 0, pages - 1);
      const visibleStart = this.achievementPage * 4;
      for (let index = 0; index < 4; index += 1) {
        const rect = this.milestoneCardRect(index, shift);
        if (x < rect.x || x > rect.x + rect.width || y < rect.y || y > rect.y + rect.height) continue;
        const entry = states[visibleStart + index];
        if (entry && entry.unlocked && !entry.claimed) this.redeemMilestoneCard(entry.id);
        return;
      }
      return;
    }
    if (this.screen === "rank") {
      if (y < 78) this.openHome();
      return;
    }
    if (this.screen === "result") {
      if (this.adBusy) return;
      const hit = this.resultButtons?.find((button) => y >= button.y && y < button.y + button.h && x >= 44 && x <= 346);
      if (hit?.id === "continue") {
        this.game.continueGame();
        this.screen = "play";
      } else if (hit?.id === "ad-continue" || hit?.id === "ad-coins") {
        await this.watchRewardAd(hit.id === "ad-continue" ? "continue" : "coins");
      } else if (hit?.id === "share") {
        const sent = await this.platform.share(
          this.result?.height || 0,
          this.result?.zone || "工地",
          this.equippedCrane,
        );
        if (sent) this.settleShareTicket();
        else this.showToast("分享未完成，今日奖励未发放");
      } else if (hit?.id === "retry") this.game.start();
      else if (hit?.id === "home") this.openHome();
      return;
    }
    if (this.screen !== "shop") return;
    if (this.pendingExchange) {
      if (y >= 372 && y <= 420 && x >= 196 && x <= 332) this.confirmExchange();
      else this.pendingExchange = null;
      this.game.render();
      return;
    }
    const shift = this.game.chromeShift();
    if (y < 52 + shift) {
      this.openHome();
      return;
    }
    if (y >= 54 + shift && y <= 98 + shift) {
      const index = clamp(Math.floor((x - 12) / 91), 0, TABS.length - 1);
      this.tab = TABS[index][0];
      this.page = 0;
      this.game.render();
      return;
    }
    if (y >= 105 + shift && y < 636 + shift) {
      const col = x < 195 ? 0 : 1;
      const row = clamp(Math.floor((y - 105 - shift) / 177), 0, 2);
      const item = this.items()[this.page * 6 + row * 2 + col];
      if (item) await this.activateItem(item);
    }
  }
}

function designPoint(rawX, rawY, divisor, game) {
  const scale = game.viewScale || 1;
  return {
    x: (rawX / divisor - (game.viewOffsetX || 0)) / scale,
    y: (rawY / divisor - (game.viewOffsetY || 0)) / scale,
  };
}

export function touchPoint(event, game) {
  const touch = event.touches?.[0] || event.changedTouches?.[0];
  if (!touch) return null;
  const rawX = [touch.clientX, touch.pageX, touch.x].find((value) => Number.isFinite(value));
  const rawY = [touch.clientY, touch.pageY, touch.y].find((value) => Number.isFinite(value));
  if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return null;
  const dpr = game.pixelRatio || 1;
  const backing = game.screenWidth ? game.canvas.width / game.screenWidth : dpr;
  const divisors = [1];
  if (dpr > 1.05) divisors.push(dpr);
  if (backing > 1.05 && Math.abs(backing - dpr) > 0.08) divisors.push(backing);
  const points = divisors.map((divisor) => designPoint(rawX, rawY, divisor, game));
  const minY = Math.min(-12, (game.chromeShift?.() || 0) - 24);
  const inside = (point) => point.x >= -12 && point.y >= minY && point.x <= W + 12 && point.y <= H + 12;
  return points.find(inside) || points[0];
}

export { backgroundById, craneById, skinById };
