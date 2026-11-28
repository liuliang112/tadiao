import { Buffer } from "node:buffer";
import nodePath from "node:path";
import sharp from "sharp";

// 11 套签名塔吊：每套独立骨架，不共用吊臂/塔帽/驾驶室模板。
// 坐标契约：720x1280 源图，塔身 x=149，吊臂中心 y=186，吊臂右端 x=700，驾驶室窗口覆盖 [220,285]。
// 画面只保留「塔帽 → 吊臂 → 驾驶室 → 塔身」四段；塔身从塔帽底部贯穿到底。
// 绘制语言统一走「细描边 + 渐变立体 + 高光/阴影 + 留白 + 铆钉小件」，靠骨架和主题区分，不靠换色。
// 蒸汽炮口固定在源图 (280,112)，旋转炮管由游戏层绘制，这里只画炮座与炮口。

const W = 720;
const H = 1280;

const T = {
  sakura: {
    metal: "#dfaebc", light: "#f9e2e9", dark: "#a96a83", edge: "#6d4052",
    accent: "#e8849f", accent2: "#fff6f9", glass: "#fdeaf1", wood: "#a06a7d",
  },
  abyss: {
    metal: "#2f9c98", light: "#8ae6dd", dark: "#16616a", edge: "#0b3d47",
    accent: "#67e3d8", accent2: "#e2fffb", glass: "#a9ece8", pipe: "#246d76",
  },
  jade: {
    metal: "#47a976", light: "#a5e4b9", dark: "#247055", edge: "#174c3a",
    accent: "#8ee0a6", accent2: "#fff6cc", glass: "#e0f6e9", tile: "#338966",
  },
  glacier: {
    metal: "#93c8e2", light: "#f6feff", dark: "#46809f", edge: "#173d56",
    accent: "#d8f6ff", accent2: "#a9e2f5", glass: "#c9eefb", deep: "#2c6488", frost: "#ffffff",
  },
  nebula: {
    metal: "#7a5bab", light: "#cbb0ee", dark: "#432f6b", edge: "#2a1d4a",
    accent: "#b98cff", accent2: "#9deaff", glass: "#c9b6ee", panel: "#33245c",
  },
  steampunk: {
    metal: "#d3a24e", light: "#f6dca1", dark: "#8a5c23", edge: "#4a3418",
    accent: "#f0c874", accent2: "#fff3d0", glass: "#c2ded8", iron: "#6b5335",
  },
  nano: {
    metal: "#395b66", light: "#7fa6b0", dark: "#1d3a45", edge: "#122832",
    accent: "#67e2dc", accent2: "#d9fffb", glass: "#527d88", steel: "#274752",
  },
  volt: {
    metal: "#4f8196", light: "#a8dce8", dark: "#2b5c6e", edge: "#183845",
    accent: "#a9f0ff", accent2: "#bff3ff", glass: "#d3f4ff", steel: "#356b7d",
  },
  phoenix: {
    metal: "#d4563a", light: "#ffbc86", dark: "#8f3128", edge: "#421616",
    accent: "#ffcc55", accent2: "#fff1be", glass: "#ffdcc4", ember: "#e8622c", jewel: "#39b3c4",
  },
  blacksteel: {
    metal: "#3c4a58", light: "#7d90a0", dark: "#1c2731", edge: "#101820",
    accent: "#e84838", accent2: "#ffc0b3", glass: "#5e7987", plate: "#2a3644",
  },
  aureate: {
    metal: "#ddc99d", light: "#f8edcf", dark: "#a1854d", edge: "#4a3818",
    accent: "#ffdc84", accent2: "#fff8e2", glass: "#9db9c0", white: "#faf2dc",
  },
};

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll('"', "&quot;");
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");

// 渐变：body 竖向金属光泽、bodyH 横向、glass 玻璃反光、shine 顶部高光。
function defs(t) {
  return `
    <defs>
      <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${esc(t.light)}"/>
        <stop offset=".45" stop-color="${esc(t.metal)}"/>
        <stop offset="1" stop-color="${esc(t.dark)}"/>
      </linearGradient>
      <linearGradient id="bodyH" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${esc(t.light)}"/>
        <stop offset=".5" stop-color="${esc(t.metal)}"/>
        <stop offset="1" stop-color="${esc(t.dark)}"/>
      </linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${esc(t.accent2 || t.light)}"/>
        <stop offset=".42" stop-color="${esc(t.glass || t.light)}"/>
        <stop offset="1" stop-color="${esc(t.dark)}"/>
      </linearGradient>
      <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".5"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
    </defs>`;
}

function poly(points, fill, edge, w = 3, extra = "") {
  return `<polygon points="${points}" fill="${fill}" stroke="${edge}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
}
function path(d, fill, edge, w = 3, extra = "") {
  return `<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
}
function circle(cx, cy, r, fill, edge, sw = 3, extra = "") {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${edge}" stroke-width="${sw}" ${extra}/>`;
}
function line(x1, y1, x2, y2, stroke, sw = 3, extra = "") {
  return `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" ${extra}/>`;
}
function panel(x, y, w, h, rx, fill, edge, sw = 3, extra = "") {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${edge}" stroke-width="${sw}" ${extra}/>`;
}
// 铆钉：小圆点 + 一圈暗边，精致小件
function rivet(x, y, edge, r = 3, fill = "#ffffff") {
  return circle(x, y, r, fill, edge, 1.4);
}
// 高光细线
function hi(x1, y1, x2, y2, w = 2, op = ".6") {
  return `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="#fff" stroke-opacity="${op}" stroke-width="${w}" stroke-linecap="round"/>`;
}
function hexPoints(cx, cy, r) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");
}

// 樱花花冠：五片顶端带凹口的花瓣 + 花蕊，作为樱花工坊塔帽顶饰，替代旧的小尖顶。
function sakuraCrest(cx, cy, t) {
  const petal = "M0 5 C-13-5 -21-20 -12-29 Q-6-33 0-25 Q6-33 12-29 C21-20 13-5 0 5Z";
  const inner = "M0 1 C-8-5 -13-15 -7-22 Q0-26 0-19 Q7-26 7-22 C13-15 8-5 0 1Z";
  return `
    ${times(5, (i) => `<g transform="translate(${cx} ${cy}) rotate(${i * 72})">
      ${path(petal, "url(#body)", t.edge, 2.2)}
      ${path(inner, t.accent, "none", 0, 'opacity=".55"')}
    </g>`)}
    ${circle(cx, cy, 7, t.accent, t.edge, 1.8)}
    ${times(6, (i) => {
      const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      const ex = cx + Math.cos(a) * 13;
      const ey = cy + Math.sin(a) * 13;
      return `${line(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3, ex, ey, t.edge, 1.3)}`
        + `${circle(ex, ey, 2, t.accent2, t.edge, 0.9)}`;
    })}`;
}

// 樱花工坊：竹木双弦桁架 + 梅花节点 + 樱花飞檐塔帽 + 木质悬窗舱。
function sakura(t) {
  const mast = `
    ${panel(150, 150, 56, 1110, 6, "url(#bodyH)", t.edge, 3.5)}
    ${line(160, 158, 160, 1252, t.light, 2.5, 'opacity=".7"')}
    ${times(16, (i) => {
      const y = 168 + i * 69;
      return `${panel(146, y, 64, 12, 3, "url(#body)", t.edge, 2.4)}
              ${hi(150, y + 2, 206, y + 2, 1.4, ".5")}
              ${rivet(152, y + 6, t.edge, 2.4, t.accent2)}${rivet(204, y + 6, t.edge, 2.4, t.accent2)}`;
    })}`;
  const boom = `
    ${path("M188 168Q390 156 690 168", "none", t.edge, 14)}
    ${path("M188 168Q390 156 690 168", "none", "url(#body)", 9)}
    ${line(190, 210, 690, 206, t.wood, 6)}
    ${times(9, (i) => {
      const x = 214 + i * 53;
      const y = Math.round(166 - Math.sin((i / 8) * Math.PI) * 8);
      return `${line(x, y, x + 26, 207, t.wood, 3)}
              ${circle(x, y, 6, t.light, t.edge, 2.4)}
              ${times(5, (k) => {
                const a = (Math.PI * 2 * k) / 5 - Math.PI / 2;
                return circle(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 2.2, t.accent, t.edge, 1);
              })}
              ${circle(x, y, 1.6, t.accent2, "none")}`;
    })}
    ${path("M686 160q22 12 0 34", "none", t.edge, 12)}
    ${path("M687 163q15 12 0 28", "none", t.light, 6)}`;
  const cap = `
    ${path("M150 154h112l-16-12H166z", "url(#body)", t.edge, 3)}
    ${path("M158 142h96l-18-14H176z", t.light, t.edge, 2.6)}
    ${hi(162, 140, 246, 140, 1.4, ".55")}
    ${times(3, (i) => `<path d="M${172 + i * 32} 148l-6 8 12 0z" fill="${t.accent}" stroke="${t.edge}" stroke-width="1.4"/>`)}
    ${sakuraCrest(206, 104, t)}`;
  const cabin = `
    ${path("M182 244h74l-10-14h-54z", t.light, t.edge, 2.6)}
    ${path("M186 246h66v72l-14 22h-38l-14-22z", "url(#body)", t.edge, 3.4)}
    ${panel(200, 258, 40, 58, 6, "url(#glass)", t.edge, 2.8)}
    ${line(220, 258, 220, 316, t.wood, 2.4)}
    ${line(200, 287, 240, 287, t.wood, 2.4)}
    ${path("M204 262l12 0-12 20z", "#fff", "none", 0, 'opacity=".5"')}
    ${rivet(246, 326, t.edge, 3, t.accent)}`;
  return mast + boom + cap + cabin;
}

// 深海勘探：耐压圆管桁架 + 舷窗节点 + 声呐圆顶 + 舷窗舱。
function abyss(t) {
  const mast = `
    ${panel(150, 150, 56, 1110, 10, "url(#bodyH)", t.edge, 3.5)}
    ${line(160, 158, 160, 1252, t.accent, 2, 'opacity=".5"')}
    ${times(16, (i) => {
      const y = 168 + i * 68;
      return `${panel(144, y, 68, 15, 4, "url(#body)", t.edge, 2.4)}
              ${line(150, y + 4, 206, y + 4, t.light, 1.6, 'opacity=".7"')}
              ${rivet(151, y + 8, t.edge, 2.4, t.accent2)}${rivet(205, y + 8, t.edge, 2.4, t.accent2)}`;
    })}`;
  const boom = `
    ${line(190, 180, 690, 180, t.edge, 24)}
    ${line(190, 180, 690, 180, "url(#bodyH)", 17)}
    ${line(196, 174, 684, 174, t.light, 2.4, 'opacity=".7"')}
    ${line(196, 214, 684, 212, t.pipe, 4)}
    ${times(7, (i) => {
      const x = 226 + i * 66;
      return `${line(x, 186, x + 22, 210, t.pipe, 2.4)}
              ${circle(x, 180, 12, t.dark, t.light, 2.6)}
              ${circle(x, 180, 7, "url(#glass)", t.edge, 2)}
              ${hi(x - 4, 176, x + 3, 176, 1.2, ".7")}
              ${circle(x, 180, 2, t.accent, "none")}`;
    })}
    ${circle(690, 180, 15, "url(#body)", t.edge, 3)}
    ${circle(690, 180, 7, t.glass, t.edge, 2)}`;
  const cap = `
    <ellipse cx="205" cy="132" rx="62" ry="21" fill="url(#body)" stroke="${t.edge}" stroke-width="3"/>
    <ellipse cx="205" cy="129" rx="46" ry="14" fill="${t.dark}" stroke="${t.edge}" stroke-width="2.4"/>
    <ellipse cx="205" cy="127" rx="28" ry="8" fill="url(#glass)" stroke="${t.edge}" stroke-width="2"/>
    ${times(6, (i) => {
      const a = (Math.PI * 2 * i) / 6;
      return line(205, 127, 205 + Math.cos(a) * 40, 127 + Math.sin(a) * 10, t.accent, 1.8);
    })}
    ${line(205, 110, 205, 90, t.edge, 3)}
    ${circle(205, 88, 4.5, t.accent2, t.edge, 2)}
    ${hi(168, 123, 214, 119, 1.4, ".6")}`;
  const cabin = `
    ${circle(220, 288, 52, "url(#body)", t.edge, 3.6)}
    ${circle(220, 288, 40, t.dark, t.light, 2.6)}
    ${circle(220, 288, 32, "url(#glass)", t.edge, 2.4)}
    ${line(220, 260, 220, 316, t.pipe, 2.6)}
    ${line(192, 288, 248, 288, t.pipe, 2.6)}
    ${circle(220, 288, 6, t.accent, t.edge, 1.8)}
    ${path("M196 270q10-14 24-14", "none", "#fff", 2, 'opacity=".6"')}
    ${times(6, (i) => {
      const a = (Math.PI * 2 * i) / 6;
      return circle(220 + Math.cos(a) * 44, 288 + Math.sin(a) * 44, 2.8, t.light, t.edge, 1.2);
    })}`;
  return mast + boom + cap + cabin;
}

// 翡翠园林：碧瓦波浪桁架 + 玉扣节点 + 亭阁飞檐 + 六角灯笼舱。
function jade(t) {
  const mast = `
    ${path("M151 150h14v1110h-14zM191 150h14v1110h-14z", "url(#bodyH)", t.edge, 3)}
    ${times(16, (i) => {
      const y = 168 + i * 68;
      return `${panel(146, y, 64, 12, 3, "url(#body)", t.edge, 2.2)}
              ${line(178, y + 12, 178, y + 56, t.tile, 3.4)}
              ${path(`M178 ${y + 36}q-14-8-20-22 16 2 20 16`, "none", t.metal, 2)}
              ${path(`M178 ${y + 36}q14-8 20-22-16 2-20 16`, "none", t.metal, 2)}
              ${rivet(178, y + 6, t.edge, 2.4, t.accent2)}`;
    })}`;
  const boom = `
    ${line(190, 214, 690, 212, t.edge, 12)}
    ${line(190, 214, 690, 212, t.tile, 7)}
    ${path("M190 166q30 16 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0", "none", t.edge, 12)}
    ${path("M190 164q30 16 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0", "none", "url(#body)", 7)}
    ${times(9, (i) => {
      const x = 206 + i * 54;
      return `${line(x, 174, x, 210, t.metal, 2.6)}
              ${path(`M${x} 174q14 14 27 0`, "none", t.accent, 2.6)}
              ${circle(x + 13, 174, 4.5, t.light, t.edge, 1.8)}
              ${circle(x + 13, 174, 1.6, t.accent2, "none")}`;
    })}
    ${times(3, (i) => {
      const x = 260 + i * 150;
      return `<path d="M${x} 214v14" stroke="${t.edge}" stroke-width="2.4"/>
              ${poly(`${x - 7},228 ${x + 7},228 ${x},242`, t.accent2, t.edge, 1.6)}`;
    })}
    ${path("M690 154l14 30-14 30z", "url(#body)", t.edge, 2.6)}`;
  const cap = `
    ${path("M146 154q34-10 52-30h74q18 20 52 30-28 12-56 6h-66q-28 6-56-6z", "url(#body)", t.edge, 3)}
    ${path("M168 128q18-8 28-24h60q10 16 28 24z", t.tile, t.edge, 2.6)}
    ${path("M188 104h68l-12-12h-44z", t.light, t.edge, 2.2)}
    ${circle(222, 86, 4.5, t.accent2, t.edge, 1.8)}
    ${line(150, 154, 140, 164, t.edge, 2.6)}
    ${line(298, 154, 308, 164, t.edge, 2.6)}
    ${hi(170, 150, 268, 150, 1.4, ".55")}`;
  const cabin = `
    ${poly("182,246 204,230 236,230 258,246 258,320 236,344 204,344 182,320", "url(#body)", t.edge, 3.2)}
    ${poly("198,260 212,250 228,250 242,260 242,310 228,328 212,328 198,310", "url(#glass)", t.edge, 2.6)}
    ${line(220, 250, 220, 328, t.tile, 2.2)}
    ${line(198, 288, 242, 288, t.tile, 2.2)}
    ${path("M200 262l10 0-10 16z", "#fff", "none", 0, 'opacity=".55"')}
    ${path("M176 228h88l-10-12h-68z", t.light, t.edge, 2.2)}`;
  return mast + boom + cap + cabin;
}

// 极地冰川：分节冰柱塔身 + 冰晶棱面吊臂 + 低矮连接座 + 金属框驾驶舱。
// 统一材质语言：深灰钢骨架 + 半透冰蓝填充 + 白雪花；塔身顶端不额外长塔尖。
function glacier(t) {
  const ice = {
    deep: "#0a3457", mid: "#1a6396", light: "#4fa9d6", pale: "#bfe6f8",
    steel: "#eaf8ff", steelDark: "#5f8ba5", frost: "#ffffff",
    frame: "#3a4d5c", frameLight: "#72899a", frameDark: "#23333f", panel: "#d4edf9",
  };
  // 柱面横向折射渐变（深→亮→深，模拟圆柱冰的圆弧高光）；银白箍环渐变；晶体发光径向渐变。
  const iceDefs = `
    <defs>
      <linearGradient id="iceCyl" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${ice.deep}"/>
        <stop offset=".16" stop-color="${ice.mid}"/>
        <stop offset=".38" stop-color="${ice.light}"/>
        <stop offset=".52" stop-color="${ice.pale}"/>
        <stop offset=".7" stop-color="${ice.light}"/>
        <stop offset=".88" stop-color="${ice.mid}"/>
        <stop offset="1" stop-color="${ice.deep}"/>
      </linearGradient>
      <linearGradient id="hoopGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset=".4" stop-color="#dbeef7"/>
        <stop offset="1" stop-color="#9cc2d4"/>
      </linearGradient>
      <radialGradient id="iceGlow">
        <stop offset="0" stop-color="#eaf8ff" stop-opacity=".72"/>
        <stop offset=".28" stop-color="#a8e2f7" stop-opacity=".48"/>
        <stop offset=".58" stop-color="#4fa9d6" stop-opacity=".18"/>
        <stop offset="1" stop-color="#1a6396" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="steelGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${ice.frameLight}"/>
        <stop offset=".5" stop-color="${ice.frame}"/>
        <stop offset="1" stop-color="${ice.frameDark}"/>
      </linearGradient>
      <linearGradient id="icePanel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${ice.pale}" stop-opacity=".92"/>
        <stop offset=".55" stop-color="${ice.light}" stop-opacity=".78"/>
        <stop offset="1" stop-color="${ice.mid}" stop-opacity=".9"/>
      </linearGradient>
      <linearGradient id="iceFacet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${ice.pale}" stop-opacity=".9"/>
        <stop offset=".45" stop-color="${ice.light}" stop-opacity=".7"/>
        <stop offset="1" stop-color="${ice.mid}" stop-opacity=".86"/>
      </linearGradient>
      <linearGradient id="iceFacetAlt" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${ice.pale}" stop-opacity=".82"/>
        <stop offset=".55" stop-color="${ice.mid}" stop-opacity=".74"/>
        <stop offset="1" stop-color="${ice.deep}" stop-opacity=".9"/>
      </linearGradient>
    </defs>`;

  // 发光六角冰晶核心：径向冷光辉光 + 六角星芒 + 宝石切面 + 中心高光点。
  const snow = (cx, cy, r, op = 1) => {
    let star = "";
    const f = (v) => v.toFixed(1);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const dx = Math.cos(a), dy = Math.sin(a);
      // 主星芒（细长菱形）+ 两侧短分叉。
      star += poly(`${f(cx + dx * r * 1.12)},${f(cy + dy * r * 1.12)} ${f(cx + Math.cos(a + 1.57) * r * 0.22)},${f(cy + Math.sin(a + 1.57) * r * 0.22)} ${f(cx)},${f(cy)} ${f(cx + Math.cos(a - 1.57) * r * 0.22)},${f(cy + Math.sin(a - 1.57) * r * 0.22)}`, ice.frost, "none", 0, `opacity="${0.92 * op}"`);
      for (const k of [0.55, 0.82]) {
        const bx = cx + dx * r * k, by = cy + dy * r * k, l = r * 0.2;
        star += line(bx, by, bx + Math.cos(a + 0.7) * l, by + Math.sin(a + 0.7) * l, ice.frost, 1.2, `opacity="${0.62 * op}"`);
        star += line(bx, by, bx + Math.cos(a - 0.7) * l, by + Math.sin(a - 0.7) * l, ice.frost, 1.2, `opacity="${0.62 * op}"`);
      }
    }
    const hex = Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      return `${f(cx + Math.cos(a) * r * 0.3)},${f(cy + Math.sin(a) * r * 0.3)}`;
    }).join(" ");
    return `
      <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 1.5)}" fill="url(#iceGlow)"/>
      ${star}
      <polygon points="${hex}" fill="${ice.pale}" opacity="${0.7 * op}"/>
      ${poly(`${f(cx)},${f(cy - r * 0.26)} ${f(cx + r * 0.13)},${f(cy)} ${f(cx)},${f(cy + r * 0.26)} ${f(cx - r * 0.13)},${f(cy)}`, ice.frost, "none", 0, `opacity="${0.85 * op}"`)}
      ${circle(cx, cy, Math.max(1.4, r * 0.09), ice.frost, "none", 0, 'opacity=".9"')}`;
  };

  // 冰内白霜雾斑（不规则半透明块）。
  const haze = (x, y, w, h, seed) => {
    const blobs = [
      `${x + w * 0.08},${y + h * 0.12} ${x + w * 0.5},${y + h * 0.04} ${x + w * 0.62},${y + h * 0.38} ${x + w * 0.18},${y + h * 0.52}`,
      `${x + w * 0.5},${y + h * 0.52} ${x + w * 0.92},${y + h * 0.4} ${x + w * 0.88},${y + h * 0.82} ${x + w * 0.46},${y + h * 0.92}`,
      `${x + w * 0.04},${y + h * 0.64} ${x + w * 0.32},${y + h * 0.56} ${x + w * 0.4},${y + h * 0.92} ${x + w * 0.1},${y + h * 0.88}`,
    ];
    return blobs.map((p, i) => poly(p, ice.frost, "none", 0, `opacity="${(0.1 + ((i + seed) % 3) * 0.06).toFixed(2)}"`)).join("");
  };

  // 冰内裂纹：细白折线。
  const cracks = (x, y, w, h, seed) => {
    const s = seed;
    return `
      ${path(`M${x + w * 0.14} ${y + h * 0.08}l${w * 0.13} ${h * 0.2}-${w * 0.09} ${h * 0.12} ${w * 0.18} ${h * 0.22}`, "none", ice.frost, 1.2, 'opacity=".5"')}
      ${path(`M${x + w * 0.84} ${y + h * (0.18 + s * 0.05)}l-${w * 0.15} ${h * 0.17} ${w * 0.11} ${h * 0.15}`, "none", ice.frost, 1, 'opacity=".42"')}
      ${path(`M${x + w * 0.3} ${y + h * 0.78}l${w * 0.1} ${h * 0.1} ${w * 0.14}-${h * 0.06}`, "none", ice.frost, 1, 'opacity=".35"')}`;
  };

  // 嵌入冰柱内的竖直金属杆（细，贴边，带暗边与高光）。
  const rod = (x, y, h, edge) => `
    ${line(x, y, x, y + h, edge, 2.2)}
    ${line(x - 0.5, y, x - 0.5, y + h, ice.steel, 1.3)}
    ${line(x - 0.9, y + 2, x - 0.9, y + h - 2, ice.frost, 0.7, 'opacity=".7"')}`;

  // 一节深蓝冰砖：柱面渐变 + 霜雾 + 裂纹 + 竖直金属杆 + 冻住的雪花 + 碎冰边缘 + 高光。
  const iceCell = (x, y, w, h, opts = {}) => {
    const { flake = 0, fx = 0.5, fy = 0.5, seed = 0, rods = true, chips = true } = opts;
    return `
      ${panel(x, y, w, h, 3, "url(#iceCyl)", t.edge, 2.2)}
      ${haze(x, y, w, h, seed)}
      ${cracks(x, y, w, h, seed)}
      ${rods ? rod(x + w * 0.1, y + 2, h - 4, ice.steelDark) + rod(x + w * 0.9, y + 2, h - 4, ice.steelDark) : ""}
      ${flake ? snow(x + w * fx, y + h * fy, flake) : ""}
      ${chips ? `${poly(`${x},${y + h * 0.16} ${x - 5},${y + h * 0.23} ${x},${y + h * 0.32}`, ice.light, t.edge, 1.2)}
                 ${poly(`${x + w},${y + h * 0.58} ${x + w + 5},${y + h * 0.65} ${x + w},${y + h * 0.74}`, ice.mid, t.edge, 1.2)}` : ""}
      ${hi(x + 4, y + 4, x + w * 0.26, y + 4, 1.6, ".8")}
      ${line(x + 2, y + h * 0.3, x + 2, y + h * 0.76, ice.frost, 1, 'opacity=".4"')}`;
  };

  // 银白厚箍环：亮渐变 + 上下压边 + 两端铆钉 + 中央卡扣。
  const hoop = (x, y, w, h) => `
    ${panel(x, y, w, h, 2.5, "url(#hoopGrad)", t.edge, 2.2)}
    ${line(x + 3, y + 2, x + w - 3, y + 2, ice.frost, 1.4, 'opacity=".9"')}
    ${line(x + 3, y + h - 2, x + w - 3, y + h - 2, ice.steelDark, 1.2, 'opacity=".7"')}
    ${rivet(x + 6, y + h / 2, ice.steelDark, 2.4, ice.frost)}${rivet(x + w - 6, y + h / 2, ice.steelDark, 2.4, ice.frost)}
    ${panel(x + w / 2 - 6, y + 1, 12, h - 2, 2, ice.mid, ice.steelDark, 1.4)}
    ${line(x + w / 2 - 3, y + h / 2, x + w / 2 + 3, y + h / 2, ice.frost, 1.2, 'opacity=".9"')}`;

  const mast = `
    ${panel(149, 150, 58, 1110, 3, ice.deep, t.edge, 2.6)}
    ${times(15, (i) => {
      const y = 156 + i * 73;
      const big = i % 2 === 1;
      return `${iceCell(150, y, 56, 66, { flake: big ? 22 : 17, fx: 0.5, fy: 0.48, seed: i % 3 })}
              ${hoop(146, y + 64, 64, 12)}`;
    })}`;

  // 冰晶吊臂：连续平直的冰梁，靠切面/裂纹/霜雾表达冷感。
  // 不再让每格向上冒尖；冰面只在梁内切分，钢件仅做上下弦与少量节点。
  const boom = `
    ${times(8, (i) => {
      const x0 = 190 + i * 62;
      const x1 = x0 + 62;
      const cell = i % 2 === 0 ? "url(#iceFacet)" : "url(#iceFacetAlt)";
      return `${poly(`${x0},154 ${x1},154 ${x1},210 ${x0},210`, cell, ice.frameDark, 1.6)}
        ${poly(`${x0},154 ${x1},154 ${x0 + 18},182`, "url(#icePanel)", ice.frameDark, 1.2)}
        ${poly(`${x0 + 18},182 ${x1},154 ${x1},210`, "url(#iceFacetAlt)", ice.frameDark, 1.2)}
        ${poly(`${x0},210 ${x0 + 18},182 ${x1},210`, "url(#icePanel)", ice.frameDark, 1.2)}
        ${path(`M${x0 + 10} 160l12 14-6 10`, "none", ice.frost, 1, 'opacity=".45"')}
        ${path(`M${x1 - 14} 196l10-12-4-12`, "none", ice.frost, 1, 'opacity=".35"')}`;
    })}
    ${line(190, 154, 688, 154, ice.frame, 2.4)}
    ${line(190, 210, 688, 210, ice.frameDark, 2.6)}
    ${hi(198, 158, 674, 158, 1.5, ".6")}
    ${times(4, (i) => {
      const x = 252 + i * 124;
      return `${line(x, 156, x, 208, ice.frameDark, 2.2)}
              ${snow(x, 182, 11, ".85")}
              ${circle(x, 182, 2.4, ice.frost, "none")}`;
    })}
    ${times(3, (i) => {
      const x = 314 + i * 124;
      return `${poly(`${x - 9},162 ${x + 9},162 ${x},180`, ice.frost, "none", 0, 'opacity=".35"')}
              ${poly(`${x - 7},206 ${x + 7},206 ${x},194`, ice.deep, "none", 0, 'opacity=".22"')}`;
    })}
    ${panel(186, 150, 16, 64, 3, "url(#steelGrad)", ice.frameDark, 2.2)}
    ${panel(686, 150, 22, 64, 3, "url(#steelGrad)", ice.frameDark, 2.6)}
    ${poly("708,158 732,182 708,206 718,182", "url(#steelGrad)", ice.frameDark, 2.6)}
    ${rivet(198, 182, ice.frameDark, 2.2, ice.frost)}${rivet(694, 182, ice.frameDark, 2.2, ice.frost)}`;

  // 塔帽：无塔尖，只保留平顶低矮连接座，连接吊臂与塔身。
  const cap = `
    ${poly("158,164 172,142 238,142 252,164", "url(#iceFacet)", ice.frameDark, 3)}
    ${line(172, 146, 238, 146, ice.frame, 1.8, 'opacity=".6"')}
    ${hi(180, 145, 224, 145, 1.4, ".6")}
    ${hoop(150, 150, 112, 22)}
    ${rivet(158, 161, ice.steelDark, 2.2, ice.frost)}${rivet(254, 161, ice.steelDark, 2.2, ice.frost)}`;

  // 驾驶舱：深灰金属框 + 半透冰蓝玻璃（保持安全员窗口 [220,285] 契约）。
  const cabin = `
    ${panel(178, 244, 86, 100, 8, "url(#steelGrad)", ice.frameDark, 3)}
    ${panel(186, 252, 70, 84, 6, "url(#icePanel)", ice.frame, 2.4)}
    ${haze(188, 254, 66, 80, 1)}
    ${snow(221, 292, 24, ".95")}
    ${line(221, 254, 221, 334, ice.frame, 1.6, 'opacity=".55"')}
    ${poly("194,262 222,262 200,292", ice.frost, "none", 0, 'opacity=".45"')}
    ${panel(174, 238, 94, 14, 3, "url(#steelGrad)", ice.frameDark, 2.4)}
    ${panel(174, 336, 94, 14, 3, "url(#steelGrad)", ice.frameDark, 2.4)}
    ${rivet(182, 245, ice.frameDark, 2.4, ice.frameLight)}${rivet(260, 245, ice.frameDark, 2.4, ice.frameLight)}
    ${rivet(182, 343, ice.frameDark, 2.4, ice.frameLight)}${rivet(260, 343, ice.frameDark, 2.4, ice.frameLight)}`;

  return iceDefs + mast + boom + cap + cabin;
}

// 星云远征：太阳能板桁架 + 信号节点 + 卫星碟 + 八角太空舱。
function nebula(t) {
  const mast = `
    ${panel(150, 150, 56, 1110, 6, "url(#bodyH)", t.edge, 3.2)}
    ${line(164, 158, 164, 1252, t.accent, 1.8, 'opacity=".5"')}
    ${times(16, (i) => {
      const y = 168 + i * 68;
      return `${panel(144, y, 68, 15, 5, "url(#body)", t.edge, 2.2)}
              ${circle(158, y + 8, 3, t.accent2, "none")}${circle(198, y + 8, 3, t.accent, "none")}
              ${line(150, y + 4, 206, y + 4, t.light, 1.4, 'opacity=".6"')}`;
    })}`;
  const boom = `
    ${line(190, 186, 690, 186, t.edge, 10)}
    ${line(190, 186, 690, 186, t.light, 5)}
    ${times(7, (i) => {
      const x = 212 + i * 68;
      const above = i % 2 === 0;
      const y = above ? 138 : 204;
      return `${line(x + 24, above ? 168 : 186, x + 24, above ? 186 : 204, t.edge, 2.4)}
              ${panel(x, y, 48, 30, 2, t.panel, t.light, 2)}
              ${panel(x + 3, y + 3, 42, 24, 1, t.dark, t.edge, 1)}
              ${times(3, (c) => line(x + 5 + c * 14, y + 4, x + 5 + c * 14, y + 26, t.metal, 1, 'opacity=".65"'))}
              ${line(x + 4, y + 14, x + 44, y + 14, t.accent, 1, 'opacity=".7"')}
              ${hi(x + 4, y + 4, x + 20, y + 4, 1.4, ".6")}`;
    })}
    ${times(5, (i) => circle(224 + i * 106, 186, 4.5, t.accent2, t.edge, 1.6))}
    ${poly("690,168 710,186 690,204 700,186", "url(#body)", t.edge, 2.6)}`;
  const cap = `
    <ellipse cx="205" cy="130" rx="58" ry="20" fill="url(#body)" stroke="${t.edge}" stroke-width="3"/>
    <ellipse cx="205" cy="127" rx="42" ry="13" fill="${t.dark}" stroke="${t.edge}" stroke-width="2.2"/>
    <ellipse cx="205" cy="125" rx="24" ry="7" fill="url(#glass)" stroke="${t.edge}" stroke-width="1.8"/>
    ${line(205, 110, 205, 88, t.accent2, 2.6)}
    ${circle(205, 86, 4, t.accent2, t.edge, 1.8)}
    ${times(6, (i) => {
      const a = (Math.PI * 2 * i) / 6;
      return circle(205 + Math.cos(a) * 40, 127 + Math.sin(a) * 10, 2.4, t.accent2, t.edge, 1);
    })}
    ${hi(172, 122, 216, 119, 1.2, ".6")}`;
  const cabin = `
    ${poly("192,246 208,232 232,232 248,246 248,320 232,344 208,344 192,320", "url(#body)", t.edge, 3.2)}
    ${poly("200,260 212,250 228,250 240,260 240,310 228,328 212,328 200,310", "url(#glass)", t.edge, 2.6)}
    ${line(220, 250, 220, 328, t.panel, 2.2)}
    ${path("M202 264l10 0-10 16z", "#fff", "none", 0, 'opacity=".5"')}
    ${circle(256, 314, 4, t.accent2, t.edge, 1.6)}`;
  return mast + boom + cap + cabin;
}

// 蒸汽铁师：铆接钢板桁架 + 齿轮节点 + 齿轮塔冠 + 压力表舱（保留气压炮座与炮口）。
function steampunk(t) {
  const mast = `
    ${panel(150, 150, 56, 1110, 4, "url(#bodyH)", t.edge, 3.4)}
    ${line(161, 158, 161, 1252, t.light, 2, 'opacity=".5"')}
    ${times(16, (i) => {
      const y = 168 + i * 68;
      return `${panel(144, y, 68, 15, 3, "url(#body)", t.edge, 2.4)}
              ${times(4, (k) => rivet(151 + k * 17, y + 8, t.edge, 2.4, t.light))}`;
    })}`;
  const boom = `
    ${path("M190 160H690l14 26-14 26H190z", "url(#body)", t.edge, 3)}
    ${line(196, 166, 684, 166, t.light, 2.4, 'opacity=".6"')}
    ${line(196, 212, 684, 212, t.dark, 3)}
    ${times(6, (i) => {
      const x = 230 + i * 78;
      return `${circle(x, 186, 12, t.iron, t.metal, 2.4)}
              ${times(6, (k) => {
                const a = (Math.PI * 2 * k) / 6;
                return circle(x + Math.cos(a) * 8, 186 + Math.sin(a) * 8, 2, t.light, t.edge, 1);
              })}
              ${circle(x, 186, 5, t.accent, t.edge, 1.6)}
              ${circle(x, 186, 1.8, t.accent2, "none")}`;
    })}
    ${times(4, (i) => {
      const x = 268 + i * 106;
      return `${line(x, 210, x + 22, 224, t.accent, 3.4)}
              ${line(x + 22, 224, x + 32, 210, t.light, 2.4)}`;
    })}`;
  const cap = `
    ${panel(150, 150, 112, 24, 3, "url(#body)", t.edge, 3)}
    ${times(8, (i) => {
      const a = (Math.PI * 2 * i) / 8;
      return circle(206 + Math.cos(a) * 30, 122 + Math.sin(a) * 20, 4.5, t.metal, t.edge, 1.6);
    })}
    ${circle(206, 122, 21, t.dark, t.edge, 2.8)}
    ${circle(206, 122, 11, t.accent, t.edge, 2)}
    ${circle(206, 122, 4, t.accent2, "none")}
    ${path("M182 100v-18h14v18z", t.iron, t.edge, 2.4)}
    ${circle(189, 78, 6, t.light, t.edge, 2)}
    ${panel(236, 100, 44, 24, 3, t.dark, t.edge, 2.6)}
    ${line(242, 106, 274, 106, t.light, 1.6, 'opacity=".7"')}
    ${circle(228, 112, 15, "url(#body)", t.edge, 2.8)}
    ${circle(228, 112, 7, t.dark, t.edge, 2)}
    <ellipse cx="280" cy="112" rx="7" ry="13" fill="#fff6e2" stroke="${t.edge}" stroke-width="3"/>`;
  const cabin = `
    ${circle(220, 288, 52, "url(#body)", t.edge, 3.6)}
    ${circle(220, 288, 39, t.dark, t.metal, 2.4)}
    ${circle(220, 288, 31, "url(#glass)", t.edge, 2.4)}
    ${line(220, 260, 220, 316, t.iron, 2.6)}
    ${line(192, 288, 248, 288, t.iron, 2.6)}
    ${line(220, 288, 236, 272, t.accent, 2.4)}
    ${circle(220, 288, 5, t.accent, t.edge, 1.6)}
    ${path("M196 270q10-14 24-14", "none", "#fff", 2, 'opacity=".55"')}
    ${times(8, (i) => {
      const a = (Math.PI * 2 * i) / 8;
      return circle(220 + Math.cos(a) * 45, 288 + Math.sin(a) * 45, 2.6, t.light, t.edge, 1.2);
    })}`;
  return mast + boom + cap + cabin;
}

// 纳米隐者：六角伸缩桁架 + 光点节点 + 低矮扫描塔帽 + 六边面罩舱。
function nano(t) {
  const mast = `
    ${panel(150, 150, 56, 1110, 4, "url(#bodyH)", t.edge, 3.2)}
    ${times(16, (i) => {
      const y = 168 + i * 68;
      return `${poly(hexPoints(178, y, 22), i % 2 ? t.steel : t.dark, t.edge, 2.2)}
              ${poly(hexPoints(178, y + 32, 14), t.steel, t.edge, 1.8)}
              ${circle(178, y, 3.4, t.accent, "none")}`;
    })}`;
  const boom = `
    ${line(190, 186, 690, 186, t.edge, 10)}
    ${times(9, (i) => {
      const x = 198 + i * 55;
      const h = 20 - Math.floor(i / 4) * 3;
      return `${poly(hexPoints(x, 186, h), i % 2 ? t.steel : t.dark, t.edge, 2.4)}
              ${line(x - 10, 176, x + 10, 196, t.metal, 1.8)}
              ${circle(x, 186, 4, t.accent, t.edge, 1.4)}
              ${circle(x, 186, 1.4, t.accent2, "none")}`;
    })}
    ${poly("690,168 710,186 690,204", "url(#body)", t.edge, 2.6)}`;
  const cap = `
    ${poly(hexPoints(205, 138, 38), t.dark, t.edge, 2.8)}
    ${poly(hexPoints(205, 138, 26), "url(#body)", t.edge, 2.2)}
    ${poly(hexPoints(205, 138, 12), t.steel, t.edge, 1.6)}
    ${circle(205, 138, 4, t.accent, "none")}
    ${line(205, 100, 205, 80, t.accent, 2.4)}
    ${circle(205, 78, 4, t.accent2, t.edge, 1.8)}`;
  const cabin = `
    ${poly(hexPoints(220, 288, 54), "url(#body)", t.edge, 3.2)}
    ${poly(hexPoints(220, 288, 40), t.dark, t.edge, 2.4)}
    ${poly(hexPoints(220, 288, 31), "url(#glass)", t.edge, 2.4)}
    ${line(220, 258, 220, 318, t.steel, 2.2)}
    ${line(193, 288, 247, 288, t.steel, 2.2)}
    ${line(201, 268, 239, 308, t.accent, 2, 'opacity=".6"')}`;
  return mast + boom + cap + cabin;
}

// 雷霆风暴：输电铁塔桁架 + 绝缘子节点 + 悬垂导线 + 八角舱。
function volt(t) {
  const mast = `
    ${line(149, 156, 130, 1260, t.edge, 12)}
    ${line(149, 156, 130, 1260, t.metal, 6)}
    ${line(207, 156, 226, 1260, t.edge, 12)}
    ${line(207, 156, 226, 1260, t.metal, 6)}
    ${times(15, (i) => {
      const y = 170 + i * 73;
      const spread = Math.round((y - 156) * 0.045);
      return `${line(149 - spread, y, 205 + spread, y, t.metal, 3)}
              ${line(149 + spread, y, 179, y + 68, t.steel, 2.4)}
              ${line(205 - spread, y, 179, y + 68, t.steel, 2.4)}`;
    })}`;
  const boom = `
    ${line(190, 186, 690, 186, t.edge, 10)}
    ${line(190, 186, 690, 186, t.steel, 5)}
    ${line(190, 214, 690, 214, t.edge, 7)}
    ${line(190, 214, 690, 214, t.metal, 3)}
    ${path("M190 154Q310 198 420 160T690 152", "none", t.edge, 6)}
    ${path("M190 152Q310 196 420 158T690 150", "none", t.accent, 3)}
    ${path("M190 214Q310 246 420 212T690 208", "none", t.edge, 5)}
    ${path("M190 212Q310 244 420 210T690 206", "none", t.light, 2.4)}
    ${times(6, (i) => {
      const x = 246 + i * 82;
      return `${line(x, 160, x, 206, t.metal, 2.4)}
              ${times(3, (k) => `<ellipse cx="${x}" cy="${166 + k * 8}" rx="6" ry="2.6" fill="${t.light}" stroke="${t.edge}" stroke-width="1.4"/>`)}`;
    })}
    ${poly("690,162 710,186 690,210", "url(#body)", t.edge, 2.6)}`;
  const cap = `
    ${line(205, 104, 205, 150, t.edge, 5)}
    ${times(3, (i) => `<ellipse cx="205" cy="${112 + i * 12}" rx="${12 - i * 2}" ry="4.5" fill="${t.light}" stroke="${t.edge}" stroke-width="1.6"/>`)}
    ${path("M162 148h86l-12 16h-62z", "url(#body)", t.edge, 2.6)}`;
  const cabin = `
    ${path("M185 244h70l16 22v74l-18 24h-66l-18-24v-74z", "url(#body)", t.edge, 3.2)}
    ${panel(199, 260, 42, 70, 3, "url(#glass)", t.edge, 2.6)}
    ${line(220, 260, 220, 330, t.steel, 2.2)}
    ${line(199, 295, 241, 295, t.steel, 2.2)}
    ${path("M209 284l16-10-8 16 14-6", "none", t.accent, 2.2)}
    ${path("M176 228h58l-8-10h-42z", t.light, t.edge, 2.2)}`;
  return mast + boom + cap + cabin;
}

// 烈焰凤凰：凤冠塔帽 + 层叠尾羽吊臂（带羽眼） + 羽翼暖焰舱（无公共光圈）。
function phoenix(t) {
  // 一根向右上翘的尾羽：羽片本体 + 中脉高光 + 末端羽眼（金环+青瞳+白点）。
  const feather = (x, y, len, tilt, flip) => {
    const tipY = y - tilt;
    const midY = y - tilt * 0.45;
    const w = 9;
    const eyeX = x + len * 0.78;
    const eyeY = tipY + (y - tipY) * 0.22;
    const g = flip
      ? `<g transform="translate(${x} ${y}) scale(1,-1) translate(${-x} ${-y})">`
      : "<g>";
    return `${g}
      ${path(`M${x} ${y}Q${x + len * 0.45} ${midY - w} ${x + len} ${tipY}Q${x + len * 0.45} ${midY + w * 2} ${x} ${y}z`, "url(#body)", t.edge, 2.2)}
      ${line(x + 8, y - 2, x + len - 8, tipY + 4, t.light, 1.4, 'opacity=".55"')}
      ${circle(eyeX, eyeY, 8, t.accent, t.edge, 1.8)}
      ${circle(eyeX, eyeY, 4.5, t.jewel, t.edge, 1.4)}
      ${circle(eyeX - 1.4, eyeY - 1.4, 1.5, "#fff", "none")}
    </g>`;
  };
  const mast = `
    ${panel(150, 150, 56, 1110, 5, "url(#bodyH)", t.edge, 3.2)}
    ${times(15, (i) => {
      const y = 168 + i * 73;
      return `${panel(144, y, 68, 14, 3, "url(#body)", t.edge, 2.2)}
              ${path(`M150 ${y + 14}q10 22 20 0m16 0q10 22 20 0`, "none", t.ember, 2)}
              ${hi(150, y + 2, 206, y + 2, 1.2, ".5")}`;
    })}`;
  const boom = `
    ${line(190, 186, 690, 186, t.edge, 9)}
    ${line(190, 186, 690, 186, "url(#bodyH)", 5)}
    ${hi(200, 183, 680, 183, 1.4, ".5")}
    ${times(7, (i) => {
      const x = 214 + i * 68;
      const len = 62 - i * 2;
      return feather(x, 184, len, 20 + i * 1.5, false)
        + (i < 6 ? feather(x + 24, 188, len * 0.8, 14 + i, true) : "");
    })}
    ${path("M686 170q20 16 0 32", "none", t.edge, 11)}
    ${path("M687 173q14 13 0 26", "none", t.accent, 5)}`;
  const cap = `
    ${path("M190 152q-8-12 0-22h22q8 12 2 22z", "url(#bodyH)", t.edge, 2.6)}
    ${hi(194, 148, 196, 134, 1.4, ".5")}
    ${path("M194 106Q176 78 204 58Q194 82 194 106z", t.ember, t.edge, 1.8)}
    ${path("M204 101Q194 62 226 44Q212 72 204 101z", t.accent, t.edge, 2)}
    ${path("M214 104Q214 70 244 56Q228 80 214 104z", t.ember, t.edge, 1.8)}
    ${path("M188 116q0-20 22-22 24-2 30 18 2 14-12 24-16 8-30 0-10-8-10-20z", "url(#body)", t.edge, 2.8)}
    ${hi(194, 104, 214, 100, 1.6, ".6")}
    ${path("M210 112q9-7 19 0-9 7-19 0z", "#fff6e8", t.edge, 1.4)}
    ${circle(219, 112, 3.2, t.edge, "none")}
    ${circle(220, 111, 1.1, "#fff", "none")}
    ${line(229, 112, 237, 108, t.edge, 1.6)}
    ${path("M239 113q18 2 27 11-11 4-22 2-4-5-5-13z", t.accent, t.edge, 2)}
    ${path("M244 124q10 2 18-1", "none", t.edge, 1.2)}
    ${path("M174 152h64l-10 16h-44z", "url(#body)", t.edge, 2.6)}
    ${hi(180, 150, 232, 150, 1.2, ".5")}`;
  const cabin = `
    ${path("M220 234q50 8 54 58l-8 44q-16 20-46 18-34-4-46-24l-2-40q8-48 48-56z", "url(#body)", t.edge, 3.2)}
    ${path("M220 260q30 6 34 36l-6 32q-10 12-28 10-20-2-28-16l-2-26q6-30 30-36z", "url(#glass)", t.edge, 2.6)}
    ${line(220, 260, 220, 338, t.dark, 2.2)}
    ${path("M202 280l12-14", "none", "#fff", 2, 'opacity=".55"')}
    ${path("M266 296q34-26 26-56q-16 22-34 34z", t.ember, t.edge, 2.4)}
    ${path("M176 296q-34-26-26-56q16 22 34 34z", t.accent, t.edge, 2.4)}`;
  return mast + boom + cap + cabin;
}

// 黑钢熔炉：铆接工字钢箱梁 + 熔缝节点 + 高炉塔冠 + 装甲角舱。
function blacksteel(t) {
  const mast = `
    ${path("M147 150h22v1110h-22zM191 150h22v1110h-22z", "url(#bodyH)", t.edge, 3)}
    ${panel(169, 160, 20, 1080, 2, t.plate, t.edge, 2.6)}
    ${times(15, (i) => {
      const y = 168 + i * 72;
      return `${panel(141, y, 78, 14, 2, t.dark, t.edge, 2.2)}
              ${times(3, (k) => rivet(150 + k * 28, y + 7, t.edge, 2.4, t.light))}
              ${line(172, y + 14, 186, y + 14, t.metal, 1.4, 'opacity=".5"')}`;
    })}`;
  const boom = `
    ${path("M190 154H690l14 32-14 32H190z", "url(#body)", t.edge, 3)}
    ${line(196, 160, 684, 160, t.light, 2.4, 'opacity=".6"')}
    ${line(196, 214, 684, 214, t.dark, 3)}
    ${times(7, (i) => {
      const x = 210 + i * 68;
      return `${path(`M${x} 160h28v52`, "none", t.metal, 2)}
              ${path(`M${x} 212h28v-52`, "none", t.dark, 2)}
              ${panel(x + 4, 178, 20, 16, 2, t.accent, t.edge, 1.6)}
              ${line(x + 8, 186, x + 20, 186, t.accent2, 1.4)}`;
    })}
    ${times(4, (i) => panel(250 + i * 106, 222, 38, 9, 2, t.accent, t.edge, 1.4))}`;
  const cap = `
    ${path("M150 154l16-46h78l16 46z", "url(#body)", t.edge, 3)}
    ${path("M170 118h70l-8 18h-54z", t.dark, t.edge, 2.4)}
    ${panel(180, 124, 50, 8, 2, t.accent, t.edge, 1.6)}
    ${path("M166 108h78l-10-12h-58z", t.metal, t.edge, 2.2)}
    ${hi(172, 150, 244, 150, 1.2, ".5")}`;
  const cabin = `
    ${path("M182 244h76l18 24v74l-20 24h-74l-18-24v-74z", "url(#body)", t.edge, 3.2)}
    ${panel(199, 260, 42, 72, 3, "url(#glass)", t.edge, 2.6)}
    ${line(220, 260, 220, 332, t.plate, 2.2)}
    ${line(199, 296, 241, 296, t.plate, 2.2)}
    ${path("M204 264l10 0-10 16z", "#fff", "none", 0, 'opacity=".45"')}
    ${path("M182 266h-10v48h10", t.accent, t.edge, 2)}`;
  return mast + boom + cap + cabin;
}

// 鎏金圣殿：石拱廊桁架 + 金扣节点 + 山花塔冠 + 拱窗圣龛。
function aureate(t) {
  const mast = `
    ${path("M151 150h18v1110h-18zM187 150h18v1110h-18z", "url(#bodyH)", t.edge, 3)}
    ${times(16, (i) => {
      const y = 168 + i * 68;
      return `${panel(143, y, 74, 14, 2, "url(#body)", t.edge, 2.2)}
              ${panel(151, y + 14, 58, 10, 2, t.dark, t.edge, 1.8)}
              ${times(3, (k) => line(157 + k * 14, y + 2, 157 + k * 14, y + 12, t.accent, 1.4))}
              ${hi(147, y + 2, 213, y + 2, 1.2, ".5")}`;
    })}`;
  const boom = `
    ${path("M190 152H690l16 34-16 34H190z", "url(#body)", t.edge, 3)}
    ${line(196, 158, 684, 158, t.light, 2.6, 'opacity=".7"')}
    ${times(8, (i) => {
      const x = 206 + i * 60;
      return `${path(`M${x} 212v-24q0-20 22-20t22 20v24`, "none", t.accent, 3.4)}
              ${circle(x + 22, 186, 4, t.accent2, t.edge, 1.4)}`;
    })}
    ${path("M184 146h520l-10 10H194z", t.light, t.edge, 2.2)}`;
  const cap = `
    ${path("M152 154h106l-20-22H172z", "url(#body)", t.edge, 2.8)}
    ${path("M172 132h66l-16-18H188z", t.metal, t.edge, 2.4)}
    ${path("M188 114h34l-12-12h-10z", t.light, t.edge, 2.2)}
    ${circle(205, 96, 4, t.accent, t.edge, 1.8)}
    ${line(156, 154, 148, 164, t.edge, 2.6)}
    ${line(254, 154, 262, 164, t.edge, 2.6)}
    ${hi(176, 150, 236, 150, 1.2, ".6")}`;
  const cabin = `
    ${path("M182 246h76v74q0 22-38 26-38-4-38-26z", "url(#body)", t.edge, 3.2)}
    ${path("M199 260h42v60q0 14-21 18-21-4-21-18z", "url(#glass)", t.edge, 2.6)}
    ${line(220, 260, 220, 338, t.dark, 2.2)}
    ${path("M202 264l10 0-10 14z", "#fff", "none", 0, 'opacity=".5"')}
    ${path("M178 246h84l-10-14h-64z", t.light, t.edge, 2.4)}
    ${circle(256, 320, 4, t.accent, t.edge, 1.6)}`;
  return mast + boom + cap + cabin;
}

const BLUEPRINTS = {
  sakura, abyss, jade, glacier, nebula, steampunk, nano, volt, phoenix, blacksteel, aureate,
};

function svg(name) {
  const t = T[name];
  const body = BLUEPRINTS[name](t);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs(t)}${body}</svg>`;
}

export async function generateSignatureCranes(outputRoot) {
  for (const name of Object.keys(BLUEPRINTS)) {
    await sharp(Buffer.from(svg(name)))
      .png()
      .toFile(nodePath.join(outputRoot, `crane-${name}.png`));
  }
}
