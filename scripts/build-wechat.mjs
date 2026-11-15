import { build } from "esbuild";
import { cp, mkdir, writeFile } from "node:fs/promises";
import process from "node:process";

const outdir = "dist-wechat";
const appid = process.env.WECHAT_APP_ID || "touristappid";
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
await cp("public/art", `${outdir}/art`, { recursive: true });
console.log(`微信小游戏构建完成：${outdir}`);
