import { StackGame } from "../src/game.js";
import { platform } from "../src/platform.js";
import { playLandingFeedback } from "./feedback-audio.js";
import {
  BACKGROUNDS,
  COIN_PACKS,
  CRANES,
  SKINS,
  backgroundById,
  craneById,
  skinById,
} from "../src/catalog.js";

const canvas = document.querySelector("#game");
const homePanel = document.querySelector("#home-panel");
const shopPanel = document.querySelector("#shop-panel");
const resultPanel = document.querySelector("#result-panel");
const gameHud = document.querySelector("#game-hud");
const dropButton = document.querySelector("#drop-button");
const continueButton = document.querySelector("#continue-button");
const assistButton = document.querySelector("#assist-button");
const bestHeight = document.querySelector("#best-height");

let bestClean = Number(platform.load("bestClean", 0));
let bestExplore = Number(platform.load("bestExplore", 0));
let bolts = Number(platform.load("bolts", 240));
let coins = Number(platform.load("coins", 0));
let equippedSkin = platform.load("equippedSkin", "wood");
let ownedSkins = platform.load("ownedSkins", ["wood"]);
let equippedCrane = platform.load("equippedCrane", "industrial");
let ownedCranes = platform.load("ownedCranes", ["industrial"]);
let equippedBackground = platform.load("equippedBackground", "daybreak");
let ownedBackgrounds = platform.load("ownedBackgrounds", ["daybreak"]);
let continueTickets = Number(platform.load("continueTickets", 0));
const isTestMode = ["127.0.0.1", "localhost"].includes(window.location.hostname);
if (isTestMode) {
  bolts = Math.max(bolts, 9999);
  coins = Math.max(coins, 9999);
  document.querySelector("#home-tip").textContent = "测试账户已发放虚拟货币 · 自动演示不记成绩";
}
if (!Array.isArray(ownedSkins)) ownedSkins = ["wood"];
if (!Array.isArray(ownedCranes)) ownedCranes = ["industrial"];
if (!Array.isArray(ownedBackgrounds)) ownedBackgrounds = ["daybreak"];
if (!BACKGROUNDS.some((item) => item.id === equippedBackground)) equippedBackground = "daybreak";
ownedBackgrounds = ownedBackgrounds.filter((id) => BACKGROUNDS.some((item) => item.id === id));
if (!ownedBackgrounds.includes("daybreak")) ownedBackgrounds.unshift("daybreak");
platform.save("equippedBackground", equippedBackground);
platform.save("ownedBackgrounds", ownedBackgrounds);

bestHeight.textContent = `${bestClean} 层`;
platform.login();

const game = new StackGame(canvas, {
  onStart() {
    homePanel.classList.add("hidden");
    shopPanel.classList.add("hidden");
    resultPanel.classList.add("hidden");
    gameHud.classList.remove("hidden");
  },
  onGameOver(result) {
    gameHud.classList.add("hidden");
    document.querySelector("#result-reason").textContent = result.reason;
    document.querySelector("#result-height").textContent = `${result.height} 层`;
    document.querySelector("#result-zone").textContent = `到达${result.zone} · ${result.score} 分`;
    document.querySelector("#result-score").textContent = result.score;
    continueButton.classList.toggle("hidden", !result.canContinue || result.demoMode);
    assistButton.classList.toggle("hidden", !result.canContinue || result.demoMode);
    assistButton.textContent = continueTickets > 0
      ? `使用好友续吊券（${continueTickets}）`
      : "请好友送续吊券";
    document.querySelector("#result-note").textContent = result.assisted
      ? "本局已经继续过一次，再来一局可以重新冲榜。"
      : "继续后仍可解锁风景，好友榜成绩停在当前层。";

    const earnedBolts = result.assisted || result.demoMode
      ? 0
      : Math.min(120, 12 + result.cleanHeight * 3 + Math.floor(result.score / 300) * 2);
    document.querySelector("#result-bolts").textContent = `+${earnedBolts}`;
    bolts += earnedBolts;
    if (!result.demoMode) {
      bestClean = Math.max(bestClean, result.cleanHeight);
      bestExplore = Math.max(bestExplore, result.height);
    }
    platform.save("bestClean", bestClean);
    platform.save("bestExplore", bestExplore);
    platform.save("bolts", bolts);
    if (!result.demoMode) platform.uploadScore(bestClean, bestExplore);
    bestHeight.textContent = `${bestClean} 层`;
    updateWallets();
    resultPanel.classList.remove("hidden");
  },
  onContinue() {
    resultPanel.classList.add("hidden");
    gameHud.classList.remove("hidden");
  },
  onFeedback(feedback) {
    playLandingFeedback(feedback);
  },
  onAssetsLoaded() {
    renderSkins();
    renderCranes();
    renderBackgrounds();
    updatePreview(skinById(equippedSkin));
  },
});

function updateWallets() {
  document.querySelector("#bolt-balance").textContent = bolts;
  document.querySelector("#coin-balance").textContent = coins;
  document.querySelector("#shop-coin-balance").textContent = coins;
  document.querySelector("#current-skin-name").textContent = skinById(equippedSkin).name;
  document.querySelector("#current-crane-name").textContent = craneById(equippedCrane).name;
}

function saveInventory() {
  platform.save("coins", coins);
  platform.save("equippedSkin", equippedSkin);
  platform.save("ownedSkins", ownedSkins);
  platform.save("equippedCrane", equippedCrane);
  platform.save("ownedCranes", ownedCranes);
  platform.save("equippedBackground", equippedBackground);
  platform.save("ownedBackgrounds", ownedBackgrounds);
  updateWallets();
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.add("hidden"), 1800);
}

function cargoArtworkUrl(index) {
  const names = [
    "wood", "neon", "rescue", "gold", "glass", "orbital",
    "mech", "quantum", "deepsea", "hazard", "lunar", "carbon",
  ];
  return `/art/cargo-${names[index]}.png`;
}

function craneArtworkUrl(index) {
  return `/art/crane-${["industrial", "blacksteel", "neon", "royal", "lunar", "skyhook", "solar", "orbital"][index]}.png`;
}

function backgroundArtworkUrl(index) {
  return `/art/background-${["daybreak", "sunset", "night", "aurora", "cyber"][index]}.jpg`;
}

function updatePreview(skin) {
  const preview = document.querySelector("#preview-box");
  const background = backgroundById(equippedBackground);
  preview.className = `preview-box shape-${skin.shape}`;
  preview.style.background = skin.fill;
  preview.style.backgroundImage = "";
  preview.style.backgroundSize = "";
  preview.style.backgroundPosition = "";
  if (Number.isInteger(skin.spriteIndex) && game.assets[`cargo${skin.spriteIndex}`]) {
    preview.style.backgroundImage = `url(${cargoArtworkUrl(skin.spriteIndex)})`;
    preview.style.backgroundSize = "contain";
    preview.style.backgroundPosition = "center";
  }
  preview.style.borderColor = skin.edge;
  document.querySelector("#preview-skin-name").textContent = skin.name;
  const crane = craneById(equippedCrane);
  document.querySelector(".preview-crane").style.background = `center / contain no-repeat url(${craneArtworkUrl(crane.spriteIndex)})`;
  document.querySelector("#shop-preview").style.background = `center / cover url(${backgroundArtworkUrl(background.spriteIndex)})`;
}

function priceText(item) {
  if (item.price === 0) return "免费";
  return item.currency === "nuts" ? `${item.price} 螺母` : `${item.price} ◆`;
}

function productStatus(item, owned, equipped) {
  if (owned) return equipped ? "使用中" : "已拥有";
  if (item.currency === "nuts" && !isTestMode && bestClean < item.unlock) return "未解锁";
  return priceText(item);
}

function unlockText(item, owned) {
  if (owned) return "已收入工坊";
  if (isTestMode && item.unlock > bestClean) return `测试账户已解锁 · ${priceText(item)}`;
  if (item.currency === "coins") return `吊钩币可立即购买 · ${priceText(item)}`;
  if (item.unlock > 0) return `历史最高到第 ${item.unlock} 层开放 · ${priceText(item)}`;
  return `可立即兑换 · ${priceText(item)}`;
}

function spendFor(item) {
  if (item.currency === "nuts" && !isTestMode && bestClean < item.unlock) {
    showToast(`还需把历史最高提升到 ${item.unlock} 层`);
    return false;
  }
  const balance = item.currency === "nuts" ? bolts : coins;
  if (balance < item.price) {
    showToast(item.currency === "nuts" ? `还差 ${item.price - balance} 个螺母` : "吊钩币不够，先去充值");
    if (item.currency !== "nuts") switchShopTab("coins");
    return false;
  }
  if (item.currency === "nuts") bolts -= item.price;
  else coins -= item.price;
  return true;
}

function renderSkins() {
  const grid = document.querySelector("#skin-grid");
  grid.replaceChildren(...SKINS.map((skin) => {
    const card = document.createElement("button");
    const owned = ownedSkins.includes(skin.id);
    const spriteStyle = Number.isInteger(skin.spriteIndex) && game.assets[`cargo${skin.spriteIndex}`]
      ? `background-image:url(${cargoArtworkUrl(skin.spriteIndex)});background-size:contain;background-position:center;background-repeat:no-repeat;border-color:transparent`
      : `--fill:${skin.fill};--edge:${skin.edge}`;
    card.className = `product-card${equippedSkin === skin.id ? " selected" : ""}`;
    card.innerHTML = `
      <div class="skin-swatch shape-${skin.shape}" style="${spriteStyle}"></div>
      <div class="product-meta">
        <div><span class="rank-line" data-rank="${skin.rank || ""}">${skin.rank || ""}</span><strong>${skin.name}</strong><span>${skin.tagline}</span><span class="unlock-line">${unlockText(skin, owned)}</span></div>
        <span class="price">${productStatus(skin, owned, equippedSkin === skin.id)}</span>
      </div>`;
    card.addEventListener("click", () => {
      updatePreview(skin);
      if (owned) {
        equippedSkin = skin.id;
        game.setSkin(skin.id);
        saveInventory();
        renderSkins();
        showToast(`已换上${skin.name}`);
        return;
      }
      if (!spendFor(skin)) return;
      ownedSkins = [...ownedSkins, skin.id];
      equippedSkin = skin.id;
      game.setSkin(skin.id);
      saveInventory();
      renderSkins();
      showToast(`已获得${skin.name}`);
    });
    return card;
  }));
}

function renderCranes() {
  const grid = document.querySelector("#crane-grid");
  grid.replaceChildren(...CRANES.map((crane) => {
    const card = document.createElement("button");
    const owned = ownedCranes.includes(crane.id);
    card.className = `product-card${equippedCrane === crane.id ? " selected" : ""}`;
    card.innerHTML = `
      <div class="crane-swatch artwork-swatch" style="background-image:url(${craneArtworkUrl(crane.spriteIndex)})"></div>
      <div class="product-meta">
        <div><span class="rank-line" data-rank="${crane.rank || ""}">${crane.rank || ""}</span><strong>${crane.name}</strong><span>${crane.tagline}</span><span class="unlock-line">${unlockText(crane, owned)}</span></div>
        <span class="price">${productStatus(crane, owned, equippedCrane === crane.id)}</span>
      </div>`;
    card.addEventListener("click", () => {
      document.querySelector(".preview-crane").style.background = `center / contain no-repeat url(${craneArtworkUrl(crane.spriteIndex)})`;
      document.querySelector("#preview-skin-name").textContent = crane.name;
      if (owned) {
        equippedCrane = crane.id;
        game.setCrane(crane.id);
        saveInventory();
        renderCranes();
        showToast(`已启用${crane.name}`);
        return;
      }
      if (!spendFor(crane)) return;
      ownedCranes = [...ownedCranes, crane.id];
      equippedCrane = crane.id;
      game.setCrane(crane.id);
      saveInventory();
      renderCranes();
      showToast(`已获得${crane.name}`);
    });
    return card;
  }));
}

function renderBackgrounds() {
  const grid = document.querySelector("#background-grid");
  grid.replaceChildren(...BACKGROUNDS.map((background) => {
    const card = document.createElement("button");
    const owned = ownedBackgrounds.includes(background.id);
    card.className = `product-card${equippedBackground === background.id ? " selected" : ""}`;
    card.innerHTML = `
      <div class="background-swatch artwork-swatch" style="background-image:url(${backgroundArtworkUrl(background.spriteIndex)})"></div>
      <div class="product-meta">
        <div><strong>${background.name}</strong><span>${background.tagline}</span><span class="unlock-line">${unlockText(background, owned)}</span></div>
        <span class="price">${productStatus(background, owned, equippedBackground === background.id)}</span>
      </div>`;
    card.addEventListener("click", () => {
      document.querySelector("#shop-preview").style.background = `center / cover url(${backgroundArtworkUrl(background.spriteIndex)})`;
      document.querySelector("#preview-skin-name").textContent = background.name;
      if (owned) {
        equippedBackground = background.id;
        game.setBackground(background.id);
        saveInventory();
        renderBackgrounds();
        showToast(`已启用${background.name}`);
        return;
      }
      if (!spendFor(background)) return;
      ownedBackgrounds = [...ownedBackgrounds, background.id];
      equippedBackground = background.id;
      game.setBackground(background.id);
      saveInventory();
      renderBackgrounds();
      showToast(`已获得${background.name}`);
    });
    return card;
  }));
}

function renderCoinPacks() {
  const grid = document.querySelector("#coin-grid");
  grid.replaceChildren(...COIN_PACKS.map((pack) => {
    const card = document.createElement("button");
    card.className = "coin-pack";
    card.innerHTML = `
      <span>◆ ${pack.coins}</span>
      <small>${pack.label}${pack.bonus ? ` · ${pack.bonus}` : ""}</small>
      <b>¥${pack.price}</b>`;
    card.addEventListener("click", async () => {
      card.disabled = true;
      card.querySelector("b").textContent = "处理中";
      const result = await platform.purchaseCoins(pack);
      card.disabled = false;
      card.querySelector("b").textContent = `¥${pack.price}`;
      if (!result.success) {
        showToast(result.reason);
        return;
      }
      coins += result.coins;
      saveInventory();
      renderSkins();
      renderCranes();
      renderBackgrounds();
      showToast(result.simulated ? `试玩到账 ${result.coins} 吊钩币` : `到账 ${result.coins} 吊钩币`);
    });
    return card;
  }));
}

function switchShopTab(tab) {
  document.querySelectorAll(".shop-tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  document.querySelector("#skin-grid").classList.toggle("hidden", tab !== "skins");
  document.querySelector("#crane-grid").classList.toggle("hidden", tab !== "cranes");
  document.querySelector("#background-grid").classList.toggle("hidden", tab !== "backgrounds");
  document.querySelector("#coin-grid").classList.toggle("hidden", tab !== "coins");
}

function openHome() {
  game.reset();
  game.state = "idle";
  gameHud.classList.add("hidden");
  resultPanel.classList.add("hidden");
  shopPanel.classList.add("hidden");
  homePanel.classList.remove("hidden");
  game.render();
}

document.querySelector("#start-button").addEventListener("click", () => game.start());
document.querySelector("#demo-button").addEventListener("click", () => game.startDemo());
document.querySelector("#retry-button").addEventListener("click", () => game.start());
document.querySelector("#result-home").addEventListener("click", openHome);
document.querySelector("#pause-home").addEventListener("click", openHome);
document.querySelector("#shop-button").addEventListener("click", () => {
  homePanel.classList.add("hidden");
  shopPanel.classList.remove("hidden");
  updatePreview(skinById(equippedSkin));
  renderSkins();
  renderCranes();
  renderBackgrounds();
});
document.querySelector("#shop-back").addEventListener("click", openHome);
document.querySelectorAll(".shop-tab").forEach((button) => {
  button.addEventListener("click", () => switchShopTab(button.dataset.tab));
});
dropButton.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
  game.drop();
});
continueButton.addEventListener("click", async () => {
  continueButton.disabled = true;
  const completed = await platform.rewardedVideo(import.meta.env.VITE_REWARDED_AD_ID);
  continueButton.disabled = false;
  if (completed) game.continueGame();
});
assistButton.addEventListener("click", async () => {
  if (continueTickets > 0) {
    continueTickets -= 1;
    platform.save("continueTickets", continueTickets);
    game.continueGame();
    return;
  }
  assistButton.disabled = true;
  assistButton.textContent = "正在邀请好友";
  const result = await platform.requestFriendAssist(game.height);
  assistButton.disabled = false;
  if (result.granted) {
    showToast(result.simulated ? "试玩：好友已送来续吊券" : "好友续吊券已到账");
    game.continueGame();
  } else if (result.pending) {
    assistButton.textContent = "等待好友打开";
    showToast("好友打开邀请后，续吊券会自动到账");
  } else {
    assistButton.textContent = "请好友送续吊券";
    showToast(result.reason);
  }
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" && game.state === "swing") {
    event.preventDefault();
    game.drop();
  }
});

renderCoinPacks();
updateWallets();
platform.completeAssistFromLaunch();
platform.claimFriendAssist().then((tickets) => {
  if (tickets <= 0) return;
  continueTickets += tickets;
  platform.save("continueTickets", continueTickets);
  showToast(`好友送来 ${tickets} 张续吊券`);
});
game.setSkin(equippedSkin);
game.setCrane(equippedCrane);
game.setBackground(equippedBackground);
if (isTestMode) window.stackGame = game;
game.render();
