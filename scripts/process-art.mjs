import { access, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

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

await removeDarkBackground("modern-crane-skins.jpg", "modern-crane-skins.png");
const craneNames = ["industrial", "blacksteel", "neon", "royal", "lunar", "skyhook", "solar", "orbital"];
for (let index = 0; index < craneNames.length; index += 1) {
  await sharp(path.join(outputRoot, "modern-crane-skins.png"))
    .extract({
      left: (index % 4) * 256,
      top: Math.floor(index / 4) * 288,
      width: 256,
      height: 288,
    })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(outputRoot, `crane-${craneNames[index]}.png`));
}
for (const name of craneNames) {
  const temporary = `crane-${name}-source.png`;
  await removeDarkBackground(`crane-${name}-full.jpg`, temporary);
  await sharp(path.join(outputRoot, temporary))
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(outputRoot, `crane-${name}.png`));
  await rm(path.join(outputRoot, temporary));
}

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
