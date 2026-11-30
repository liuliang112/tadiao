import { Buffer } from "node:buffer";
import sharp from "sharp";

const WIDTH = 1000;
const HEIGHT = 800;
const OUTPUT = "public/art/share-card.png";
// 动态分享卡用的无塔吊底图：微信端按玩家当前装备的塔吊实时合成。
const BASE_OUTPUT = "public/art/share-card-base.png";

// 背景：与游戏实机一致的日出天空。
const background = await sharp("public/art/background-daybreak.jpg")
  .resize(WIDTH, 1778, { fit: "cover", position: "attention" })
  .extract({ left: 0, top: 900, width: WIDTH, height: HEIGHT })
  .toBuffer();

// 静态默认卡用星云远征：紫色塔身在日出暖色背景下轮廓最清楚。动态卡按玩家装备替换。
const crane = await sharp("public/art/crane-nebula.png")
  .resize({ width: 430 })
  .png()
  .toBuffer();

// 货箱：与游戏截图同款（白色主体 + 太阳能板 + 蓝色指示灯）。
// 截图里箱宽约占画面 15%，横版 1000px 对应约 150px；两只箱严格等大。
const BOX_WIDTH = 150;
const hangingCargo = await sharp("public/art/cargo-lunar.png")
  .resize({ width: BOX_WIDTH })
  .png()
  .toBuffer();
const landedCargo = hangingCargo;

// 小车在吊臂上，吊绳斜向垂下（游戏里摆动松钩的瞬间）。
const rope = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect x="792" y="118" width="50" height="26" rx="7" fill="#ffc94d" stroke="#5b2a06" stroke-width="4"/>
  <circle cx="805" cy="146" r="5" fill="#6b3a08"/>
  <circle cx="829" cy="146" r="5" fill="#6b3a08"/>
  <line x1="817" y1="146" x2="887" y2="332" stroke="#3a2208" stroke-width="6" stroke-linecap="round"/>
  <line x1="815" y1="146" x2="885" y2="332" stroke="#ffd45c" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M877 332 Q887 352 897 332" fill="none" stroke="#ffc94d" stroke-width="6" stroke-linecap="round"/>
</svg>`);

// 轻遮罩：压暗左侧信息区，右侧保留天空通透感。
const backdrop = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#08121c" stop-opacity="0.66"/>
      <stop offset="0.55" stop-color="#101a22" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#101a22" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bottom" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.5" stop-color="#0d1620" stop-opacity="0"/>
      <stop offset="1" stop-color="#0d1620" stop-opacity="0.6"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#shade)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bottom)"/>
</svg>`);

// 成绩模块的画布契约。src/share-card.js 的动态叠加必须用同一组坐标。
const SCORE_PANEL = { x: 76, y: 380, w: 516, h: 116, radius: 20 };
const SCORE_DIVIDER_X = 376;
const SCORE_RIGHT_X = 398;

const foreground = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff5c2"/>
      <stop offset="0.48" stop-color="#ffc94d"/>
      <stop offset="1" stop-color="#ff8a2b"/>
    </linearGradient>
    <linearGradient id="pill" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffb02e"/>
      <stop offset="1" stop-color="#ff6b3d"/>
    </linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="9"/>
    </filter>
  </defs>

  <!-- 左侧信息卡：所有文案收在一个容器内，与场景分离 -->
  <rect x="44" y="56" width="580" height="688" rx="28" fill="#0d1822" fill-opacity="0.74" stroke="#ffc94d" stroke-opacity="0.45" stroke-width="2"/>

  <rect x="76" y="96" width="5" height="36" rx="2.5" fill="#ffc94d"/>
  <text x="94" y="124" font-family="PingFang SC, Heiti SC, sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="#ffd98a">休闲叠塔小游戏</text>

  <text x="74" y="216" font-family="PingFang SC, Heiti SC, sans-serif" font-size="80" font-weight="900" fill="#000000" opacity="0.5" filter="url(#soft)">塔吊叠叠乐</text>
  <text x="74" y="216" font-family="PingFang SC, Heiti SC, sans-serif" font-size="80" font-weight="900" fill="url(#gold)" stroke="#5b2a06" stroke-width="3" paint-order="stroke">塔吊叠叠乐</text>

  <text x="76" y="270" font-family="PingFang SC, Heiti SC, sans-serif" font-size="27" font-weight="700" fill="#fff1d6">看谁叠得又高又稳，来比一比</text>

  <rect x="76" y="298" width="250" height="54" rx="27" fill="url(#pill)"/>
  <text x="201" y="334" text-anchor="middle" font-family="PingFang SC, Heiti SC, sans-serif" font-size="27" font-weight="800" fill="#3a1a05">点击卡片立即开玩</text>

  <!-- 成绩模块：左侧大数字 + 右侧区域徽章，静态底图用占位符 -->
  <rect x="${SCORE_PANEL.x}" y="${SCORE_PANEL.y}" width="${SCORE_PANEL.w}" height="${SCORE_PANEL.h}" rx="${SCORE_PANEL.radius}" fill="#0a131a" fill-opacity="0.94" stroke="#ffc94d" stroke-width="2"/>
  <line x1="${SCORE_DIVIDER_X}" y1="404" x2="${SCORE_DIVIDER_X}" y2="474" stroke="#ffc94d" stroke-opacity="0.28" stroke-width="2"/>
  <text x="100" y="412" font-family="PingFang SC, Heiti SC, sans-serif" font-size="19" font-weight="700" fill="#9fb6c2">本局成绩</text>
  <text x="100" y="470" font-family="PingFang SC, Heiti SC, sans-serif" font-size="50" font-weight="800" fill="url(#gold)">— 层</text>
  <text x="${SCORE_RIGHT_X}" y="412" font-family="PingFang SC, Heiti SC, sans-serif" font-size="18" font-weight="700" fill="#9fb6c2">到达区域</text>
  <text x="${SCORE_RIGHT_X}" y="468" font-family="PingFang SC, Heiti SC, sans-serif" font-size="32" font-weight="700" fill="#ffe6a8">—</text>

  <text x="76" y="646" font-family="PingFang SC, Heiti SC, sans-serif" font-size="22" font-weight="600" fill="#ffe6a8" opacity="0.92">松钩看时机，叠得越高越稳</text>

  <!-- 场景落地感：地面平台 -->
  <rect x="760" y="664" width="240" height="10" rx="5" fill="#a88361" fill-opacity="0.75"/>

  <!-- 松钩方向：从悬空箱底指向落地箱 -->
  <path d="M887 476 L887 530" stroke="#ffe6a8" stroke-width="5" stroke-dasharray="9 9" stroke-linecap="round" opacity="0.92"/>
  <path d="M877 524 L887 538 L897 524 Z" fill="#ffe6a8" opacity="0.92"/>

  <!-- 悬空箱上的准星，呼应游戏里的落点判定 -->
  <g stroke="#fff3cf" stroke-width="3" opacity="0.9">
    <line x1="887" y1="392" x2="887" y2="422"/>
    <line x1="872" y1="407" x2="902" y2="407"/>
    <circle cx="887" cy="407" r="18" fill="none"/>
  </g>
</svg>`);

const layers = [
  { input: backdrop, left: 0, top: 0 },
  { input: rope, left: 0, top: 0 },
  { input: hangingCargo, left: 812, top: 350 },
  { input: landedCargo, left: 812, top: 548 },
  { input: foreground, left: 0, top: 0 },
];

// 无塔吊底图：动态分享按玩家当前装备叠加 crane-{id}.png，位置与静态卡一致。
await sharp(background)
  .composite(layers)
  .png({ compressionLevel: 9, palette: false })
  .toFile(BASE_OUTPUT);

await sharp(background)
  .composite([layers[0], { input: crane, left: 596, top: 36 }, ...layers.slice(1)])
  .png({ compressionLevel: 9, palette: false })
  .toFile(OUTPUT);

console.log(`分享卡片已生成：${OUTPUT} / ${BASE_OUTPUT}`);
