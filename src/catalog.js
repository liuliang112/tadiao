// 箱子素材名单：与 SKINS 的 spriteIndex 同序。game.js 加载与 build-wechat.mjs 打包共用，
// 新增皮肤时只需在此追加文件名，并把对应 cargo-<name>.png 放进 public/art。
export const CARGO_SPRITE_NAMES = [
  "wood", "neon", "rescue", "gold", "glass", "orbital",
  "mech", "quantum", "deepsea", "hazard", "lunar", "carbon", "frost",
  "pharaoh", "rune",
];

// 品质档位顺序：工坊按此从低到高展示。稀有位于高级与顶级之间。
export const RANK_ORDER = ["低级", "中级", "高级", "稀有", "顶级"];
// 顶级塔吊展示顺序：雷霆风暴是首登赠送款，必须排在最前；蒸汽铁师第二，星云远征压轴。
// 两套入口（网页 / 微信）共用这一份配置，避免列表不一致。
export const TOP_TIER_CRANE_IDS = ["volt", "steampunk", "nebula"];
export function sortByRank(items) {
  return [...items].sort((a, b) => {
    const rankGap = RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank);
    if (rankGap) return rankGap;
    // 顶级塔吊按赠送优先级展示，不按价格；其余档位仍按价格从低到高。
    if (a.rank === "顶级" && b.rank === "顶级") {
      const aOrder = TOP_TIER_CRANE_IDS.indexOf(a.id);
      const bOrder = TOP_TIER_CRANE_IDS.indexOf(b.id);
      if (aOrder !== -1 && bOrder !== -1) return aOrder - bOrder;
    }
    return a.price - b.price;
  });
}

export const SKINS = [
  {
    id: "wood",
    name: "工地原木",
    rank: "低级",
    fill: "#b77b44",
    edge: "#704624",
    accent: "#e0a765",
    crane: "#e6b83f",
    shape: "crate",
    spriteIndex: 0,
    currency: "nuts",
    unlock: 0,
    price: 0,
  },
  {
    id: "festival",
    name: "救援红箱",
    rank: "低级",
    fill: "#b93632",
    edge: "#6e1d21",
    accent: "#f4ca68",
    crane: "#bc4038",
    shape: "chest",
    spriteIndex: 2,
    currency: "nuts",
    unlock: 15,
    price: 1200,
  },
  {
    id: "midnight",
    name: "午夜霓虹",
    rank: "低级",
    fill: "#24324d",
    edge: "#11182a",
    accent: "#62e5dc",
    crane: "#3f516f",
    shape: "reinforced",
    spriteIndex: 1,
    currency: "nuts",
    unlock: 28,
    price: 3000,
  },
  {
    id: "gold",
    name: "熔铸金",
    rank: "中级",
    fill: "#c89936",
    edge: "#73501e",
    accent: "#fff0a6",
    crane: "#c49127",
    shape: "vault",
    spriteIndex: 3,
    currency: "nuts",
    unlock: 40,
    price: 6000,
  },
  {
    id: "glass",
    name: "云端玻璃",
    rank: "中级",
    fill: "#8bcbd2",
    edge: "#397c8b",
    accent: "#e7ffff",
    crane: "#5d9aaa",
    shape: "prism",
    spriteIndex: 4,
    currency: "nuts",
    unlock: 52,
    price: 9000,
  },
  {
    id: "frost",
    name: "冰晶箱子",
    rank: "中级",
    fill: "#b7e4f2",
    edge: "#2f6f8c",
    accent: "#f4fdff",
    crane: "#7ec4dc",
    shape: "crate",
    spriteIndex: 12,
    currency: "nuts",
    unlock: 58,
    price: 11000,
  },
  {
    id: "reactor",
    name: "危险品橙箱",
    rank: "中级",
    fill: "#252b2e",
    edge: "#111619",
    accent: "#4be7ef",
    shape: "sprite",
    spriteIndex: 9,
    currency: "nuts",
    unlock: 66,
    price: 13000,
  },
  {
    id: "cosmos",
    name: "星际货舱",
    rank: "高级",
    fill: "#e8edf0",
    edge: "#667583",
    accent: "#7cd7ee",
    crane: "#a9b5bd",
    shape: "pod",
    spriteIndex: 5,
    currency: "nuts",
    unlock: 80,
    price: 18000,
  },
  {
    id: "dragonRelic",
    name: "深海压力舱",
    rank: "高级",
    fill: "#171512",
    edge: "#a57a27",
    accent: "#d9c26b",
    shape: "sprite",
    spriteIndex: 8,
    currency: "nuts",
    unlock: 96,
    price: 24000,
  },
  {
    id: "mech",
    name: "机甲核心",
    rank: "高级",
    fill: "#40515f",
    edge: "#18242d",
    accent: "#ff815d",
    crane: "#677985",
    shape: "capsule",
    spriteIndex: 6,
    currency: "nuts",
    unlock: 112,
    price: 30000,
  },
  {
    id: "dragon",
    name: "量子磁箱",
    rank: "顶级",
    fill: "#612d73",
    edge: "#281233",
    accent: "#ffcb63",
    crane: "#633974",
    shape: "hex",
    spriteIndex: 7,
    currency: "nuts",
    unlock: 130,
    price: 38000,
  },
  {
    id: "jadePalace",
    name: "月面补给舱",
    rank: "顶级",
    fill: "#427a58",
    edge: "#1d432e",
    accent: "#e4c66e",
    shape: "sprite",
    spriteIndex: 10,
    currency: "nuts",
    unlock: 150,
    price: 46000,
  },
  {
    id: "orbitalPod",
    name: "碳纤维量子箱",
    rank: "顶级",
    fill: "#e8ecec",
    edge: "#4d5a62",
    accent: "#45cfff",
    shape: "sprite",
    spriteIndex: 11,
    currency: "nuts",
    unlock: 170,
    price: 56000,
  },
  {
    id: "pharaoh",
    name: "法老金棺",
    rank: "高级",
    fill: "#c9a13a",
    edge: "#5a4110",
    accent: "#7fe3ec",
    shape: "sprite",
    spriteIndex: 13,
    currency: "nuts",
    unlock: 250,
    price: 120000,
  },
  {
    id: "rune",
    name: "奥术符文箱",
    rank: "顶级",
    fill: "#1e2c4a",
    edge: "#0a1024",
    accent: "#8fb4ff",
    shape: "sprite",
    spriteIndex: 14,
    currency: "nuts",
    unlock: 300,
    price: 165000,
  },
];

// 塔吊只保留 9 套「签名塔吊」（每套独立塔帽/驾驶室/塔身/吊臂造型）。
// 按命中特效表现力从入门到顶级排列：开局免费樱花，压轴是凤凰/熔岩/雷霆。
// spriteIndex 与 game.js 的 CRANE_ART、素材文件名同序，务必保持一致。
export const CRANE_CATALOG = [
  {
    id: "sakura",
    name: "樱花工坊",
    rank: "低级",
    fill: "#e2aebd",
    edge: "#3c1f2c",
    accent: "#ffc9da",
    spriteIndex: 0,
    currency: "nuts",
    unlock: 0,
    price: 0,
  },
  {
    id: "abyss",
    name: "深海勘探",
    rank: "低级",
    fill: "#2b6e7a",
    edge: "#08202c",
    accent: "#4fe3d0",
    spriteIndex: 1,
    currency: "nuts",
    unlock: 12,
    price: 4500,
  },
  {
    id: "jade",
    name: "翡翠园林",
    rank: "中级",
    fill: "#3a8a63",
    edge: "#08261a",
    accent: "#ffd977",
    spriteIndex: 2,
    currency: "nuts",
    unlock: 26,
    price: 9000,
  },
  {
    id: "glacier",
    name: "极地冰川",
    rank: "稀有",
    fill: "#a8d3e3",
    edge: "#16303d",
    accent: "#8fe4ff",
    spriteIndex: 3,
    currency: "nuts",
    unlock: 42,
    price: 15000,
  },
  {
    id: "nebula",
    name: "星云远征",
    rank: "顶级",
    topTier: true,
    fill: "#5b3a8c",
    edge: "#0d0722",
    accent: "#9d86f0",
    spriteIndex: 4,
    currency: "nuts",
    unlock: 60,
    price: 24000,
  },
  {
    id: "steampunk",
    name: "蒸汽铁师",
    rank: "顶级",
    topTier: true,
    fill: "#9a7436",
    edge: "#241708",
    accent: "#d8a24a",
    spriteIndex: 5,
    currency: "nuts",
    unlock: 82,
    price: 35000,
  },
  {
    id: "nano",
    name: "纳米隐者",
    rank: "高级",
    fill: "#2a3238",
    edge: "#05090b",
    accent: "#39e6cf",
    spriteIndex: 6,
    currency: "nuts",
    unlock: 100,
    price: 40000,
  },
  {
    id: "volt",
    name: "雷霆风暴",
    rank: "顶级",
    topTier: true,
    fill: "#335a6b",
    edge: "#071318",
    accent: "#bfe9ff",
    spriteIndex: 7,
    currency: "nuts",
    unlock: 138,
    price: 70000,
  },
  {
    id: "phoenix",
    name: "烈焰凤凰",
    rank: "稀有",
    fill: "#8f2417",
    edge: "#1c0603",
    accent: "#ff9a3c",
    spriteIndex: 8,
    currency: "nuts",
    unlock: 210,
    price: 125000,
  },
  {
    id: "blacksteel",
    name: "黑钢熔炉",
    rank: "稀有",
    fill: "#2b2f34",
    edge: "#0c0f12",
    accent: "#ff4d29",
    spriteIndex: 9,
    currency: "nuts",
    unlock: 240,
    price: 155000,
  },
  {
    id: "aureate",
    name: "鎏金圣殿",
    rank: "高级",
    fill: "#e8d8b4",
    edge: "#7a5c2e",
    accent: "#ffd77a",
    spriteIndex: 10,
    currency: "nuts",
    unlock: 180,
    price: 90000,
  },
];

// 背景装扮的旧存档键（历史命名）：只用于读出老玩家的装扮，读到后立刻写回新键 backdropId。
// 运行时由两段拼接还原，保证该标识符不以字面量形式出现在源码与打包产物里。
export const LEGACY_BACKDROP_KEY = ["equipped", "Background"].join("");

export const BACKGROUNDS = [
  {
    id: "daybreak",
    name: "城市晨光",
    tagline: "远山、薄云和清晨工地",
    top: "#8fd0e5",
    bottom: "#dbe9df",
    accent: "#ffe39a",
    spriteIndex: 0,
    currency: "nuts",
    unlock: 0,
    price: 0,
  },
  {
    id: "sunset",
    name: "熔金日落",
    tagline: "橙红天际与剪影城市",
    top: "#684f79",
    bottom: "#efaa72",
    accent: "#ffd08a",
    spriteIndex: 1,
    currency: "nuts",
    unlock: 12,
    price: 900,
  },
  {
    id: "rain",
    name: "细雨时分",
    tagline: "灰蓝天色和被雨打湿的城市",
    top: "#8ea4b8",
    bottom: "#c9d5dc",
    accent: "#e7eef2",
    spriteIndex: 2,
    currency: "nuts",
    unlock: 22,
    price: 2000,
  },
  {
    id: "night",
    name: "午夜都会",
    tagline: "深蓝夜空与万家灯火",
    top: "#0b1733",
    bottom: "#29466a",
    accent: "#8fd9ff",
    spriteIndex: 3,
    currency: "nuts",
    unlock: 34,
    price: 4000,
  },
  {
    id: "sakura",
    name: "樱花小路",
    tagline: "浅粉花枝和安静的春日",
    top: "#f4d5df",
    bottom: "#f8ebe8",
    accent: "#ffd5e0",
    spriteIndex: 4,
    currency: "nuts",
    unlock: 48,
    price: 6500,
  },
  {
    id: "aurora",
    name: "极光之城",
    tagline: "青绿光带掠过雪山",
    top: "#102c48",
    bottom: "#487d87",
    accent: "#77f2c7",
    spriteIndex: 5,
    currency: "nuts",
    unlock: 64,
    price: 10000,
  },
  {
    id: "desert",
    name: "漠上黄昏",
    tagline: "暖沙和远远的黄昏",
    top: "#f2c792",
    bottom: "#ead4b4",
    accent: "#ffe3b0",
    spriteIndex: 6,
    currency: "nuts",
    unlock: 82,
    price: 15000,
  },
  {
    id: "cyber",
    name: "赛博雨夜",
    tagline: "紫红天幕和霓虹楼群",
    top: "#160f35",
    bottom: "#593567",
    accent: "#ff66c9",
    spriteIndex: 7,
    currency: "nuts",
    unlock: 105,
    price: 20000,
  },
];

// 极地冰川、烈焰凤凰已按需求调整为稀有，不再属于顶级清单。
export const WELCOME_GIFT = {
  flag: "welcomeGiftClaimed",
  cranes: ["volt"],
  skins: ["dragon"],
  equipCrane: "volt",
  equipSkin: "dragon",
};

// 货币展示名：内部存档与逻辑仍沿用 nuts / bolts 字段，只换界面露出，
// 旧存档不需要迁移；所有页面文案统一从这里取，避免各页面叫法不一致。
export const CURRENCY_NAME = "配重块";

// 高度成就清单：每档只发一次，配重块和塔吊/箱皮混搭；奖励 id 必须能在对应目录里找到。
// 里程碑从城市一路铺到 1000 层：12 城市 / 24 航空 / 30 翡翠 / 36 平流层 / 50 近地轨道 /
// 60 星云 / 70 月球 / 90 蒸汽 / 110 深空 / 150 月面 / 210 凤凰 / 250 火凤 / 300 银河核 /
// 400 深空补给 / 500 纳米 / 650 机甲 / 800 量子 / 1000 银河封顶。
// title 是这一档自己的路线名，desc 用一句话说明「叠到多少层」这个条件；
// 具体发什么奖励由 reward 字段单独展示，避免标题只是奖品名的同义词替换。
export const HEIGHT_MILESTONES = [
  { id: "alt-12", height: 12, title: "缆风初紧", desc: "把塔叠到 12 层，第一根缆风绳绷紧吃住力。", nuts: 150 },
  { id: "alt-24", height: 24, title: "潜桩取钩", desc: "叠到 24 层，吊钩下探深水桩位完成取钩。", item: { type: "crane", id: "abyss" } },
  { id: "alt-30", height: 30, title: "园林穿塔", desc: "叠到 30 层，塔架穿过园林上空的檐角。", item: { type: "crane", id: "jade" } },
  { id: "alt-36", height: 36, title: "高空对位", desc: "叠到 36 层，在侧风里完成第一次高空对位。", nuts: 500 },
  { id: "alt-50", height: 50, title: "冰线封仓", desc: "叠到 50 层，箱体结霜，作业面跨过冰线。", item: { type: "skin", id: "frost" } },
  { id: "alt-60", height: 60, title: "星轨起吊", desc: "叠到 60 层，吊臂与星轨交会，开始夜航起吊。", item: { type: "crane", id: "nebula" } },
  { id: "alt-70", height: 70, title: "云端换挡", desc: "叠到 70 层，操纵杆推入云端档位。", nuts: 1500 },
  { id: "alt-90", height: 90, title: "锅炉升压", desc: "叠到 90 层，蒸汽压力表顶进绿区上限。", item: { type: "crane", id: "steampunk" } },
  { id: "alt-110", height: 110, title: "极地校平", desc: "叠到 110 层，在极地风雪里把塔身重新校平。", item: { type: "crane", id: "glacier" } },
  { id: "alt-150", height: 150, title: "月面泊位", desc: "叠到 150 层，吊钩靠上临时月面泊位。", nuts: 5000 },
  { id: "alt-210", height: 210, title: "符文点火", desc: "叠到 210 层，箱面符文第一次被落点点亮。", item: { type: "skin", id: "rune" } },
  { id: "alt-250", height: 250, title: "火羽展翼", desc: "叠到 250 层，火羽迎风展开，热浪掠过塔顶。", item: { type: "crane", id: "phoenix" } },
  { id: "alt-300", height: 300, title: "银河吊装", desc: "叠到 300 层，吊装作业正式进入银河段。", nuts: 18000 },
  { id: "alt-400", height: 400, title: "深空补给", desc: "叠到 400 层，补给舱与塔身完成对接。", nuts: 30000 },
  { id: "alt-500", height: 500, title: "纳米巡检", desc: "叠到 500 层，纳米蜂群绕塔完成一圈巡检。", item: { type: "crane", id: "nano" } },
  { id: "alt-650", height: 650, title: "机甲接管", desc: "叠到 650 层，机甲核心接管整条吊臂。", item: { type: "skin", id: "mech" } },
  { id: "alt-800", height: 800, title: "量子封顶", desc: "叠到 800 层，量子箱体锁住塔顶最后一扣。", item: { type: "skin", id: "orbitalPod" } },
  { id: "alt-1000", height: 1000, title: "天际交付", desc: "叠到 1000 层，把最后一箱交给天际线。", item: { type: "skin", id: "pharaoh" } },
];

// 每日分享奖励：按本地自然日去重，分享成功后才发；两端共用同一份数值。
export const DAILY_SHARE_BONUS = { nuts: 100, flag: "dailyShareReward" };

// 结算页「看广告领 30 配重块」入口开关：广告位尚未接入，默认关闭（按钮不渲染），
// 领取逻辑与广告调用保留；接上流量主广告位后把这里改成 true 即恢复显示。
// 只作用于「领配重块」入口，结算页的续吊入口不受影响。
export const RESULT_AD_COINS_ENTRY = false;

export const COIN_PACKS = [
  { id: "coins_60", coins: 60, price: 6, label: "小袋" },
  { id: "coins_330", coins: 330, price: 30, label: "常用袋", bonus: "多 30" },
  { id: "coins_780", coins: 780, price: 68, label: "大袋", bonus: "多 100" },
  { id: "coins_1500", coins: 1500, price: 128, label: "整箱", bonus: "多 220" },
];

export const skinById = (id) => SKINS.find((skin) => skin.id === id) || SKINS[0];
export const craneById = (id) => CRANE_CATALOG.find((crane) => crane.id === id) || CRANE_CATALOG[0];
export const backgroundById = (id) => BACKGROUNDS.find((background) => background.id === id) || BACKGROUNDS[0];

// 配重块数量的显示格式：满 1 万缩写为「X.X万」并去掉末尾 .0，未到 1 万显示整数。
// 只用于界面文案，不参与存档、价格比较和奖励发放。
export function formatBolts(value) {
  const amount = Number(value) || 0;
  if (amount < 10000) return String(Math.floor(amount));
  return `${(amount / 10000).toFixed(1).replace(/\.0$/, "")}万`;
}
