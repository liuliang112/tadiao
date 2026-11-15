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
  ["coins", "吊钩币"],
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
    this.result = null;
    this.bestClean = Number(platform.load("bestClean", 0));
    this.bestExplore = Number(platform.load("bestExplore", 0));
    this.bolts = Number(platform.load("bolts", 240));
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
    this.game.setSkin(this.equippedSkin);
    this.game.setCrane(this.equippedCrane);
    this.game.setBackground(this.equippedBackground);
    this.baseRender = this.game.render.bind(this.game);
    this.game.render = () => {
      this.baseRender();
      this.draw();
    };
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
    this.game.reset();
    this.game.state = "idle";
    this.screen = "home";
    this.game.render();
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
    return item.currency === "nuts" ? `${item.price} 螺母` : `${item.price} ◆`;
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
    this.panel(ctx, x, y, width, height, 14, primary ? "#ffc857" : "rgba(22,44,54,.94)");
    ctx.strokeStyle = primary ? "#ffc857" : "rgba(255,255,255,.28)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = primary ? "#15262d" : "#f5f7f7";
    ctx.font = "800 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + width / 2, y + height / 2 + 1);
  }

  draw() {
    const ctx = this.game.ctx;
    ctx.save();
    ctx.setTransform(this.game.pixelRatio, 0, 0, this.game.pixelRatio, 0, 0);
    if (this.screen === "home") this.drawHome(ctx);
    else if (this.screen === "shop") this.drawShop(ctx);
    else if (this.screen === "result") this.drawResult(ctx);
    if (this.toast && Date.now() < this.toastUntil) {
      this.panel(ctx, 68, 620, 254, 38, 19, "rgba(5,17,24,.92)");
      ctx.fillStyle = "#fff";
      ctx.font = "700 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.toast, W / 2, 639);
    }
    ctx.restore();
  }

  drawHome(ctx) {
    const shade = ctx.createLinearGradient(0, 330, 0, H);
    shade.addColorStop(0, "rgba(6,20,29,0)");
    shade.addColorStop(1, "rgba(6,20,29,.93)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    this.panel(ctx, 18, 18, 46, 40, 13, "rgba(16,39,50,.72)");
    ctx.fillStyle = "#fff";
    ctx.font = "900 21px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("叠", 41, 45);
    this.panel(ctx, 246, 18, 126, 40, 18, "rgba(16,39,50,.72)");
    ctx.font = "700 12px sans-serif";
    ctx.fillText(`螺母 ${this.bolts}  ·  ◆ ${this.coins}`, 309, 43);
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff";
    ctx.font = "900 43px sans-serif";
    ctx.fillText("叠上天", 24, 488);
    ctx.font = "600 14px sans-serif";
    ctx.fillText("抓住摆锤最低点，把城市一层层留在脚下。", 25, 515);
    ctx.fillStyle = "rgba(255,255,255,.62)";
    ctx.font = "700 11px sans-serif";
    ctx.fillText(`历史最高 ${this.bestClean} 层`, 25, 548);
    ctx.fillText(`当前塔吊 ${craneById(this.equippedCrane).name}`, 217, 548);
    this.button(ctx, 20, 581, 270, 58, "开始吊装", true);
    this.button(ctx, 299, 581, 71, 58, "工坊");
  }

  drawShop(ctx) {
    ctx.fillStyle = "#14262f";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.font = "900 22px sans-serif";
    ctx.fillText("‹  吊装工坊", 18, 38);
    ctx.textAlign = "right";
    ctx.font = "700 12px sans-serif";
    ctx.fillText(`螺母 ${this.bolts}   ◆ ${this.coins}`, 370, 37);
    TABS.forEach(([id, label], index) => {
      const x = 16 + index * 91;
      this.panel(ctx, x, 58, 84, 34, 17, this.tab === id ? "#f1f5f4" : "transparent");
      ctx.fillStyle = this.tab === id ? "#15262d" : "#8ea1a9";
      ctx.textAlign = "center";
      ctx.font = "800 12px sans-serif";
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
      ctx.font = "700 11px sans-serif";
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
    ctx.font = "800 9px sans-serif";
    ctx.fillText(item.rank || item.label || "吊钩币", x + 10, y + 104);
    ctx.fillStyle = "#fff";
    ctx.font = "800 14px sans-serif";
    ctx.fillText(item.name || `${item.coins} 吊钩币`, x + 10, y + 122);
    ctx.fillStyle = "#94a9b1";
    ctx.font = "600 9px sans-serif";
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
      if (art?.width) ctx.drawImage(art, 0, 90, 720, 360, x, y, width * 1.75, height * 1.75);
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
      ctx.font = "900 24px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("◆", x + width / 2, y + 42);
      ctx.font = "800 12px sans-serif";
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
    ctx.font = "900 20px sans-serif";
    ctx.fillText(this.result?.reason || "塔倒了", W / 2, 163);
    ctx.font = "900 48px sans-serif";
    ctx.fillText(`${this.result?.height || 0} 层`, W / 2, 225);
    ctx.fillStyle = "#667b84";
    ctx.font = "700 13px sans-serif";
    ctx.fillText(`到达${this.result?.zone || "工地"} · ${this.result?.score || 0} 分`, W / 2, 255);
    if (this.result?.canContinue) {
      this.button(ctx, 72, 304, 246, 52, "免费续吊一次", true);
    }
    this.button(ctx, 72, 372, 246, 48, "重新开始");
    this.button(ctx, 72, 435, 246, 48, "返回首页");
    ctx.fillStyle = "#87979e";
    ctx.font = "600 10px sans-serif";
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
    let remoteSpent = false;
    if (!owned) {
      if (item.currency === "nuts" && this.bestClean < item.unlock) {
        this.showToast(`历史最高到 ${item.unlock} 层后开放`);
        return;
      }
      if (item.currency === "coins" && this.platform.isWeChat) {
        const result = await this.platform.spendCoins(item.id);
        if (!result.success) {
          this.showToast(result.reason);
          return;
        }
        this.coins = Number(result.balance);
        remoteSpent = true;
      }
      if (!remoteSpent) {
        const balance = item.currency === "nuts" ? this.bolts : this.coins;
        if (balance < item.price) {
          this.showToast(item.currency === "nuts" ? "螺母不够" : "吊钩币不够");
          return;
        }
        if (item.currency === "nuts") this.bolts -= item.price;
        else this.coins -= item.price;
      }
      if (this.tab === "skins") this.ownedSkins.push(item.id);
      if (this.tab === "cranes") this.ownedCranes.push(item.id);
      if (this.tab === "backgrounds") this.ownedBackgrounds.push(item.id);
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

  async touch(x, y) {
    if (this.screen === "play") {
      if (this.game.state === "swing") this.game.drop();
      return;
    }
    if (this.screen === "home") {
      if (y >= 570 && x < 295) this.game.start();
      else if (y >= 570) {
        this.screen = "shop";
        this.game.render();
      }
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

export function touchPoint(event, systemInfo) {
  const touch = event.touches?.[0] || event.changedTouches?.[0];
  if (!touch) return null;
  const width = systemInfo.windowWidth || W;
  const height = systemInfo.windowHeight || H;
  return {
    x: touch.clientX * W / width,
    y: touch.clientY * H / height,
  };
}

export { backgroundById, craneById, skinById };
