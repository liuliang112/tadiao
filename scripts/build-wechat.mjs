import { build } from "esbuild";
import { cp, mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import process from "node:process";
import sharp from "sharp";
import { BACKGROUNDS as BG_CATALOG, CARGO_SPRITE_NAMES, CRANE_CATALOG } from "../src/catalog.js";

const CARGO = CARGO_SPRITE_NAMES;
// 素材名同样从目录派生：art 字段处理「展示 id 与文件名不同」的塔吊，避免打包时漏图。
const CRANE_SPRITES = CRANE_CATALOG.map((item) => item.art || item.id);
if (CRANE_SPRITES.length !== CRANE_CATALOG.length) {
  throw new Error(`塔吊素材数量(${CRANE_SPRITES.length})与目录(${CRANE_CATALOG.length})不一致`);
}
const BG_LIST = BG_CATALOG.map((item) => item.id);
const PLANETS = ["earth", "moon", "mars"];
const TRAFFIC = ["bird", "plane", "ufo", "lander"];

const outdir = "dist-wechat";
let previousConfig = {};
try {
  previousConfig = JSON.parse(await readFile(`${outdir}/project.config.json`, "utf8"));
} catch {
  // 第一次构建还没有工程配置。
}
let appid = process.env.WECHAT_APP_ID || "";
if (!appid && previousConfig.appid && previousConfig.appid !== "touristappid") {
  appid = previousConfig.appid;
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

// 上传包只保留运行必需文件：即使开发者工具误把仓库根目录当项目打开，
// 也把文档、测试、截图、源码与构建脚本排除在上传之外。
const PACK_IGNORE = [
  { type: "file", value: "project.private.config.json" },
  { type: "file", value: "申诉材料-塔吊叠叠乐.txt" },
  { type: "file", value: "小程序项目档案.md" },
  { type: "file", value: "README.md" },
  // 云函数只走「云端部署」，运行时通过 wx.cloud.callFunction 调用，代码不需要进小游戏包；
  // 目录本身保留（cloudfunctionRoot 仍指向它），开发者工具里照旧可单独上传部署。
  { type: "folder", value: "cloudfunctions" },
  { type: "folder", value: "qa" },
  { type: "folder", value: "screenshots" },
  { type: "folder", value: "tests" },
  { type: "folder", value: "scripts" },
  { type: "folder", value: "src" },
  { type: "folder", value: "public" },
  { type: "folder", value: "node_modules" },
  // 公共能力子模块源码已在构建期打进 dist-wechat/game.js，源码目录不随包上传。
  { type: "folder", value: "vendor" },
  { type: "folder", value: "dist" },
  { type: "folder", value: "dist-preview" },
];

await writeFile(`${outdir}/project.config.json`, JSON.stringify({
  ...previousConfig,
  appid,
  projectname: "stack-to-the-sky",
  compileType: "game",
  cloudfunctionRoot: "cloudfunctions/",
  setting: { ...previousConfig.setting, es6: true, minified: false, urlCheck: false },
  packOptions: {
    ...previousConfig.packOptions,
    ignore: PACK_IGNORE,
  },
}, null, 2));

await cp("wechat/open-data/index.js", `${outdir}/open-data/index.js`);
await cp("cloudfunctions", `${outdir}/cloudfunctions`, { recursive: true });
await mkdir(`${outdir}/audio`, { recursive: true });
await cp("public/audio/bgm.m4a", `${outdir}/audio/bgm.m4a`);
await packArtwork(outdir);
console.log(`微信小游戏构建完成：${outdir}`);

async function packArtwork(root) {
  const art = `${root}/art`;
  await mkdir(art, { recursive: true });
  // 只清掉本构建不再使用的旧素材，不整目录删除：避免每次构建都批量重建全部文件。
  const expected = new Set([
    "share-card.png",
    "share-card-base.png",
    ...CARGO.map((name) => `cargo-${name}.png`),
    "cargo-carbon-effect.png",
    ...CRANE_SPRITES.map((name) => `crane-${name}.png`),
    ...BG_LIST.map((name) => `background-${name}.jpg`),
    ...PLANETS.map((name) => `planet-${name}.jpg`),
    ...TRAFFIC.map((name) => `traffic-${name}.png`),
    "phoenix-sprite.png",
    "phoenix-blaze-sprite.png",
    "ice-phoenix-sprite.png",
    "ice-phoenix-grand-sprite.png",
    "phoenix-grand-sprite.png",
    "ufo-aliens-sprite.png",
    "ice-phoenix-up-sprite.png",
    "ice-phoenix-down-sprite.png",
  ]);
  for (const file of await readdir(art)) {
    if (!expected.has(file)) await unlink(`${art}/${file}`);
  }
  // 分享卡片单独压缩：原图 1000x800 真彩 PNG 约 640KB，微信主包按 4MB 封顶，
  // 缩放 + 调色板量化后约 110KB，肉眼几乎无差别，却直接省下半兆空间。
  await Promise.all(["share-card.png", "share-card-base.png"].map((name) =>
    sharp(`public/art/${name}`)
      .resize({ width: 700, withoutEnlargement: true })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/${name}`)));
  await Promise.all([
    ...CARGO.map((name) => sharp(`public/art/cargo-${name}.png`)
      .resize({ width: 256, height: 192, fit: "inside" })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/cargo-${name}.png`)),
    sharp("public/art/cargo-carbon-effect.png")
      .resize({ width: 256, height: 192, fit: "inside" })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/cargo-carbon-effect.png`),
    ...CRANE_SPRITES.map((name) => sharp(`public/art/crane-${name}.png`)
      .resize({ width: 540, withoutEnlargement: true })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/crane-${name}.png`)),
    ...BG_LIST.map((name) => sharp(`public/art/background-${name}.jpg`)
      .resize({ width: 540, withoutEnlargement: true })
      .jpeg({ quality: 64, mozjpeg: true })
      .toFile(`${art}/background-${name}.jpg`)),
    ...PLANETS.map((name) => sharp(`public/art/planet-${name}.jpg`)
      .resize({ width: 420, withoutEnlargement: true })
      .jpeg({ quality: 70, mozjpeg: true })
      .toFile(`${art}/planet-${name}.jpg`)),
    ...TRAFFIC.map((name) => sharp(`public/art/traffic-${name}.png`)
      .resize({ width: 256, height: 256, fit: "inside", withoutEnlargement: true })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/traffic-${name}.png`)),
    sharp("public/art/phoenix-sprite.png")
      .resize({ width: 256, height: 256, fit: "inside", withoutEnlargement: true })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/phoenix-sprite.png`),
    sharp("public/art/phoenix-blaze-sprite.png")
      .resize({ width: 320, height: 320, fit: "inside", withoutEnlargement: true })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/phoenix-blaze-sprite.png`),
    sharp("public/art/ice-phoenix-sprite.png")
      .resize({ width: 320, height: 320, fit: "inside", withoutEnlargement: true })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/ice-phoenix-sprite.png`),
    sharp("public/art/ice-phoenix-grand-sprite.png")
      .resize({ width: 320, height: 320, fit: "inside", withoutEnlargement: true })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/ice-phoenix-grand-sprite.png`),
    sharp("public/art/phoenix-grand-sprite.png")
      .resize({ width: 320, height: 320, fit: "inside", withoutEnlargement: true })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/phoenix-grand-sprite.png`),
    sharp("public/art/ufo-aliens-sprite.png")
      .resize({ width: 480, height: 320, fit: "inside", withoutEnlargement: true })
      .png({ palette: true, quality: 96, effort: 10 })
      .toFile(`${art}/ufo-aliens-sprite.png`),
    ...["ice-phoenix-up-sprite.png", "ice-phoenix-down-sprite.png"].map((name) =>
      sharp(`public/art/${name}`)
        .resize({ width: 320, height: 320, fit: "inside", withoutEnlargement: true })
        .png({ palette: true, quality: 96, effort: 10 })
        .toFile(`${art}/${name}`)),
  ]);
}
