import { build } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import process from "node:process";
import sharp from "sharp";
import { BACKGROUNDS as BACKGROUND_CATALOG } from "../src/catalog.js";

const CARGO = [
  "wood", "neon", "rescue", "gold", "glass", "orbital",
  "mech", "quantum", "deepsea", "hazard", "lunar", "carbon", "frost",
];
const CRANES = ["industrial", "blacksteel", "neon", "royal", "lunar", "skyhook", "solar", "orbital"];
const BACKGROUNDS = BACKGROUND_CATALOG.map((item) => item.id);
const PLANETS = ["earth", "moon", "mars"];
const TRAFFIC = ["bird", "plane", "ufo", "lander"];

const outdir = "dist-wechat";
let appid = process.env.WECHAT_APP_ID || "";
if (!appid) {
  try {
    const previous = JSON.parse(await readFile(`${outdir}/project.config.json`, "utf8"));
    if (previous.appid && previous.appid !== "touristappid") appid = previous.appid;
  } catch {
    // 第一次构建还没有工程配置。
  }
}
if (!appid) appid = "touristappid";
await mkdir(`${outdir}/open-data`, { recursive: true });
await mkdir(`${outdir}/cloudfunctions`, { recursive: true });

await build({
  entryPoints: ["src/wechat-entry.js"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2018",
  outfile: `${outdir}/game.js`,
  minify: false,
  define: {
    "import.meta.env.VITE_REWARDED_AD_ID": "\"\"",
  },
});

await writeFile(
  `${outdir}/game.json`,
  JSON.stringify(
    {
      deviceOrientation: "portrait",
      showStatusBar: false,
      openDataContext: "open-data",
      networkTimeout: { request: 10000, connectSocket: 10000, uploadFile: 10000, downloadFile: 10000 },
    },
    null,
    2,
  ),
);

await writeFile(`${outdir}/project.config.json`, JSON.stringify({
  appid,
  projectname: "stack-to-the-sky",
  compileType: "game",
  cloudfunctionRoot: "cloudfunctions/",
  setting: { es6: true, minified: false, urlCheck: false },
}, null, 2));

await cp("wechat/open-data/index.js", `${outdir}/open-data/index.js`);
await cp("cloudfunctions", `${outdir}/cloudfunctions`, { recursive: true });
await mkdir(`${outdir}/audio`, { recursive: true });
await cp("public/audio/bgm.m4a", `${outdir}/audio/bgm.m4a`);
await packArtwork(outdir);
console.log(`微信小游戏构建完成：${outdir}`);

async function packArtwork(root) {
  const art = `${root}/art`;
  await rm(art, { recursive: true, force: true });
  await mkdir(art, { recursive: true });
  await Promise.all([
    ...CARGO.map((name) => sharp(`public/art/cargo-${name}.png`)
      .resize({ width: 256, height: 192, fit: "inside" })
      .png({ compressionLevel: 9, palette: false })
      .toFile(`${art}/cargo-${name}.png`)),
    ...CRANES.map((name) => sharp(`public/art/crane-${name}.png`)
      .resize({ width: 540, withoutEnlargement: true })
      .png({ compressionLevel: 9, palette: false })
      .toFile(`${art}/crane-${name}.png`)),
    ...BACKGROUNDS.map((name) => sharp(`public/art/background-${name}.jpg`)
      .resize({ width: 540, withoutEnlargement: true })
      .jpeg({ quality: 64, mozjpeg: true })
      .toFile(`${art}/background-${name}.jpg`)),
    ...PLANETS.map((name) => sharp(`public/art/planet-${name}.jpg`)
      .resize({ width: 420, withoutEnlargement: true })
      .jpeg({ quality: 70, mozjpeg: true })
      .toFile(`${art}/planet-${name}.jpg`)),
    ...TRAFFIC.map((name) => sharp(`public/art/traffic-${name}.png`)
      .resize({ width: 256, height: 256, fit: "inside", withoutEnlargement: true })
      .png({ compressionLevel: 9, palette: false })
      .toFile(`${art}/traffic-${name}.png`)),
  ]);
}
