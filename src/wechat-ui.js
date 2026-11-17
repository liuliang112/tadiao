import {
  BACKGROUNDS,
  COIN_PACKS,
  CRANES,
  SKINS,
  backgroundById,
  craneById,
  skinById,
} from "./catalog.js";

const W = 390;
const H = 693;
const TABS = [
  ["skins", "箱子"],
  ["cranes", "塔吊"],
  ["backgrounds", "背景"],
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class WechatUI {
  constructor(game, platform) {
    this.game = game;
    this.platform = platform;
    this.screen = "home";
    this.tab = "skins";
    this.page = 0;
    this.loading = false;
    this.paymentEnabled = false;
    this.toast = "";
    this.toastUntil = 0;
    this.pendingExchange = null;
    this.sharedCanvas = null;
    this.rankTimer = 0;
    this.result = null;
    this.bestClean = Number(platform.load("bestClean", 0));
    this.bestExplore = Number(platform.load("bestExplore", 0));
    this.bolts = Number(platform.load("bolts", 100));
    this.coins = Number(platform.load("coins", 0));
    this.equippedSkin = platform.load("equippedSkin", "wood");
    this.equippedCrane = platform.load("equippedCrane", "industrial");
    this.equippedBackground = platform.load("equippedBackground", "daybreak");
    this.ownedSkins = this.validOwned(platform.load("ownedSkins", ["wood"]), SKINS, "wood");
    this.ownedCranes = this.validOwned(platform.load("ownedCranes", ["industrial"]), CRANES, "industrial");
    this.ownedBackgrounds = this.validOwned(
      platform.load("ownedBackgrounds", ["daybreak"]),
      BACKGROUNDS,
      "daybreak",
    );
    if (platform.load("economy") !== "nuts-v2") {
      this.ownedSkins = ["wood"];
      this.ownedCranes = ["industrial"];
      this.ownedBackgrounds = ["daybreak"];
      this.equippedSkin = "wood";
      this.equippedCrane = "industrial";
      this.equippedBackground = "daybreak";
      if (this.bolts >= 9999) this.bolts = 240;
      platform.save("economy", "nuts-v2");
      this.save();
    }
    if (this.bolts <= 0 && this.bestClean <= 0 && this.bestExplore <= 0) {
      this.bolts = 100;
      this.save();
    }
    this.game.hooks.onPaint = (ctx) => this.draw(ctx);
    this.game.setSkin(this.equippedSkin);
    this.game.setCrane(this.equippedCrane);
    this.game.setBackground(this.equippedBackground);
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
      equippedBackground: this.equippedBackground,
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
      if (CRANES.some((item) => item.id === id) && !this.ownedCranes.includes(id)) this.ownedCranes.push(id);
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
  }

  onGameOver(result) {
    this.result = result;
    this.screen = "result";
    const earned = result.assisted || result.demoMode
      ? 0
      : Math.min(120, 12 + result.cleanHeight * 3 + Math.floor(result.score / 300) * 2);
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
    if (this.tab === "skins") return SKINS;
    if (this.tab === "cranes") return CRANES;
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
    if (this.tab === "backgrounds") return this.equippedBackground === item.id;
    return false;
  }

  price(item) {
    if (item.price === 0) return "免费";
    return `${item.price} 螺母`;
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

  button(ctx, x, y, width, height, text, primary = false) {
    ctx.fillStyle = primary ? "#ffc857" : "#163038";
    ctx.fillRect(x, y, width, height);
    try {
      ctx.strokeStyle = primary ? "#ffc857" : "rgba(255,255,255,.28)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, width, height);
      ctx.fillStyle = primary ? "#15262d" : "#f5f7f7";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x + width / 2, y + height / 2 + 1);
    } catch (error) {
      console.error(error);
    }
  }

  draw(ctx = this.game.ctx) {
    if (this.screen === "home") this.drawHome(ctx);
    else if (this.screen === "shop") this.drawShop(ctx);
    else if (this.screen === "result") this.drawResult(ctx);
    else if (this.screen === "rank") this.drawRank(ctx);
    if (this.pendingExchange) this.drawExchange(ctx);
    if (this.toast && Date.now() < this.toastUntil) {
      this.panel(ctx, 68, 620, 254, 38, 19, "rgba(5,17,24,.92)");
      ctx.fillStyle = "#fff";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.toast, W / 2, 639);
    }
  }

  drawHome(ctx) {
    try {
      const shade = ctx.createLinearGradient(0, 330, 0, H);
      shade.addColorStop(0, "rgba(6,20,29,0)");
      shade.addColorStop(1, "rgba(6,20,29,.93)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, W, H);
    } catch (error) {
      console.error(error);
    }
    this.button(ctx, 20, 548, 270, 52, "开始吊装", true);
    this.button(ctx, 299, 548, 71, 52, "工坊");
    this.button(ctx, 20, 612, 350, 44, "好友榜");
    this.panel(ctx, 18, 18, 46, 40, 13, "rgba(16,39,50,.72)");
    ctx.fillStyle = "#fff";
    ctx.font = "bold 21px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("叠", 41, 45);
    this.panel(ctx, 246, 18, 126, 40, 18, "rgba(16,39,50,.72)");
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(`螺母 ${this.bolts}`, 309, 43);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "rgba(255,255,255,.62)";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("TOWER CRANE", 24, 340);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText("塔吊叠叠乐", 24, 380);
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("抓住摆锤最低点，把城市一层层留在脚下。", 24, 406);
    ctx.strokeStyle = "rgba(255,255,255,.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 420);
    ctx.lineTo(366, 420);
    ctx.moveTo(190, 430);
    ctx.lineTo(190, 470);
    ctx.moveTo(24, 478);
    ctx.lineTo(366, 478);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.62)";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("历史最高", 25, 440);
    ctx.fillText("当前装扮", 206, 440);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(`${this.bestClean} 层`, 25, 462);
    ctx.fillText(skinById(this.equippedSkin).name, 206, 460);
    ctx.fillStyle = "rgba(255,255,255,.78)";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText(craneById(this.equippedCrane).name, 206, 474);
  }

  drawRank(ctx) {
    ctx.fillStyle = "#14262f";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("‹  好友榜", 18, 42);
    ctx.fillStyle = "#8ea1a9";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("按历史最高层数，只显示玩过的微信好友", 18, 68);
    if (this.sharedCanvas) {
      ctx.drawImage(this.sharedCanvas, 24, 92, 342, 470);
      return;
    }
    this.panel(ctx, 24, 104, 342, 72, 16, "#eef7f9");
    ctx.fillStyle = "#ef713f";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("1", 40, 146);
    ctx.fillStyle = "#17313e";
    ctx.fillText("我", 74, 146);
    ctx.textAlign = "right";
    ctx.fillText(`${this.bestClean} 层`, 346, 146);
    ctx.textAlign = "left";
    ctx.fillStyle = "#8ea1a9";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("好友名字要在微信里才能看到。", 24, 210);
  }

  drawShop(ctx) {
    ctx.fillStyle = "#14262f";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("‹  吊装工坊", 18, 38);
    ctx.textAlign = "right";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(`螺母 ${this.bolts}`, 370, 37);
    TABS.forEach(([id, label], index) => {
      const x = 16 + index * 91;
      this.panel(ctx, x, 58, 84, 34, 17, this.tab === id ? "#f1f5f4" : "transparent");
      ctx.fillStyle = this.tab === id ? "#15262d" : "#8ea1a9";
      ctx.textAlign = "center";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(label, x + 42, 80);
    });
    const items = this.items();
    const pageSize = 6;
    const pages = Math.max(1, Math.ceil(items.length / pageSize));
    this.page = clamp(this.page, 0, pages - 1);
    items.slice(this.page * pageSize, this.page * pageSize + pageSize).forEach((item, index) => {
      this.drawProduct(ctx, item, index);
    });
    if (pages > 1) {
      this.button(ctx, 92, 648, 70, 30, "上一页");
      ctx.fillStyle = "#91a5ad";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${this.page + 1} / ${pages}`, 195, 668);
      this.button(ctx, 228, 648, 70, 30, "下一页");
    }
  }

  drawProduct(ctx, item, index) {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = 16 + col * 181;
    const y = 105 + row * 177;
    const selected = this.equippedFor(item);
    this.panel(ctx, x, y, 172, 166, 14, "#1c3540");
    ctx.strokeStyle = selected ? "#ffc857" : "rgba(255,255,255,.1)";
    ctx.lineWidth = selected ? 2 : 1;
    this.roundRect(ctx, x, y, 172, 166, 14);
    ctx.stroke();
    this.drawProductArt(ctx, item, x + 8, y + 8, 156, 82);
    ctx.textAlign = "left";
    ctx.fillStyle = item.rank === "顶级" ? "#ffc857" : item.rank === "高级" ? "#7eb6ff" : "#8cd6ad";
    ctx.font = "bold 9px sans-serif";
    ctx.fillText(item.rank || item.label || "吊钩币", x + 10, y + 104);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(item.name || `${item.coins} 吊钩币`, x + 10, y + 122);
    ctx.fillStyle = "#94a9b1";
    ctx.font = "bold 9px sans-serif";
    const owned = this.ownedFor(item);
    const status = this.tab === "coins"
      ? this.paymentEnabled ? `¥${item.price}` : "尚未开通"
      : selected ? "使用中" : owned ? "已拥有" : this.price(item);
    ctx.fillText(status, x + 10, y + 145);
    if (this.tab !== "coins" && !owned && item.currency === "nuts" && item.unlock > this.bestClean) {
      ctx.fillStyle = "#f0b45c";
      ctx.fillText(`${item.unlock} 层开放`, x + 96, y + 145);
    }
  }

  drawProductArt(ctx, item, x, y, width, height) {
    ctx.save();
    this.roundRect(ctx, x, y, width, height, 8);
    ctx.clip();
    ctx.fillStyle = "#09171d";
    ctx.fillRect(x, y, width, height);
    if (this.tab === "skins") {
      const art = this.game.assets[`cargo${item.spriteIndex}`];
      if (art?.width) ctx.drawImage(art, x + 42, y + 8, 72, 66);
      else {
        ctx.fillStyle = item.fill;
        ctx.fillRect(x + 37, y + 18, 82, 52);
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
    ctx.fillStyle = "rgba(4,14,20,.76)";
    ctx.fillRect(0, 0, W, H);
    this.panel(ctx, 34, 116, 322, 448, 24, "#eff3f3");
    ctx.textAlign = "center";
    ctx.fillStyle = "#15262d";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(this.result?.reason || "塔倒了", W / 2, 163);
    ctx.font = "bold 48px sans-serif";
    ctx.fillText(`${this.result?.height || 0} 层`, W / 2, 225);
    ctx.fillStyle = "#667b84";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`到达${this.result?.zone || "工地"} · ${this.result?.score || 0} 分`, W / 2, 255);
    if (this.result?.canContinue) {
      this.button(ctx, 72, 304, 246, 52, "免费续吊一次", true);
    }
    this.button(ctx, 72, 372, 246, 48, "重新开始");
    this.button(ctx, 72, 435, 246, 48, "返回首页");
    ctx.fillStyle = "#87979e";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("分享只用于邀请好友来玩，不提供续吊奖励", W / 2, 522);
  }

  async activateItem(item) {
    if (this.tab === "coins") {
      if (this.loading) return;
      if (!this.paymentEnabled) {
        this.showToast("微信虚拟支付 2.0 尚未开通");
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
          : result.simulated ? "浏览器测试到账" : "吊钩币已到账");
      }
      return;
    }
    const owned = this.ownedFor(item);
    if (!owned) {
      if (this.bestClean < item.unlock) {
        this.showToast(`历史最高到 ${item.unlock} 层后开放`);
        return;
      }
      if (this.bolts < item.price) {
        this.showToast("螺母不够");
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
    } else {
      this.equippedBackground = item.id;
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
      this.showToast(this.bolts < item.price ? "螺母不够" : `历史最高到 ${item.unlock} 层后开放`);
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
    ctx.fillStyle = "rgba(4,14,20,.72)";
    ctx.fillRect(0, 0, W, H);
    this.panel(ctx, 36, 188, 318, 292, 22, "#f4f7f7");
    ctx.textAlign = "center";
    ctx.fillStyle = "#7d9098";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("确认兑换", W / 2, 224);
    ctx.fillStyle = "#15262d";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(item.name, W / 2, 262);
    ctx.fillStyle = "#5d717a";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`花费 ${item.price} 螺母`, W / 2, 300);
    ctx.fillText(`兑换后还剩 ${this.bolts - item.price} 螺母`, W / 2, 324);
    this.button(ctx, 58, 372, 120, 48, "再想想");
    this.button(ctx, 196, 372, 136, 48, "确认兑换", true);
  }

  async touch(x, y) {
    if (this.screen === "play") {
      if (this.game.state === "swing") this.game.drop();
      return;
    }
    if (this.screen === "home") {
      if (y >= 548 && y < 604 && x < 295) this.game.start();
      else if (y >= 548 && y < 604) {
        this.screen = "shop";
        this.game.render();
      } else if (y >= 612 && y < 660) this.openRank();
      return;
    }
    if (this.screen === "rank") {
      if (y < 78) this.openHome();
      return;
    }
    if (this.screen === "result") {
      if (y >= 290 && y < 365 && this.result?.canContinue) {
        this.game.continueGame();
        this.screen = "play";
      } else if (y >= 365 && y < 430) this.game.start();
      else if (y >= 430 && y < 500) this.openHome();
      return;
    }
    if (this.screen !== "shop") return;
    if (this.pendingExchange) {
      if (y >= 372 && y <= 420 && x >= 196 && x <= 332) this.confirmExchange();
      else this.pendingExchange = null;
      this.game.render();
      return;
    }
    if (y < 52) {
      this.openHome();
      return;
    }
    if (y >= 54 && y <= 98) {
      const index = clamp(Math.floor((x - 12) / 91), 0, TABS.length - 1);
      this.tab = TABS[index][0];
      this.page = 0;
      this.game.render();
      return;
    }
    if (y >= 105 && y < 636) {
      const col = x < 195 ? 0 : 1;
      const row = clamp(Math.floor((y - 105) / 177), 0, 2);
      const item = this.items()[this.page * 6 + row * 2 + col];
      if (item) await this.activateItem(item);
      return;
    }
    const pages = Math.ceil(this.items().length / 6);
    if (y >= 640 && x < 180) this.page = Math.max(0, this.page - 1);
    else if (y >= 640 && x > 210) this.page = Math.min(pages - 1, this.page + 1);
    this.game.render();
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
  const inside = (point) => point.x >= -12 && point.y >= -12 && point.x <= W + 12 && point.y <= H + 12;
  return points.find(inside) || points[0];
}

export { backgroundById, craneById, skinById };
