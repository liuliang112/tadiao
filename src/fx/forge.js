// 黑钢塔吊的「锻打命中」视觉：撞击火花、淬火蒸汽、重锤气浪。
// 纯绘制模块：只读传入参数，不读写任何游戏状态，方便单独调试或复用。
const clamp01 = (value) => Math.max(0, Math.min(1, value));

// 温度插值：heat=1 白热 → heat=0 淬火后的青黑钢。
export function heatTint(hot, cold, heat) {
  const k = clamp01(heat);
  const channel = (index) => Math.round(cold[index] + (hot[index] - cold[index]) * k);
  return `rgb(${channel(0)},${channel(1)},${channel(2)})`;
}

// 上半球放射火星：角度、起点、射程、亮度预先写死，保证每帧形状稳定不闪烁。
const WELD_RAYS = [
  { angle: -3.1416, inner: 0.35, reach: 1.10, weight: 0.55 },
  { angle: -2.7489, inner: 0.47, reach: 1.65, weight: 0.73 },
  { angle: -2.3562, inner: 0.59, reach: 1.10, weight: 0.91 },
  { angle: -1.9635, inner: 0.35, reach: 1.65, weight: 0.55 },
  { angle: -1.5708, inner: 0.47, reach: 1.10, weight: 0.73 },
  { angle: -1.1781, inner: 0.59, reach: 1.65, weight: 0.91 },
  { angle: -0.7854, inner: 0.35, reach: 1.10, weight: 0.55 },
  { angle: -0.3927, inner: 0.47, reach: 1.65, weight: 0.73 },
  { angle: 0, inner: 0.59, reach: 1.10, weight: 0.91 },
];

// 锤头砸中箱面的接触点：白热闪光 + 放射状火星，一眼看懂是「锤子砸下去」。
// 刻意不画横向弧线（旧版像一条凭空冒出的橙线）。heat 控制火星亮度与冷却。
export function weldSplash(ctx, x, y, size, alpha, spread = 1, heat = 1) {
  if (alpha <= 0.002) return;
  const h = clamp01(heat);
  ctx.save();
  ctx.lineCap = "round";
  ctx.globalAlpha = alpha;

  // 接触点白热闪光：一小团亮斑，不是一条线。
  const flash = ctx.createRadialGradient(x, y, 0.5, x, y, size * 1.25);
  flash.addColorStop(0, `rgba(255,255,246,${(0.98 * h).toFixed(3)})`);
  flash.addColorStop(0.3, `rgba(255,208,130,${(0.7 * h).toFixed(3)})`);
  flash.addColorStop(0.62, `rgba(255,112,40,${(0.3 * h).toFixed(3)})`);
  flash.addColorStop(1, "rgba(150,36,8,0)");
  ctx.fillStyle = flash;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 1.25 * spread, size * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  // 火星从接触点向外迸射，上半球为主（锤击溅射方向），末端带亮点。
  const sparkColor = heatTint([255, 140, 60], [90, 120, 130], h);
  for (const ray of WELD_RAYS) {
    const cos = Math.cos(ray.angle);
    const sin = Math.sin(ray.angle);
    const startX = x + cos * size * ray.inner;
    const startY = y + sin * size * ray.inner * 0.7;
    const endX = x + cos * size * ray.reach * spread;
    const endY = y + sin * size * ray.reach * spread * 0.7;
    ctx.strokeStyle = sparkColor;
    ctx.lineWidth = Math.max(1, size * 0.09);
    ctx.globalAlpha = alpha * h * ray.weight;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.fillStyle = "#fff3d0";
    ctx.beginPath();
    ctx.arc(endX, endY, Math.max(1, size * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 一团竖向拉长的软蒸汽：用椭圆径向渐变，而不是生硬的圆灰雾。
function steamPuff(ctx, x, y, rx, ry, coreAlpha, midAlpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, `rgba(250,253,255,${coreAlpha.toFixed(3)})`);
  gradient.addColorStop(0.5, `rgba(222,236,247,${midAlpha.toFixed(3)})`);
  gradient.addColorStop(1, "rgba(206,227,240,0)");
  ctx.fillStyle = gradient;
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 淬火蒸汽：白热钢遇冷的那一刻，两侧「滋」地喷出白色蒸汽刃，随后翻卷上升消散。
// 其余塔吊都是「发光」，只有黑钢是「冒汽」，这是它独有的物理质感。
export function quenchPlume(ctx, x, y, size, alpha, progress) {
  if (alpha <= 0.002) return;
  ctx.save();
  const rise = clamp01(progress);

  // ① 淬火瞬间：钢口两侧横向喷出的两股蒸汽刃，快进快出。
  if (rise < 0.36) {
    const burst = Math.min(1, rise / 0.1) * Math.max(0, (0.36 - rise) / 0.26);
    for (const dir of [-1, 1]) {
      steamPuff(
        ctx,
        x + dir * size * (0.45 + rise * 1.6),
        y - size * 0.12 - rise * size * 0.34,
        size * (0.7 + rise * 1.3),
        size * (0.16 + rise * 0.16),
        alpha * burst * 0.72,
        alpha * burst * 0.29,
      );
    }
  }

  // ② 上升蒸汽：八团竖向拉长的软蒸汽错落翻卷，越高越大越淡。
  const puffs = 8;
  for (let i = 0; i < puffs; i += 1) {
    const q = (i + 0.5) / puffs;
    const local = clamp01((rise - q * 0.24) / (1 - q * 0.24));
    if (local <= 0) continue;
    const a = alpha * (1 - local) * (1 - local) * (0.52 - q * 0.2);
    if (a <= 0.004) continue;
    steamPuff(
      ctx,
      x + Math.sin(i * 2.6 + rise * 3.2) * size * (0.22 + q * 0.7),
      y - size * (0.12 + q * 1.9) - local * size * 1.4,
      size * (0.36 + q * 0.62 + local * 0.4),
      size * (0.5 + q * 0.85 + local * 0.65),
      a,
      a * 0.45,
    );
  }

  // ③ 蒸汽里未熄的余烬：随淬火推进向上飘、逐渐熄灭。
  const ember = Math.max(0, 1 - rise * 1.5);
  ctx.fillStyle = "#ff9a4a";
  for (let i = 0; i < 4 && ember > 0.02; i += 1) {
    ctx.globalAlpha = alpha * ember * 0.85;
    ctx.beginPath();
    ctx.arc(
      x + Math.sin(i * 3.1 + rise * 4) * size * 0.8,
      y - size * (0.3 + rise * (0.8 + i * 0.25)),
      1 + (i % 2) * 0.6,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

// 一圈粗厚的气流带：内缘橙红、外缘白热，两端留极小缺口，避免变成均匀发光圆环。
function airBand(ctx, rin, rout, a0, a1, fade) {
  const gradient = ctx.createRadialGradient(0, 0, rin, 0, 0, rout);
  gradient.addColorStop(0, `rgba(255,96,32,${(fade * 0.18).toFixed(3)})`);
  gradient.addColorStop(0.28, `rgba(255,140,56,${(fade * 0.78).toFixed(3)})`);
  gradient.addColorStop(0.62, `rgba(255,226,170,${(fade * 0.96).toFixed(3)})`);
  gradient.addColorStop(0.86, `rgba(255,252,240,${fade.toFixed(3)})`);
  gradient.addColorStop(1, "rgba(255,246,222,0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, rout, a0, a1);
  ctx.arc(0, 0, rin, a1, a0, true);
  ctx.closePath();
  ctx.fill();
}

// 每 5 次锤击的加强：一记重锤把箱面砸出一圈又粗又亮的强气浪，向四周扩散。
// 12 段近连续厚气流带 + 波前厚弧 + 翻卷气流 + 径向推力线 + 触发白核 + 滞后余波 + 掀起火星，
// 做出「空气被锤头狠狠推开」的体积感；刻意不做细的均匀闭合发光环。
export function hammerShock(ctx, x, y, progress, alpha) {
  if (alpha <= 0.002 || progress <= 0 || progress >= 1) return;
  const p = clamp01(progress);
  const ease = 1 - (1 - p) * (1 - p);       // 先猛后缓的冲击波锋面
  const radius = 16 + ease * 150;           // 波前半径 16 → 166，扩散更远
  const band = 62 * (1 - p * 0.48) + 12;    // 气浪厚度 74 → 42，粗大厚实
  const fade = alpha * (1 - p * 0.32);      // 消散更慢，后期仍明显
  const rin = Math.max(3, radius - band);
  const rout = radius + band * 0.42;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.68);                       // 沿箱面透视压扁，但保留体积

  // ① 厚气流带：12 段近连续（每段留极小缺口），白热波锋在外、橙红在内。
  const segments = 12;
  for (let i = 0; i < segments; i += 1) {
    const a0 = (Math.PI * 2 * i) / segments + 0.012 + p * 0.1;
    const a1 = a0 + (Math.PI * 2 / segments) * 0.94;
    const wobble = 1 + Math.sin(i * 2.1 + p * 4) * 0.06;
    airBand(ctx, rin * wobble, rout * wobble, a0, a1, fade);
  }

  // ② 波前锋面：厚白热弧压在外缘，是空气壁最亮的部分。
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i += 1) {
    const a0 = (Math.PI * 2 * i) / 9 + 0.06 + p * 0.16;
    ctx.strokeStyle = `rgba(255,253,246,${(fade * 0.95).toFixed(3)})`;
    ctx.lineWidth = Math.max(2, 12 * (1 - p * 0.6));
    ctx.beginPath();
    ctx.arc(0, 0, rout - band * 0.08, a0, a0 + (Math.PI * 2 / 9) * 0.62);
    ctx.stroke();
  }

  // ③ 翻卷气流：外缘厚弧向内回卷，制造翻滚层次，避免平滑光圈。
  for (let i = 0; i < 7; i += 1) {
    const a = (Math.PI * 2 * i) / 7 + p * 0.5;
    ctx.strokeStyle = `rgba(255,214,166,${(fade * 0.7).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.5, 5 * (1 - p * 0.5));
    ctx.beginPath();
    ctx.arc(0, 0, rout + band * 0.14, a - 0.34, a + 0.18);
    ctx.stroke();
  }

  // ④ 径向推力线：只在气流段的后缘冲出细线，长短不齐，不做等距车轮辐条。
  for (let i = 0; i < 9; i += 1) {
    if (i % 3 === 1) continue; // 留空档，打散规整感
    const a = (Math.PI * 2 * i) / 9 + 0.1 + p * 0.2 + Math.sin(i * 4.3) * 0.09;
    const reach = (0.45 + (i % 3) * 0.22) * band;
    ctx.strokeStyle = `rgba(255,190,120,${(fade * 0.5).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, 2.6 * (1 - p * 0.5));
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (radius - reach * 0.5), Math.sin(a) * (radius - reach * 0.5));
    ctx.lineTo(Math.cos(a) * (radius + reach * 0.6), Math.sin(a) * (radius + reach * 0.6));
    ctx.stroke();
  }

  // ⑤ 触发瞬间白核：刚炸开时中心一团白热闪光，随后被气浪带推开。
  if (p < 0.32) {
    const k = 1 - p / 0.32;
    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, band * 1.5);
    core.addColorStop(0, `rgba(255,255,250,${(alpha * k * 0.95).toFixed(3)})`);
    core.addColorStop(0.5, `rgba(255,232,190,${(alpha * k * 0.5).toFixed(3)})`);
    core.addColorStop(1, "rgba(255,180,110,0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, band * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // ⑥ 滞后余波：慢半拍的第二圈（分段），让这一锤很重、有余响。
  const p2 = Math.max(0, p - 0.2);
  if (p2 > 0) {
    const r2 = 16 + (1 - (1 - p2) * (1 - p2)) * 180;
    ctx.strokeStyle = `rgba(255,232,196,${(alpha * (1 - p2) * 0.5).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, 6 * (1 - p2));
    for (let i = 0; i < 8; i += 1) {
      const a0 = (Math.PI * 2 * i) / 8 + p2 * 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, r2, a0, a0 + 0.5);
      ctx.stroke();
    }
  }

  // ⑦ 被气浪掀起的火星：沿外缘抛出，说明气浪是砸出来的。
  ctx.fillStyle = `rgba(255,224,170,${(fade * 0.95).toFixed(3)})`;
  for (let i = 0; i < 12; i += 1) {
    const a = (Math.PI * 2 * i) / 12 + p * 0.6;
    const fall = rout + Math.sin(i * 2.3) * band * 0.9;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * fall, Math.sin(a) * fall, Math.max(1, 3.2 * (1 - p)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
