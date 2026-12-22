import { Buffer } from "node:buffer";
import { access, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { generateTierCranes } from "./generate-cranes.mjs";
import { generateSignatureCranes } from "./generate-signature-cranes.mjs";

const sourceRoot = "/Users/liuliang/.cursor/projects/Users-liuliang-game/assets";
const outputRoot = path.resolve("public/art");

const transparentAssets = [
  ["chinese-imperial-dragon.jpg", "chinese-imperial-dragon.png"],
  ["chinese-mythic-animals.jpg", "chinese-mythic-animals.png"],
  ["premium-cargo-skins.jpg", "premium-cargo-skins.png"],
  ["imperial-dragon-crane.jpg", "imperial-dragon-crane.png"],
];

await mkdir(outputRoot, { recursive: true });

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function removeDarkBackground(source, output) {
  const { data, info } = await sharp(path.join(sourceRoot, source))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const max = Math.max(data[i], data[i + 1], data[i + 2]);
    const min = Math.min(data[i], data[i + 1], data[i + 2]);
    if (max < 42 && max - min < 18) data[i + 3] = Math.max(0, (max - 18) * 10);
  }
  await sharp(data, { raw: info }).png().toFile(path.join(outputRoot, output));
}

for (const [source, output] of transparentAssets) {
  const { data, info } = await sharp(path.join(sourceRoot, source))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const neutral = Math.max(r, g, b) - Math.min(r, g, b);
    if (neutral < 19 && Math.min(r, g, b) > 170) data[i + 3] = 0;
  }
  await sharp(data, { raw: info }).png().toFile(path.join(outputRoot, output));
}

// 烈焰凤凰命中素材：从用户给的参考图去掉浅色底和顶部独立准星，保留原画火羽层次。
{
  const { data, info } = await sharp("src/assets/phoenix-reference.png")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    if (min > 210 && max - min < 45) data[i + 3] = 0;
    else if (min > 188 && max - min < 70) data[i + 3] = Math.max(0, Math.min(255, Math.round((225 - min) * 7)));
    // 参考图顶部有一个独立红色准星，不属于凤凰本体，直接透明掉。
    if (Math.floor(i / 4 / info.width) < 100) data[i + 3] = 0;
  }
  await sharp(data, { raw: info })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize({ width: 256, height: 256, fit: "inside", withoutEnlargement: true })
    .png()
    .toFile(path.join(outputRoot, "phoenix-sprite.png"));
}

// 冰凤凰虚影素材：用户参考图重绘稿。背景是浅白渐变，采用「从画面边缘 flood fill」
// 只清除与边缘连通的浅色背景，保留羽毛内部的高光雪花，最后裁到实际 bbox。
{
  const { data, info } = await sharp("src/assets/ice-phoenix-reference.png")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const isBackground = (pixel) => {
    const r = data[pixel];
    const g = data[pixel + 1];
    const b = data[pixel + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    return min > 212 && max - min < 38;
  };
  const visited = new Uint8Array(width * height);
  const queue = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p] || !isBackground(p * 4)) return;
    visited[p] = 1;
    queue.push(p);
  };
  for (let x = 0; x < width; x += 1) { push(x, 0); push(x, height - 1); }
  for (let y = 0; y < height; y += 1) { push(0, y); push(width - 1, y); }
  for (let head = 0; head < queue.length; head += 1) {
    const p = queue[head];
    const x = p % width;
    const y = Math.floor(p / width);
    data[p * 4 + 3] = 0;
    push(x - 1, y); push(x + 1, y); push(x, y - 1); push(x, y + 1);
  }
  await sharp(data, { raw: info })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize({ width: 384, height: 384, fit: "inside", withoutEnlargement: true })
    .png()
    .toFile(path.join(outputRoot, "ice-phoenix-sprite.png"));
}

// 冰凤凰扇翅动画帧：基于同一张冰凤凰重绘的上振翅 / 下振翅姿态。
// 源图已去白底，这里只统一裁边与尺寸，保证三帧循环时不会跳位。
for (const [source, name] of [
  ["ice-phoenix-up.png", "ice-phoenix-up-sprite.png"],
  ["ice-phoenix-down.png", "ice-phoenix-down-sprite.png"],
]) {
  await sharp(path.join("src", "assets", source))
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize({ width: 384, height: 384, fit: "inside", withoutEnlargement: true })
    .png()
    .toFile(path.join(outputRoot, name));
}

const cargoNames = ["dragon-relic", "reactor", "jade-palace", "orbital-pod"];
for (let index = 0; index < cargoNames.length; index += 1) {
  await sharp(path.join(outputRoot, "premium-cargo-skins.png"))
    .extract({
      left: (index % 2) * 400,
      top: Math.floor(index / 2) * 400,
      width: 400,
      height: 400,
    })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(outputRoot, `${cargoNames[index]}.png`));
}

await removeDarkBackground("modern-cargo-skins.jpg", "modern-cargo-skins.png");
const modernCargoNames = [
  "cargo-wood", "cargo-neon", "cargo-rescue", "cargo-gold",
  "cargo-glass", "cargo-orbital", "cargo-mech", "cargo-quantum",
  "cargo-deepsea", "cargo-hazard", "cargo-lunar", "cargo-carbon",
];
for (let index = 0; index < modernCargoNames.length; index += 1) {
  if (await exists(path.join(outputRoot, `${modernCargoNames[index]}.png`))) continue;
  await sharp(path.join(outputRoot, "modern-cargo-skins.png"))
    .extract({
      left: (index % 4) * 256 + 18,
      top: Math.floor(index / 4) * 256 + 8,
      width: 220,
      height: 240,
    })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(outputRoot, `${modernCargoNames[index]}.png`));
}
for (const name of ["rescue", "gold", "mech", "quantum", "lunar", "carbon"]) {
  if (await exists(path.join(outputRoot, `cargo-${name}.png`))) continue;
  const temporary = `cargo-${name}-source.png`;
  await removeDarkBackground(`cargo-${name}-full.jpg`, temporary);
  await sharp(path.join(outputRoot, temporary))
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(outputRoot, `cargo-${name}.png`));
  await rm(path.join(outputRoot, temporary));
}

// 碳纤维量子箱的动态光环只存在于游戏循环里，工坊/成就静态卡片看不到。
// 这里把同一套椭圆光环＋核心烘焙成专用预览图，两端静态卡片直接引用，保证可见且一致。
{
  const input = path.join(outputRoot, "cargo-carbon.png");
  const { width, height } = await sharp(input).metadata();
  const sx = width / 76;
  const sy = height / 76;
  const cx = width / 2;
  const cy = height / 2;
  const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <radialGradient id="core"><stop offset="0" stop-color="#fffaff" stop-opacity=".95"/><stop offset="1" stop-color="#be8cff" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="${cx}" cy="${cy}" rx="${(15 * sx).toFixed(1)}" ry="${(8.5 * sy).toFixed(1)}" fill="none" stroke="#ceaaff" stroke-opacity=".92" stroke-width="${(2.2 * Math.min(sx, sy)).toFixed(1)}"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${(10 * sx).toFixed(1)}" ry="${(10 * sy).toFixed(1)}" fill="url(#core)"/>
  </svg>`);
  await sharp(input)
    .composite([{ input: overlay, blend: "screen" }])
    .png()
    .toFile(path.join(outputRoot, "cargo-carbon-effect.png"));
}

await generateTierCranes(outputRoot);
// 现用 11 套签名塔吊是独立结构，必须在通用塔臂流程之后生成，避免被通用塔臂覆盖。
await generateSignatureCranes(outputRoot);

const backgroundNames = ["daybreak", "sunset", "night", "aurora", "cyber"];
for (let index = 0; index < backgroundNames.length; index += 1) {
  if (await exists(path.join(outputRoot, `background-${backgroundNames[index]}.jpg`))) continue;
  await sharp(path.join(sourceRoot, "modern-backgrounds.jpg"))
    .extract({
      left: (index % 4) * 256,
      top: Math.floor(index / 4) * 288,
      width: 256,
      height: 288,
    })
    .resize(780, 1386, { fit: "cover" })
    .jpeg({ quality: 88 })
    .toFile(path.join(outputRoot, `background-${backgroundNames[index]}.jpg`));
}

console.log("美术资产已处理到 public/art");
