import { StackGame } from "../src/game.js";
import { platform } from "../src/platform.js";
import {
  playDrop,
  playGameOver,
  playLandingFeedback,
  primeAudio,
  setMusicEnabled,
  setSfxEnabled,
  startMusic,
} from "../src/audio.js";
import {
  BACKGROUNDS,
  CRANES,
  SKINS,
  backgroundById,
  craneById,
  skinById,
} from "../src/catalog.js";

const canvas = document.querySelector("#game");
const homePanel = document.querySelector("#home-panel");
const rankPanel = document.querySelector("#rank-panel");
const settingsPanel = document.querySelector("#settings-panel");
const shopPanel = document.querySelector("#shop-panel");
const resultPanel = document.querySelector("#result-panel");
const gameHud = document.querySelector("#game-hud");
const dropButton = document.querySelector("#drop-button");
const continueButton = document.querySelector("#continue-button");
const bestHeight = document.querySelector("#best-height");

let bestClean = Number(platform.load("bestClean", 0));
let bestExplore = Number(platform.load("bestExplore", 0));
let bolts = Number(platform.load("bolts", 100));
let coins = Number(platform.load("coins", 0));
let equippedSkin = platform.load("equippedSkin", "wood");
let ownedSkins = platform.load("ownedSkins", ["wood"]);
let equippedCrane = platform.load("equippedCrane", "industrial");
let ownedCranes = platform.load("ownedCranes", ["industrial"]);
let equippedBackground = platform.load("equippedBackground", "daybreak");
let ownedBackgrounds = platform.load("ownedBackgrounds", ["daybreak"]);
const isTestMode = ["127.0.0.1", "localhost"].includes(window.location.hostname);
let lastResult = { height: 0, zone: "工地" };
let sfxOn = platform.load("sfxOn", true) !== false;
let musicOn = platform.load("musicOn", true) !== false;
setSfxEnabled(sfxOn);
setMusicEnabled(musicOn);
if (platform.load("economy") !== "nuts-v2") {
  ownedSkins = ["wood"];
  ownedCranes = ["industrial"];
  ownedBackgrounds = ["daybreak"];
  equippedSkin = "wood";
  equippedCrane = "industrial";
  equippedBackground = "daybreak";
  if (bolts >= 9999) bolts = 240;
  platform.save("economy", "nuts-v2");
  platform.save("bolts", bolts);
  platform.save("ownedSkins", ownedSkins);
  platform.save("ownedCranes", ownedCranes);
  platform.save("ownedBackgrounds", ownedBackgrounds);
  platform.save("equippedSkin", equippedSkin);
  platform.save("equippedCrane", equippedCrane);
  platform.save("equippedBackground", equippedBackground);
}
if (!Array.isArray(ownedSkins)) ownedSkins = ["wood"];
if (!Array.isArray(ownedCranes)) ownedCranes = ["industrial"];
if (!Array.isArray(ownedBackgrounds)) ownedBackgrounds = ["daybreak"];
if (!BACKGROUNDS.some((item) => item.id === equippedBackground)) equippedBackground = "daybreak";
ownedBackgrounds = ownedBackgrounds.filter((id) => BACKGROUNDS.some((item) => item.id === id));
if (!ownedBackgrounds.includes("daybreak")) ownedBackgrounds.unshift("daybreak");
if (platform.isDeveloperPreview()) {
  bestClean = Math.max(bestClean, 999);
  bestExplore = Math.max(bestExplore, 999);
  bolts = Math.max(bolts, 99999);
  ownedSkins = SKINS.map((item) => item.id);
  ownedCranes = CRANES.map((item) => item.id);
  ownedBackgrounds = BACKGROUNDS.map((item) => item.id);
  platform.save("bestClean", bestClean);
  platform.save("bestExplore", bestExplore);
  platform.save("bolts", bolts);
  platform.save("ownedSkins", ownedSkins);
  platform.save("ownedCranes", ownedCranes);
  platform.save("ownedBackgrounds", ownedBackgrounds);
}
platform.save("equippedBackground", equippedBackground);
platform.save("ownedBackgrounds", ownedBackgrounds);

bestHeight.textContent = `${bestClean} 层`;
platform.login();
primeAudio();

const game = new StackGame(canvas, {
  onStart() {
    homePanel.classList.add("hidden");
    shopPanel.classList.add("hidden");
    settingsPanel.classList.add("hidden");
    rankPanel.classList.add("hidden");
    resultPanel.classList.add("hidden");
    gameHud.classList.remove("hidden");
  },
  onGameOver(result) {
    lastResult = result;
    gameHud.classList.add("hidden");
    document.querySelector("#result-reason").textContent = result.reason;
    document.querySelector("#result-height").textContent = `${result.height} 层`;
    document.querySelector("#result-zone").textContent = `到达${result.zone}`;
    playGameOver();
    document.querySelector("#result-score").textContent = result.score;
    continueButton.classList.toggle("hidden", !result.canContinue || result.demoMode);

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
  onDrop() {
    playDrop();
  },
  onFeedback(feedback) {
    startMusic();
    playLandingFeedback(feedback);
  },
  onAssetsLoaded() {
    renderSkins();
    renderCranes();
    renderBackgrounds();
    updatePreview();
  },
});

function updateWallets() {
  document.querySelector("#bolt-balance").textContent = bolts;
  document.querySelector("#shop-bolt-balance").textContent = bolts;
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
  return `/art/crane-${["industrial", "blacksteel", "neon", "royal", "lunar", "skyhook", "solar", "orbital"][index]}.png?v=tier5`;
}

function backgroundArtworkUrl(index) {
  const background = BACKGROUNDS.find((item) => item.spriteIndex === index) || BACKGROUNDS[0];
  return `/art/background-${background.id}.jpg`;
}

const PREVIEW_ART_TOP = 115;
const PREVIEW_HANG_X = 662;
const PREVIEW_JIB_UNDER = { skyhook: 236 };

function renderPreviewRig(height, crane) {
  const rig = document.querySelector("#preview-rig");
  const edge = crane.edge || "#26343a";
  const fill = crane.fill || "#e6b83f";
  const accent = crane.accent || "#ffc857";
  const hookY = Math.max(28, height - 22);
  rig.innerHTML = `
    <svg width="32" height="${height}" viewBox="0 0 32 ${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="0" width="30" height="5" rx="1.2" fill="${edge}"/>
      <circle cx="8" cy="2.6" r="2.1" fill="${fill}" stroke="${edge}" stroke-width="0.7"/>
      <circle cx="24" cy="2.6" r="2.1" fill="${fill}" stroke="${edge}" stroke-width="0.7"/>
      <rect x="14.3" y="5" width="3.4" height="7" fill="${edge}"/>
      <circle cx="16" cy="13" r="4.4" fill="${edge}"/>
      <circle cx="16" cy="13" r="1.7" fill="${accent}"/>
      <line x1="14.5" y1="17" x2="14.5" y2="${hookY}" stroke="${edge}" stroke-width="1.45" stroke-linecap="round"/>
      <line x1="17.5" y1="17" x2="17.5" y2="${hookY}" stroke="${edge}" stroke-width="1.45" stroke-linecap="round"/>
      <line x1="16" y1="17" x2="16" y2="${hookY}" stroke="rgba(255,255,255,.5)" stroke-width="0.55"/>
      <rect x="9.5" y="${hookY - 1}" width="13" height="7" rx="1.3" fill="${fill}" stroke="${edge}" stroke-width="1"/>
      <circle cx="16" cy="${hookY + 2.4}" r="1.5" fill="${accent}"/>
      <path d="M16 ${hookY + 6} v4.5 a5.2 5.2 0 0 1 -8.6 3.6" fill="none" stroke="${edge}" stroke-width="2.15" stroke-linecap="round"/>
    </svg>`;
}

function layoutPreview(crane) {
  const scene = document.querySelector("#shop-preview");
  const art = document.querySelector(".preview-crane");
  const rig = document.querySelector("#preview-rig");
  const stack = document.querySelector(".preview-stack");
  const under = PREVIEW_JIB_UNDER[crane.id] || 216;
  const width = scene.clientWidth;
  if (!width) return;
  const scale = Math.min(width / 720, 68 / (under - PREVIEW_ART_TOP));
  const top = 78 - under * scale;
  let left = width - 46 - PREVIEW_HANG_X * scale;
  if (left < -6) left = -6;
  art.style.top = `${top}px`;
  art.style.left = `${left}px`;
  art.style.width = `${720 * scale}px`;
  art.style.height = `${1280 * scale}px`;
  const hangX = left + PREVIEW_HANG_X * scale;
  const underY = top + under * scale;
  const stackLeft = Math.max(8, Math.min(hangX - stack.offsetWidth / 2, width - stack.offsetWidth - 8));
  stack.style.left = `${stackLeft}px`;
  stack.style.right = "auto";
  const rigHeight = Math.max(46, stack.offsetTop - underY + 16);
  rig.style.top = `${underY - 2}px`;
  rig.style.left = `${stackLeft + stack.offsetWidth / 2 - 16}px`;
  rig.style.height = `${rigHeight}px`;
  renderPreviewRig(rigHeight, crane);
}

function updatePreview(options = {}) {
  const skin = options.skin || skinById(equippedSkin);
  const crane = options.crane || craneById(equippedCrane);
  const background = options.background || backgroundById(equippedBackground);
  const scene = document.querySelector("#shop-preview");
  scene.style.backgroundImage = `url(${backgroundArtworkUrl(background.spriteIndex)})`;
  scene.style.backgroundSize = "cover";
  scene.style.backgroundPosition = "center";
  const craneArt = document.querySelector(".preview-crane");
  craneArt.style.backgroundImage = `url(${craneArtworkUrl(crane.spriteIndex)})`;
  const cargo = Number.isInteger(skin.spriteIndex) ? `url(${cargoArtworkUrl(skin.spriteIndex)})` : "none";
  document.querySelectorAll(".preview-box").forEach((box) => {
    box.style.backgroundColor = skin.fill;
    box.style.backgroundImage = cargo;
  });
  document.querySelector("#preview-skin-name").textContent = options.label || skin.name;
  layoutPreview(crane);
}

function priceText(item) {
  if (item.price === 0) return "免费";
  return `${item.price} 螺母`;
}

function productStatus(item, owned, equipped) {
  if (owned) return equipped ? "使用中" : "已拥有";
  return priceText(item);
}

function unlockText(item, owned) {
  if (owned) return "已拥有";
  if (item.price === 0) return "免费";
  if (item.unlock > 0) return `${item.unlock} 层解锁 · ${item.price} 螺母`;
  return `${item.price} 螺母`;
}

function spendFor(item) {
  if (bestClean < item.unlock) {
    showToast(`到 ${item.unlock} 层才能换`);
    return false;
  }
  if (bolts < item.price) {
    showToast(`还差 ${item.price - bolts} 个螺母`);
    return false;
  }
  bolts -= item.price;
  platform.save("bolts", bolts);
  return true;
}

let pendingExchange = null;

function askExchange(item, apply) {
  if (bestClean < item.unlock) {
    showToast(`到 ${item.unlock} 层才能换`);
    return;
  }
  if (bolts < item.price) {
    showToast(`还差 ${item.price - bolts} 个螺母`);
    return;
  }
  pendingExchange = { item, apply };
  document.querySelector("#exchange-name").textContent = item.name;
  document.querySelector("#exchange-detail").textContent = `花费 ${item.price} 螺母。当前 ${bolts}，兑换后还剩 ${bolts - item.price}。`;
  document.querySelector("#exchange-dialog").classList.remove("hidden");
}

function closeExchange() {
  pendingExchange = null;
  document.querySelector("#exchange-dialog").classList.add("hidden");
}

function confirmExchange() {
  const pending = pendingExchange;
  if (!pending || !spendFor(pending.item)) {
    closeExchange();
    return;
  }
  closeExchange();
  pending.apply();
}

function renderSkins() {
  const grid = document.querySelector("#skin-grid");
  grid.replaceChildren(...SKINS.map((skin) => {
    const card = document.createElement("button");
    const owned = ownedSkins.includes(skin.id);
    const spriteStyle = Number.isInteger(skin.spriteIndex) && game.assets[`cargo${skin.spriteIndex}`]
      ? `background-image:url(${cargoArtworkUrl(skin.spriteIndex)});background-position:center;background-repeat:no-repeat;border-color:transparent`
      : `--fill:${skin.fill};--edge:${skin.edge}`;
    card.className = `product-card${equippedSkin === skin.id ? " selected" : ""}`;
    card.innerHTML = `
      <div class="skin-swatch shape-${skin.shape}" style="${spriteStyle}"></div>
      <div class="product-meta">
        <div><span class="rank-line" data-rank="${skin.rank || ""}">${skin.rank || ""}</span><strong>${skin.name}</strong><span>${skin.tagline}</span><span class="unlock-line">${unlockText(skin, owned)}</span></div>
        <span class="price">${productStatus(skin, owned, equippedSkin === skin.id)}</span>
      </div>`;
    card.addEventListener("click", () => {
      updatePreview({ skin });
      if (owned) {
        equippedSkin = skin.id;
        game.setSkin(skin.id);
        saveInventory();
        renderSkins();
        showToast(`已换上${skin.name}`);
        return;
      }
      askExchange(skin, () => {
        ownedSkins = [...ownedSkins, skin.id];
        equippedSkin = skin.id;
        game.setSkin(skin.id);
        saveInventory();
        renderSkins();
        showToast(`已获得${skin.name}`);
      });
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
      updatePreview({ crane, label: crane.name });
      if (owned) {
        equippedCrane = crane.id;
        game.setCrane(crane.id);
        saveInventory();
        renderCranes();
        showToast(`已启用${crane.name}`);
        return;
      }
      askExchange(crane, () => {
        ownedCranes = [...ownedCranes, crane.id];
        equippedCrane = crane.id;
        game.setCrane(crane.id);
        saveInventory();
        renderCranes();
        showToast(`已获得${crane.name}`);
      });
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
      updatePreview({ background, label: background.name });
      if (owned) {
        equippedBackground = background.id;
        game.setBackground(background.id);
        saveInventory();
        renderBackgrounds();
        showToast(`已启用${background.name}`);
        return;
      }
      askExchange(background, () => {
        ownedBackgrounds = [...ownedBackgrounds, background.id];
        equippedBackground = background.id;
        game.setBackground(background.id);
        saveInventory();
        renderBackgrounds();
        showToast(`已获得${background.name}`);
      });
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
  closeExchange();
  game.reset();
  game.state = "idle";
  gameHud.classList.add("hidden");
  resultPanel.classList.add("hidden");
  shopPanel.classList.add("hidden");
  rankPanel.classList.add("hidden");
  settingsPanel.classList.add("hidden");
  homePanel.classList.remove("hidden");
  game.render();
}

document.querySelector("#start-button").addEventListener("click", () => {
  startMusic();
  game.start();
});
document.querySelector("#retry-button").addEventListener("click", () => {
  startMusic();
  game.start();
});
document.querySelector("#share-button").addEventListener("click", async () => {
  const text = `我在塔吊叠叠乐叠到了${lastResult.height || 0}层，到${lastResult.zone || "工地"}了，来比比`;
  try {
    if (navigator.share) {
      await navigator.share({ title: "塔吊叠叠乐", text });
      return;
    }
  } catch (error) {
    if (error?.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast("已复制战绩，可以发给好友");
  } catch {
    showToast(text);
  }
});
document.querySelector("#result-home").addEventListener("click", openHome);
document.querySelector("#pause-home").addEventListener("click", openHome);
function openRank() {
  const list = document.querySelector("#rank-list");
  list.replaceChildren();
  const row = document.createElement("li");
  row.innerHTML = `<span class="place">1</span><span>我</span><span>${bestClean} 层</span>`;
  list.append(row);
  homePanel.classList.add("hidden");
  rankPanel.classList.remove("hidden");
}

function paintToggle(button, on) {
  button.classList.toggle("off", !on);
  button.setAttribute("aria-pressed", on ? "true" : "false");
}

function openSettings() {
  paintToggle(document.querySelector("#sfx-toggle"), sfxOn);
  paintToggle(document.querySelector("#music-toggle"), musicOn);
  homePanel.classList.add("hidden");
  settingsPanel.classList.remove("hidden");
}

document.querySelector("#rank-button").addEventListener("click", openRank);
document.querySelector("#rank-back").addEventListener("click", openHome);
document.querySelector("#settings-button").addEventListener("click", openSettings);
document.querySelector("#settings-back").addEventListener("click", openHome);
document.querySelector("#sfx-toggle").addEventListener("click", () => {
  sfxOn = !sfxOn;
  setSfxEnabled(sfxOn);
  platform.save("sfxOn", sfxOn);
  paintToggle(document.querySelector("#sfx-toggle"), sfxOn);
});
document.querySelector("#music-toggle").addEventListener("click", () => {
  musicOn = !musicOn;
  setMusicEnabled(musicOn);
  platform.save("musicOn", musicOn);
  paintToggle(document.querySelector("#music-toggle"), musicOn);
  if (musicOn) startMusic();
});
document.querySelector("#shop-button").addEventListener("click", () => {
  homePanel.classList.add("hidden");
  shopPanel.classList.remove("hidden");
  updatePreview();
  renderSkins();
  renderCranes();
  renderBackgrounds();
});
document.querySelector("#shop-back").addEventListener("click", openHome);
window.addEventListener("resize", () => {
  game.resize();
  game.render();
  if (!shopPanel.classList.contains("hidden")) updatePreview();
});
document.querySelector("#exchange-cancel").addEventListener("click", closeExchange);
document.querySelector("#exchange-confirm").addEventListener("click", confirmExchange);
document.querySelector("#exchange-dialog").addEventListener("click", (event) => {
  if (event.target.id === "exchange-dialog") closeExchange();
});
document.querySelectorAll(".shop-tab").forEach((button) => {
  button.addEventListener("click", () => switchShopTab(button.dataset.tab));
});
dropButton.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
  game.drop();
});
continueButton.addEventListener("click", () => {
  game.continueGame();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" && game.state === "swing") {
    event.preventDefault();
    game.drop();
  }
});

updateWallets();
game.setSkin(equippedSkin);
game.setCrane(equippedCrane);
game.setBackground(equippedBackground);
if (isTestMode) window.stackGame = game;
game.render();
