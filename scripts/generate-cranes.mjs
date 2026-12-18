import { Buffer } from "node:buffer";
import path from "node:path";
import sharp from "sharp";

const W = 720;
const H = 1280;
const MAST_X = 149;
const MAST_W = 58;

const CRANE_ART_ROWS = [
  {
    name: "industrial",
    metal: "#e9a917",
    light: "#ffd35a",
    dark: "#8f5708",
    edge: "#282b2d",
    glass: "#9cc8d4",
    boom: "lattice",
    cabin: "work",
  },
  {
    name: "blacksteel",
    metal: "#303944",
    light: "#667583",
    dark: "#121920",
    edge: "#090d11",
    accent: "#e33e31",
    glass: "#556c78",
    boom: "reinforced",
    cabin: "angular",
    collars: true,
  },
  {
    name: "royal",
    metal: "#15191f",
    light: "#444c56",
    dark: "#07090c",
    edge: "#050608",
    accent: "#d5a63b",
    accentLight: "#ffe18a",
    glass: "#7d9aaa",
    boom: "royal",
    cabin: "panoramic",
    collars: true,
  },
  {
    name: "lunar",
    metal: "#dce5e8",
    light: "#ffffff",
    dark: "#778791",
    edge: "#273640",
    accent: "#4fc7e8",
    accentLight: "#d6f8ff",
    glass: "#245b80",
    boom: "aerospace",
    cabin: "capsule",
    collars: true,
    lights: true,
  },
  {
    name: "solar",
    metal: "#e7dcc0",
    light: "#fff8e7",
    dark: "#8f7650",
    edge: "#342b24",
    accent: "#d9a536",
    accentLight: "#fff0a1",
    glass: "#537f94",
    boom: "solar",
    cabin: "panoramic",
    collars: true,
  },
  {
    name: "neon",
    metal: "#1e2734",
    light: "#43526a",
    dark: "#090e18",
    edge: "#05070d",
    accent: "#22e7e3",
    accent2: "#df38ff",
    accentLight: "#d9ffff",
    glass: "#184d64",
    boom: "neon",
    cabin: "faceted",
    collars: true,
    lights: true,
  },
  {
    name: "skyhook",
    metal: "#252936",
    light: "#51576c",
    dark: "#0c0e16",
    edge: "#07080c",
    accent: "#8e51e8",
    accent2: "#d7b4ff",
    accentLight: "#f0e5ff",
    glass: "#2d3450",
    boom: "magrail",
    cabin: "visor",
    armor: true,
    collars: true,
  },
  {
    name: "orbital",
    metal: "#353d47",
    light: "#78828c",
    dark: "#11161c",
    edge: "#080b0e",
    accent: "#b88232",
    accent2: "#6fe9ff",
    accentLight: "#e1fbff",
    glass: "#2f6c83",
    boom: "orbital",
    cabin: "command",
    armor: true,
    collars: true,
    lights: true,
  },
  // 鎏金圣殿：白金塔身 + 金色装饰块，扁平插画风，与签名塔吊统一。
  {
    name: "aureate",
    metal: "#d8c69a",
    light: "#f5e9c8",
    dark: "#8f7745",
    edge: "#2e240e",
    accent: "#ffd77a",
    accentLight: "#fff6d8",
    glass: "#4a6470",
    boom: "royal",
    cabin: "panoramic",
    collars: true,
    lights: true,
  },
];

const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;");

function defs(c) {
  return `
    <defs>
      <linearGradient id="metal" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="${esc(c.light)}"/>
        <stop offset=".42" stop-color="${esc(c.metal)}"/>
        <stop offset="1" stop-color="${esc(c.dark)}"/>
      </linearGradient>
      <linearGradient id="glass" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="${esc(c.accentLight || "#d8f4ff")}"/>
        <stop offset=".18" stop-color="${esc(c.glass)}"/>
        <stop offset="1" stop-color="${esc(c.dark)}"/>
      </linearGradient>
    </defs>`;
}

function mast(c) {
  const bottom = 1200;
  const top = 205;
  const rear = `
    <path d="M${MAST_X + 12} ${top - 8}h${MAST_W}v${bottom - top}h-${MAST_W}z"
      fill="${c.dark}" stroke="${c.edge}" stroke-width="5"/>`;
  let braces = "";
  for (let y = top + 12; y < bottom - 28; y += 68) {
    braces += `
      <path d="M${MAST_X + 5} ${y}L${MAST_X + MAST_W - 5} ${y + 58}
               M${MAST_X + MAST_W - 5} ${y}L${MAST_X + 5} ${y + 58}"
        fill="none" stroke="${c.metal}" stroke-width="${c.armor ? 9 : 7}"
        stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const rails = `
    <rect x="${MAST_X}" y="${top}" width="12" height="${bottom - top}" rx="3"
      fill="url(#metal)" stroke="${c.edge}" stroke-width="4"/>
    <rect x="${MAST_X + MAST_W - 12}" y="${top}" width="12" height="${bottom - top}" rx="3"
      fill="url(#metal)" stroke="${c.edge}" stroke-width="4"/>`;
  let collars = "";
  if (c.collars) {
    for (const y of [360, 620, 880]) {
      collars += `
        <path d="M${MAST_X - 9} ${y}h${MAST_W + 18}v20h-${MAST_W + 18}z"
          fill="${c.accent || c.light}" stroke="${c.edge}" stroke-width="5"/>
        <rect x="${MAST_X - 3}" y="${y + 5}" width="${MAST_W + 6}" height="6"
          fill="${c.accentLight || c.light}" opacity=".65"/>`;
    }
  }
  let armor = "";
  if (c.armor) {
    armor = `
      <path d="M${MAST_X - 4} 222h18v952h-18zM${MAST_X + MAST_W - 14} 222h18v952h-18z"
        fill="url(#metal)" stroke="${c.edge}" stroke-width="4"/>
      <path d="M${MAST_X + 17} 250h24v170h-24zM${MAST_X + 17} 690h24v170h-24z"
        fill="${c.dark}" stroke="${c.edge}" stroke-width="4"/>`;
  }
  let lights = "";
  if (c.lights) {
    for (let y = 265; y < 1140; y += 84) {
      lights += `
        <circle cx="${MAST_X + MAST_W / 2}" cy="${y}" r="${c.name === "orbital" ? 9 : 6}"
          fill="${c.accent2 || c.accent}" stroke="${c.accentLight || "#fff"}" stroke-width="3"/>`;
    }
  }
  return `<g>${rear}${braces}${rails}${armor}${collars}${lights}</g>`;
}

function latticeBoom(c, reinforced = false) {
  let braces = "";
  const start = 205;
  const end = 688;
  const step = reinforced ? 58 : 67;
  for (let x = start; x < end - 20; x += step) {
    braces += `<path d="M${x} 151L${Math.min(x + step, end)} 210M${x} 210L${Math.min(x + step, end)} 151"
      stroke="${c.metal}" stroke-width="${reinforced ? 9 : 7}" fill="none" stroke-linecap="round"/>`;
  }
  return `
    <path d="M190 146L690 151L706 178L690 214H190z" fill="${c.dark}" stroke="${c.edge}" stroke-width="5"/>
    ${braces}
    <path d="M190 147L690 152" stroke="url(#metal)" stroke-width="${reinforced ? 14 : 11}" fill="none"/>
    <path d="M190 211L690 211" stroke="url(#metal)" stroke-width="${reinforced ? 14 : 11}" fill="none"/>
    <path d="M690 151L706 178L690 212" fill="url(#metal)" stroke="${c.edge}" stroke-width="5"/>`;
}

function boom(c) {
  if (c.boom === "magrail") {
    return `
      <path d="M187 142L676 148L707 170L697 213H187z" fill="url(#metal)"
        stroke="${c.edge}" stroke-width="7"/>
      <path d="M205 158H670L688 171L676 184H205z" fill="${c.dark}" opacity=".9"/>
      <path d="M198 211H692v22H198z" fill="${c.accent}" stroke="${c.edge}" stroke-width="5"/>
      <path d="M214 216H675" stroke="${c.accent2}" stroke-width="7" stroke-linecap="round"/>`;
  }
  if (c.boom === "solar") {
    let panels = "";
    for (let x = 230; x < 670; x += 72) {
      panels += `<path d="M${x} 139L${x + 64} 142L${x + 58} 187L${x - 5} 184z"
        fill="#163d78" stroke="#9dc8e8" stroke-width="4"/>
        <path d="M${x + 16} 141L${x + 12} 185M${x + 38} 142L${x + 34} 186"
          stroke="#6e98c3" stroke-width="2"/>`;
    }
    return `${latticeBoom(c)}${panels}`;
  }
  if (c.boom === "neon") {
    return `${latticeBoom(c, true)}
      <path d="M198 146L688 151" stroke="${c.accent}" stroke-width="13" stroke-linecap="round"/>
      <path d="M198 211H690" stroke="${c.accent2}" stroke-width="13" stroke-linecap="round"/>`;
  }
  if (c.boom === "aerospace") {
    return `${latticeBoom(c, true)}
      <path d="M205 158H674" stroke="${c.light}" stroke-width="5"/>
      <path d="M690 151l16 27-16 34" fill="${c.accent}" stroke="${c.edge}" stroke-width="4"/>`;
  }
  if (c.boom === "royal") {
    return `${latticeBoom(c, true)}
      ${Array.from({ length: 8 }, (_, i) => `<rect x="${232 + i * 58}" y="${i % 2 ? 198 : 143}"
        width="15" height="15" rx="3" fill="${c.accent}" stroke="${c.edge}" stroke-width="3"/>`).join("")}`;
  }
  if (c.boom === "orbital") {
    return `
      ${latticeBoom(c, true)}
      <path d="M205 164H664" stroke="${c.light}" stroke-width="7"/>
      <path d="M675 139l34 16v50l-34 18-12-18v-48z" fill="${c.accent}" stroke="${c.edge}" stroke-width="6"/>
      <circle cx="688" cy="181" r="10" fill="${c.dark}" stroke="${c.accentLight}" stroke-width="4"/>`;
  }
  return latticeBoom(c, c.boom === "reinforced");
}

function counterBoom(c) {
  return `
    <path d="M150 159L78 188H22v-46h56z" fill="${c.dark}" stroke="${c.edge}" stroke-width="6"/>
    <path d="M77 188L150 207" fill="none" stroke="${c.metal}" stroke-width="10"/>
    <path d="M20 133h62v68H20z" fill="url(#metal)" stroke="${c.edge}" stroke-width="6"/>
    <path d="M29 143h44" stroke="${c.light}" stroke-width="5" opacity=".7"/>`;
}

function cabin(c) {
  const frame = c.accent || c.metal;
  const common = `fill="url(#metal)" stroke="${c.edge}" stroke-width="6"`;
  if (c.cabin === "capsule") {
    return `
      <path d="M184 222h62l27 25v69l-27 28h-62z" ${common}/>
      <path d="M202 235h38l20 20v52l-20 23h-38z" fill="url(#glass)" stroke="${c.edge}" stroke-width="5"/>
      <path d="M214 239v88" stroke="${c.accentLight}" stroke-width="4"/>`;
  }
  if (c.cabin === "visor" || c.cabin === "faceted") {
    return `
      <path d="M181 220h70l29 28-8 75-27 24h-64z" ${common}/>
      <path d="M199 235h44l21 22-7 54-18 18h-40z" fill="url(#glass)" stroke="${c.edge}" stroke-width="5"/>
      <path d="M204 241l47 78" stroke="${c.accent2 || c.accent}" stroke-width="4" opacity=".8"/>`;
  }
  if (c.cabin === "command") {
    return `
      <path d="M179 216h73l32 32-4 71-29 33h-72z" fill="${c.accent}" stroke="${c.edge}" stroke-width="7"/>
      <path d="M197 231h47l23 25-4 54-20 25h-46z" fill="url(#glass)" stroke="${c.edge}" stroke-width="5"/>
      <path d="M209 237v91M246 240v81" stroke="${c.accentLight}" stroke-width="4" opacity=".75"/>`;
  }
  if (c.cabin === "panoramic") {
    return `
      <path d="M180 220h72l27 30-5 75-25 24h-69z" ${common}/>
      <path d="M197 236h47l20 22-5 56-17 19h-45z" fill="url(#glass)" stroke="${frame}" stroke-width="6"/>
      <path d="M222 238v93" stroke="${frame}" stroke-width="5"/>`;
  }
  if (c.cabin === "angular") {
    return `
      <path d="M180 221h70l25 25v80l-20 20h-75z" ${common}/>
      <path d="M197 239h44l18 17v55l-15 17h-47z" fill="url(#glass)" stroke="${c.edge}" stroke-width="5"/>`;
  }
  return `
    <path d="M181 221h72l21 24v82l-20 20h-73z" ${common}/>
    <path d="M197 239h55v88h-55z" fill="url(#glass)" stroke="${c.edge}" stroke-width="5"/>
    <path d="M225 241v84" stroke="${c.edge}" stroke-width="4"/>`;
}

function turntable(c) {
  return `
    <path d="M130 187h112v34H130z" fill="url(#metal)" stroke="${c.edge}" stroke-width="6"/>
    <path d="M140 211h91l13 22H128z" fill="${c.dark}" stroke="${c.edge}" stroke-width="5"/>
    <ellipse cx="185" cy="221" rx="48" ry="13" fill="${c.accent || c.metal}" stroke="${c.edge}" stroke-width="5"/>
    <path d="M154 118h62l23 78h-108z" fill="${c.dark}" stroke="${c.edge}" stroke-width="6"/>
    <path d="M162 127h46l14 59h-79z" fill="none" stroke="${c.metal}" stroke-width="8"/>`;
}

function base(c) {
  return `
    <path d="M116 1170h126l23 44H92z" fill="url(#metal)" stroke="${c.edge}" stroke-width="7"/>
    <path d="M76 1210h205v36H76z" fill="${c.dark}" stroke="${c.edge}" stroke-width="7"/>
    <circle cx="111" cy="1248" r="19" fill="${c.edge}"/><circle cx="111" cy="1248" r="8" fill="${c.accent || c.light}"/>
    <circle cx="246" cy="1248" r="19" fill="${c.edge}"/><circle cx="246" cy="1248" r="8" fill="${c.accent || c.light}"/>`;
}

function svg(c) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${defs(c)}
    ${mast(c)}
    ${counterBoom(c)}
    ${boom(c)}
    ${turntable(c)}
    ${cabin(c)}
    ${base(c)}
  </svg>`;
}

export async function generateTierCranes(outputRoot) {
  for (const crane of CRANE_ART_ROWS) {
    await sharp(Buffer.from(svg(crane)))
      .png()
      .toFile(path.join(outputRoot, `crane-${crane.name}.png`));
  }
}

