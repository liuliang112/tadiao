import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { SCENES, TowerBuildGame } from "../src/game.js";
import { paintSceneBackdrop } from "../vendor/wx-canvas-kit/src/backdrop.js";
import { CRANE_CATALOG, skinById, craneById, backgroundById } from "../src/catalog.js";

test("the capsule top gap shares the sky gradient instead of a flat dark block", () => {
  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../vendor/wx-canvas-kit/src/backdrop.js"), "utf8");
  assert.match(source, /const viewTopPx = offsetY \* dpr;/);
  assert.match(source, /ctx\.createLinearGradient\(0, viewTopPx, 0, canvas\.height\)/);
  assert.doesNotMatch(source, /style\?\.top \|\| "#8ec8ee"/);
});

test("opaque sub-pages paint a solid backdrop so the clipped capsule gap cannot leak the home scene", () => {
  const calls = [];
  const ctx = {
    fillRect: (...args) => calls.push({ style: ctx.fillStyle, rect: args }),
  };
  const view = {
    canvas: { width: 780, height: 1386 },
    artwork: null,
    height: 0,
    pixelRatio: 2,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
    style: { spriteIndex: 0 },
    zone: { top: "#8ec8ee", bottom: "#bfe3f6" },
  };
  paintSceneBackdrop(ctx, { ...view, solidColor: "#14262f" });
  assert.deepEqual(calls, [{ style: "#14262f", rect: [0, 0, 780, 1386] }]);

  // 不传纯色时仍走原来的渐变/背景图逻辑，不影响首页与游戏内画面。
  calls.length = 0;
  ctx.createLinearGradient = () => ({ addColorStop: () => {} });
  paintSceneBackdrop(ctx, view);
  assert.ok(calls.length > 0, "normal backdrop must still paint");
});

test("opaque screens skip the whole game scene so no crane can leak through the capsule gap", () => {
  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/game.js"), "utf8");
  const render = source.slice(source.indexOf("render() {"), source.indexOf("  paintBackdrop(ctx, solidColor) {"));
  // solid 分支必须在画塔吊/天空之前 return，且把 onPaint 绘制夹在应用变换之后。
  assert.match(render, /const solid = this\.hooks\?\.backdropColor\?\.\(\);/);
  const at = render.indexOf("if (solid) {");
  const restoreAt = render.indexOf("ctx.restore();", at);
  const solidBranch = render.slice(at, render.indexOf("return;", restoreAt) + "return;".length);
  assert.match(solidBranch, /this\.hooks\.onPaint\(ctx\)/);
  assert.match(solidBranch, /\n\s*ctx\.restore\(\);\n\s*return;/);
  assert.doesNotMatch(solidBranch, /this\.drawCrane\(|this\.drawSky\(|this\.drawTower\(/,
    "opaque branch must not draw any scene element");
});

test("a watched ad grants one extra continue after the free one", () => {
  let continues = 0;
  const game = Object.create(TowerBuildGame.prototype);
  Object.assign(game, {
    state: "over",
    usedContinue: false,
    adContinueUsed: false,
    assisted: false,
    angle: 0.16,
    targetAngle: 0.12,
    hookAngularSpeed: 0.7,
    dropBox: { x: 1 },
    height: 9,
    cleanHeight: 9,
    score: 900,
    demoMode: false,
    hooks: { onContinue: () => { continues += 1; } },
  });

  game.continueGame({ rewarded: true });
  assert.equal(game.state, "over");
  game.continueGame();
  assert.equal(game.state, "swing");

  game.state = "over";
  game.continueGame({ rewarded: true });
  assert.equal(game.adContinueUsed, true);
  assert.equal(game.state, "swing");

  game.state = "over";
  game.continueGame({ rewarded: true });
  assert.equal(game.state, "over");
  assert.equal(continues, 2);
});

test("a failed run can continue exactly once", () => {
  let continues = 0;
  const game = Object.create(TowerBuildGame.prototype);
  Object.assign(game, {
    state: "over",
    usedContinue: false,
    assisted: false,
    angle: 0.16,
    targetAngle: 0.12,
    hookAngularSpeed: 0.7,
    dropBox: { x: 1 },
    height: 9,
    cleanHeight: 9,
    score: 900,
    demoMode: false,
    hooks: { onContinue: () => { continues += 1; } },
  });

  game.continueGame();
  assert.equal(game.state, "swing");
  assert.equal(game.usedContinue, true);
  assert.equal(game.assisted, true);
  assert.equal(game.dropBox, null);
  assert.equal(continues, 1);

  game.state = "over";
  game.continueGame();
  assert.equal(game.state, "over");
  assert.equal(continues, 1);
});

test("three-layer signature fx render on every crane without touching game state", () => {
  const noop = () => {};
  const ctx = {};
  for (const k of ["save", "restore", "beginPath", "moveTo", "lineTo", "arc", "ellipse",
    "quadraticCurveTo", "bezierCurveTo", "closePath", "translate", "rotate", "stroke", "fill",
    "fillRect", "strokeRect", "clearRect", "rect", "clip", "scale", "setTransform", "fillText", "strokeText"]) ctx[k] = noop;
  for (const k of ["fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin",
    "globalAlpha", "shadowBlur", "shadowColor", "filter", "font", "textAlign"]) ctx[k] = "";
  // 星云命中特效用径向渐变画星云光晕。
  ctx.createRadialGradient = () => ({ addColorStop: noop });
  ctx.createLinearGradient = () => ({ addColorStop: noop });
  const ids = [
    "glacier", "sakura", "abyss", "volt", "jade", "nebula",
    "steampunk", "phoenix", "nano",
  ];
  for (const id of ids) {
    const style = CRANE_CATALOG.find((item) => item.id === id);
    const game = Object.create(TowerBuildGame.prototype);
    Object.assign(game, {
      craneStyle: { ...style, fill: style.fill, edge: style.edge },
      worldTime: 1.3,
      state: "swing",
    });
    assert.doesNotThrow(() => {
      game.drawCraneAmbient(ctx);
      game.drawSignatureRope(ctx, { x: 196, y: 116 }, { x: 210, y: 300 });
      game.drawSignatureAim(ctx, id, 210, 300);
      game.drawSignatureFx(ctx, id, style.accent, 0.5, 0.6);
      // 连击命中升级层：1/3/5/10 四档越高越强，纯绘制不抛错。
      for (const stage of [1, 2, 3, 4]) game.drawComboImpactBoost(ctx, id, stage, 0.5, 0.6, 210, 300);
      // 塔顶发射类命中特效：不抛错，且在超出时间窗后直接返回。
      if (id === "volt") {
        for (const tier of [0, 1, 2]) game.drawVoltBolt(ctx, 210, 300, 0.8, tier);
        for (const life of [1, 0.8, 0.5, 0.1]) game.drawVoltStorm(ctx, 210, 300, life);
      }
      if (id === "nebula") {
        for (const stage of [0, 1, 2, 3, 4]) game.drawNebulaBeam(ctx, 210, 300, 0.8, stage);
        for (const life of [1, 0.8, 0.5, 0.1]) game.drawNebulaCollapse(ctx, 210, 300, life);
      }
      // 黑钢塔顶发射加强：钢流锻打，按连击三档绘制。鎏金圣殿的圣光柱激光已移除。
      if (id === "blacksteel") { for (const tier of [0, 1, 2]) game.pourMoltenStream(ctx, 210, 300, 0.8, tier); }
    }, id);
  }
});

test("tower-top launch fx stay in the render layer only", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  for (const name of ["drawNebulaBeam", "pourMoltenStream"]) {
    const start = source.indexOf(`${name}(ctx, landX, landY, life`);
    assert.ok(start >= 0, `${name} exists`);
    const body = source.slice(start, source.indexOf("\n  }\n", start));
    // 发射特效只读 life 派生的 t/p，不读写任何游戏状态字段。
    assert.doesNotMatch(body, /this\.(blocks|height|stability|score|angle|dropBox|perfectChain|state)/);
    assert.match(body, /if \(t > 0\.\d+\) return/);
  }
  // 星云能量射线必须始终是一条直线；强化靠加粗 + 逐级变暗到近黑 + 空间涟漪，不分股、不画螺旋弧线。
  const nebula = source.slice(
    source.indexOf("drawNebulaBeam(ctx, landX, landY, life, tier = 0)"),
    source.indexOf("// 常驻底效：只环绕左侧塔身"),
  );
  assert.match(nebula, /const strands = 1/);
  assert.match(nebula, /始终只有一条直线射线/);
  assert.match(nebula, /逐级加粗/);
  assert.match(nebula, /变成暗黑色|转深紫近黑/);
  assert.match(nebula, /空间涟漪/);
  assert.match(nebula, /ctx\.lineTo\(b\.x, b\.y\)/);
  assert.doesNotMatch(nebula, /quadraticCurveTo|swirl|spiral/);
  assert.match(nebula, /const rings = 3 \+ level/);
});

test("only blacksteel keeps a tower-top launch; aureate laser is removed", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  // 黑钢保留塔顶钢流锻打；鎏金圣殿的白色圣光柱按用户要求移除，不再登记发射分支。
  assert.match(source, /id === "blacksteel"\) this\.pourMoltenStream\(ctx, fxX, fxY, fx\.life, comboTier\)/);
  assert.doesNotMatch(source, /drawSanctumBeam/);
  assert.match(source, /鎏金圣殿的塔顶圣光柱激光已按用户要求移除/);
  const forgeStart = source.indexOf("  pourMoltenStream(ctx, landX, landY, life");
  const forge = source.slice(forgeStart, source.indexOf("// 蒸汽铁师瞄准", forgeStart));
  assert.match(forge, /自然下垂成弧/); // 熔流是有重力的弧线，不是僵直斜线
  assert.match(forge, /炉口火光/);
  assert.match(forge, /落点只做「送料」/); // 钢流只送料，铁匠由落箱命中层统一画一次，避免同帧两个铁匠
  assert.match(forge, /ventQuenchSteam/); // 钢流砸中也要淬火，不只是白热锻缝
  assert.doesNotMatch(forge, /paintSmithFigure/); // 塔顶钢流段不画铁匠
  // 落箱日冕 sanctumBurst 仍保留，属于落稳特效、不是激光。
  assert.match(source, /impact === "sanctumBurst"/);
});

test("blacksteel forge effects use one unique impact mark instead of repeated sparks", () => {
  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/game.js"), "utf8");
  const between = (from, to, startAt = 0) => {
    const a = source.indexOf(from, startAt);
    assert.ok(a >= 0, from);
    const b = source.indexOf(to, a);
    assert.ok(b > a, to);
    return source.slice(a, b);
  };
  // 主角是打铁匠，配以撞击火花(白热闪光+放射火星) + 淬火蒸汽；都是黑钢独有方法。
  // 命中三件套已拆到 src/fx/forge.js，铁匠本体仍在主类里，两块一起检查。
  const fxSource = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/fx/forge.js"), "utf8");
  const smith = between("  paintSmithFigure(ctx, x, y, size, alpha, swing) {", "  drawCelebrationBirds(ctx");
  const mark = `${fxSource}\n${smith}`;
  assert.match(mark, /heatTint/); // 火星颜色随温度冷却
  assert.match(mark, /放射状火星/); // 撞击点迸射，不是横向弧线
  assert.doesNotMatch(mark, /quadraticCurveTo\(x, y \+ size \* 0\.24/); // 旧锻缝弧线已删
  assert.match(mark, /quenchPlume/); // 淬火蒸汽：其他塔吊没有的"冒汽"质感
  assert.match(mark, /蒸汽刃/); // 淬火瞬间两侧喷出的白汽刃，不是圆灰雾
  assert.match(mark, /paintSmithFigure/); // 打铁匠是主角：侧脸+络腮胡+护目镜+围裙+大锤
  assert.match(mark, /蓬松络腮胡/); // 可爱精致的络腮胡，分绺+高光
  assert.match(mark, /护目镜/);
  assert.match(mark, /皮围裙/);
  assert.match(mark, /挥锤臂/);
  assert.match(mark, /侧脸 profile/); // 侧脸朝右（对着箱子），不是正脸朝用户
  assert.match(mark, /腮红/); // 圆润可爱
  // 加强重定义：每 5 次锤击砸出一圈强气浪向四周扩散，柔边环带/翻卷气流/滞后余波，不读游戏状态。
  assert.match(mark, /hammerShock/);
  assert.match(mark, /向四周扩散/);
  assert.match(mark, /翻卷气流/);
  assert.match(mark, /滞后余波/);
  assert.match(mark, /const angle = -2\.2 \+ s \* 3\.0/); // 侧身抡锤砸向箱面
  assert.doesNotMatch(mark, /drawForgeHammer/); // 抽象锤影已删除
  assert.doesNotMatch(mark, /drawComboMotif/);
  // 纯视觉约束：三个新方法只消费传入参数，绝不读写判定状态。
  assert.doesNotMatch(mark, /this\.(blocks|height|score|perfectChain|angle|state|craneFx)\b/);
  // 吊臂公共 spark 流光对黑钢关闭；专属分支只留暗红熔渣。
  const flair = between("  drawCraneFlair(ctx) {", "  drawCrane(ctx) {");
  assert.match(flair, /if \(id !== "blacksteel"\)/);
  const forgeFlair = between('} else if (id === "blacksteel") {', '} else if (id === "aureate") {', source.indexOf("  drawCraneFlair(ctx) {"));
  assert.doesNotMatch(forgeFlair, /drawComboMotif/);
  // 箱顶命中：打铁匠是主角，举锤砸下+锻缝火星，不再是同心环 + 12 枚四芒火星。
  const hammer = between('impact === "forgeHammer"', 'impact === "sanctumBurst"', source.indexOf("  drawSignatureFx(ctx, id, accent"));
  assert.match(hammer, /stampWeldScar/);
  assert.match(hammer, /paintSmithFigure/); // 铁匠只在落箱命中这一层出现
  assert.match(hammer, /paintSmithFigure\(ctx, -BOX \* 0\.78, -BOX \* 0\.3, 92/); // 站位在箱子左侧（用户指定区域）
  assert.match(hammer, /strikeY = -BOX \* 0\.5/); // 撞击点在箱子上表面，与锤头落点重合
  assert.match(hammer, /this\.height % 5 === 0/); // 加强 = 每 5 次锤击触发气浪，不再靠连击档位放大
  assert.match(hammer, /blastAnvilShock\(ctx, strikeX, strikeY, wp/); // 气浪从锤点向外扩散
  assert.doesNotMatch(hammer, /const boost =|tier \* 0\.14/); // 旧的连击 boost 已移除
  assert.doesNotMatch(hammer, /drawComboMotif|const rings|ctx\.ellipse\(0, 0, r/);
  // 连击进化：加宽同一道锻缝，不重复画铁匠。
  const evoStart = source.indexOf("  drawComboEvolutionForm(ctx, id, tier");
  const forgeEvo = between('} else if (id === "blacksteel") {', '} else if (id === "aureate") {', evoStart);
  assert.match(forgeEvo, /stampWeldScar/);
  assert.doesNotMatch(forgeEvo, /drawComboMotif|ctx\.ellipse|paintSmithFigure/);
  // 塔顶钢流落点沿用同一符号，保留发射加强但不再叠第二套环、不重复画铁匠。
  const forgeStrike = between("  pourMoltenStream(ctx, landX", "// 蒸汽铁师瞄准");
  assert.match(forgeStrike, /落点只做「送料」/);
  assert.match(forgeStrike, /stampWeldScar/);
  assert.match(forgeStrike, /ventQuenchSteam/);
  assert.doesNotMatch(forgeStrike, /paintSmithFigure/);
  assert.doesNotMatch(forgeStrike, /const rings =|drawComboMotif/);
  // 专属是符号本身，不是把公共 spark 换个转速：数据源不再指向 spark。
  assert.match(source, /blacksteel:\s*\{[^}]*motif:\s*"forgeSlag"/);
  assert.doesNotMatch(source, /blacksteel:\s*\{[^}]*motif:\s*"spark"/);
});

test("blacksteel shockwave fires on every fifth hammer strike only", () => {
  const noop = () => {};
  const ctx = {};
  for (const k of ["save", "restore", "beginPath", "moveTo", "lineTo", "arc", "ellipse",
    "quadraticCurveTo", "bezierCurveTo", "closePath", "translate", "rotate", "stroke", "fill",
    "scale", "fillText"]) ctx[k] = noop;
  ctx.createRadialGradient = () => ({ addColorStop: noop });
  ctx.createLinearGradient = () => ({ addColorStop: noop });
  const game = Object.create(TowerBuildGame.prototype);
  let waves = 0;
  game.blastAnvilShock = () => { waves += 1; };
  // 锤头接触箱面之后(progress>0.3)才触发气浪；第 5/10 次落箱各一次，其他次数没有。
  for (const height of [1, 2, 3, 4, 5, 6, 9, 10]) {
    game.height = height;
    game.drawSignatureFx(ctx, "blacksteel", "#ff5a2e", 0.6, 0.8, 0);
  }
  assert.equal(waves, 2);
  // 锤头还没碰到箱面(progress<=0.3)时不出气浪。
  waves = 0;
  game.height = 5;
  game.drawSignatureFx(ctx, "blacksteel", "#ff5a2e", 0.2, 0.8, 0);
  assert.equal(waves, 0);
  // 气浪绘制方法本身只消费参数，多个扩散进度都能安全渲染。
  for (const p of [0.05, 0.3, 0.6, 0.99]) {
    assert.doesNotThrow(() => TowerBuildGame.prototype.blastAnvilShock.call(game, ctx, 0, 0, p, 0.7));
  }
});

test("tower-top perfectChain ring removed; perfectChain feedback lives only in themed impact boost", () => {
  const noop = () => {};
  const ctx = {};
  for (const k of ["save", "restore", "beginPath", "moveTo", "lineTo", "arc", "ellipse",
    "quadraticCurveTo", "bezierCurveTo", "closePath", "translate", "rotate", "stroke", "fill",
    "fillRect", "strokeRect", "clearRect", "rect", "clip", "scale", "setTransform", "fillText", "strokeText"]) ctx[k] = noop;
  for (const k of ["fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin",
    "globalAlpha", "shadowBlur", "shadowColor", "filter", "font", "textAlign"]) ctx[k] = "";
  ctx.createLinearGradient = () => ({ addColorStop: noop });
  ctx.createRadialGradient = () => ({ addColorStop: noop });

  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/game.js"), "utf8");
  // 塔顶连击环方法已彻底移除，render 不再调用它——避免上方光环+白三角与落箱命中重复。
  assert.doesNotMatch(source, /drawCelebration\(ctx\)/);
  assert.doesNotMatch(source, /this\.drawCelebration\(/);
  // 连击反馈只由落箱命中的升级层承担，且保持每套塔吊自己的主题色（非白色）。
  const boostStart = source.indexOf("drawComboImpactBoost(ctx, id, tier");
  const boost = source.slice(boostStart, source.indexOf("\n  }\n", boostStart));
  assert.match(boost, /COMBO_THEME\[id\]/);
  assert.match(boost, /globalCompositeOperation = "source-over"/);
  assert.doesNotMatch(boost, /strokeStyle = "#ffffff"/);
  // 连击反馈靠特效本身进化，彻底移除常驻数字徽章（用户不要 ×N）。
  assert.doesNotMatch(source, /badgeX|badgeY|badgeR/);
  assert.doesNotMatch(source, /const label = `×\$\{perfectChain\}`/);
  // 四档节奏 1/3/5/10；冰川按示例分级，其他塔吊只借用思路不硬搬冰鸟。
  assert.match(source, /perfectChain >= 10 \? 4 : perfectChain >= 5 \? 3 : perfectChain >= 3 \? 2 : perfectChain >= 1 \? 1 : 0/);
  assert.match(source, /完美连击 ×3/);
  assert.match(source, /paintMastChargeBand\(ctx, id, stage/);
  assert.match(source, /蓝色六角雪花＋白色亮芯向外爆发/);
  assert.match(source, /10 连虚影：/);
  assert.match(source, /id === "glacier"/);
  assert.match(source, /冰凤凰/);
  // 假折线冰霜轨迹已移除，改为连续冰雾光带＋小冰晶。
  assert.match(source, /连续的主题光带/);
  assert.doesNotMatch(source, /冰霜刺线/);
  // 冰凤凰三帧扇翅：中→上→中→下循环＋交叉淡变＋残影，独立短生命周期保证自动演示可见。
  assert.match(source, /icePhoenixSprite/);
  assert.match(source, /icePhoenixUp/);
  assert.match(source, /icePhoenixDown/);
  const phantom = source.slice(source.indexOf("  drawComboPhantom(ctx, id, theme"), source.indexOf("  drawSignatureFx(ctx, id, accent"));
  assert.match(phantom, /const seq = \[0, 1, 0, 2\]/);
  assert.match(phantom, /交叉淡变/);
  assert.match(phantom, /残影/);
  assert.match(phantom, /缓入缓出的单峰包络/);
  // 上升 → 箱边悬停 → 继续上升淡出，落点锚定当前塔顶箱子。
  assert.match(phantom, /三段轨迹/);
  assert.match(phantom, /baseY \+ 140/);
  assert.match(phantom, /baseY - 108 \+ Math\.sin/);
  assert.match(phantom, /baseY - 108 - e \* 280/);
  assert.match(source, /this\.towerTopX\(\), this\.towerTopScreenY\(\)/);
  assert.match(source, /this\.chainEcho = \{ id: this\.craneStyle\.id, life: span, total: span, background: backgroundTheme \}/);
  // 冰/火凤凰每满 5 连触发背景幻影，其他塔吊仍每满 10 连触发小虚影。
  assert.match(source, /const milestone = backgroundTheme \? 5 : 10/);
  assert.match(source, /this\.perfectChain % milestone === 0/);
  assert.match(source, /this\.drawComboPhantomSweep\(ctx\)/);
  // 冰/火凤凰 5 连：整幅背景里的巨大幻影特写，静止不动只忽隐忽现；与塔顶小虚影互斥。
  const bgPhantom = source.slice(source.indexOf("  drawBackgroundPhantom(ctx) {"), source.indexOf("  drawComboPhantomSweep(ctx) {"));
  assert.match(bgPhantom, /fx\?\.background/);
  assert.match(bgPhantom, /icePhoenixGrand/);
  assert.match(bgPhantom, /phoenixGrand/);
  assert.match(bgPhantom, /绝不飞行/);
  assert.match(bgPhantom, /忽隐忽现/);
  assert.match(bgPhantom, /放大到头部占画面重点/);
  assert.match(bgPhantom, /const breathe = 0\.5 \+ 0\.5 \* Math\.sin/);
  assert.match(bgPhantom, /const shimmer = 0\.78 \+ 0\.22 \* Math\.sin/);
  assert.match(bgPhantom, /const cx = W \* 0\.5/);
  assert.match(bgPhantom, /const cy = H \* 0\.44 \+ \(0\.5 - headFrac\) \* h/);
  assert.match(source, /if \(!fx \|\| fx\.background\) return;/);
  assert.ok(source.indexOf("this.drawBackgroundPhantom(ctx);") < source.indexOf("this.drawCrane(ctx);"));
  // HUD 层数固定在屏幕坐标：drawHud 开头复位到视图基准变换，避免特效残留 translate 把层数推到下方。
  const hud = source.slice(source.indexOf("  drawHud(ctx) {"), source.indexOf("\n  }\n}", source.indexOf("  drawHud(ctx) {")));
  assert.match(hud, /ctx\.setTransform\(hudScale/);
  assert.match(hud, /ctx\.save\(\)/);
  assert.match(hud, /ctx\.restore\(\)/);
  // drawComboPhantom 不得出现连续两次 ctx.save 导致画布状态逐帧泄漏。
  assert.doesNotMatch(phantom, /ctx\.save\(\);\s*\n\s*ctx\.globalCompositeOperation = "source-over";\s*\n\s*ctx\.save\(\)/);
  // 冰晶箱皮不得屏蔽塔吊皮肤的瞄准/命中特效，且护盾先画、塔吊特效后画。
  assert.doesNotMatch(source, /if \(!box \|\| this\.skin\.id === "frost"\) return;/);
  assert.doesNotMatch(source, /this\.skin\.id === "frost" && fx\.mode === "hit"/);
  assert.ok(source.indexOf("this.drawFrostShield(ctx);") < source.indexOf("this.drawCraneFx(ctx);"));
  // 塔吊↔箱子全程联动：吊臂/吊钩装饰 + 下落轨迹尾迹，凤凰为金红火焰/金色弧线。
  assert.match(source, /this\.drawDropTrail\(ctx\);/);
  assert.match(source, /this\.drawCraneFlair\(ctx\);/);
  const trail = source.slice(source.indexOf("drawDropTrail(ctx) {"), source.indexOf("drawVoltBolt(ctx, landX, landY, life"));
  assert.match(trail, /id === "phoenix"/);
  assert.match(trail, /金色火焰丝/);
  const flair = source.slice(source.indexOf("drawCraneFlair(ctx) {"), source.indexOf("drawCrane(ctx) {"));
  // 用户要求：塔臂不点火，常驻火焰移除；只在吊钩留极淡火种，浴火留给落箱连击。
  assert.doesNotMatch(flair, /金红火焰沿吊臂奔涌|吊钩悬一团火簇/);
  assert.match(flair, /塔臂不点火/);
  assert.match(flair, /this\.hookPosition\(\)/);

  // 每套塔吊都有专属的连击进化形态，且闪电随连击由蓝白→紫雷暴→雷神暴质变。
  const evoStart = source.indexOf("drawComboEvolutionForm(ctx, id, tier");
  const evo = source.slice(evoStart, source.indexOf("  drawSignatureFx(ctx, id, accent", evoStart));
  for (const crane of CRANE_CATALOG) assert.match(evo, new RegExp(`id === "${crane.id}"`), crane.id);
  // 凤凰按参考图浴火重生：命中层直接换成浑身火焰的凤凰素材（火在羽毛上），
  // 连击层只叠白热羽缘光＋向上飘的火星，绝不再画环绕的三角火圈/锥形火苗。
  assert.match(evo, /浴火重生/);
  assert.match(evo, /浑身火焰/);
  assert.doesNotMatch(evo, /贴着羽缘的短火苗/);
  assert.doesNotMatch(evo, /环绕凤身的浴火火苗/);
  assert.doesNotMatch(evo, /createLinearGradient\(ringX/);
  const phoenixEvo = evo.slice(evo.indexOf('id === "phoenix"'), evo.indexOf('id === "volt"'));
  assert.match(phoenixEvo, /phoenixEmberArt/);
  assert.match(phoenixEvo, /向上飘散/);
  // 升级层对凤凰跳过双层冲击环＋环绕符号（用户：那是假火圈，不是身上冒火）。
  const boostBody = source.slice(boostStart, source.indexOf("  drawComboEvolutionForm", boostStart));
  assert.match(boostBody, /isBlazeBody = id === "phoenix"/);
  assert.match(boostBody, /hasOwnWeldMark = id === "blacksteel"/);
  assert.match(boostBody, /if \(!isBlazeBody && !hasOwnWeldMark\)/);
  // 命中剪影：连续完美时改用浴火素材，且不画落点火环。
  assert.match(source, /phoenixEmberArt \|\| this\.assets\?\.phoenixSprite/);
  assert.doesNotMatch(source, /impact === "phoenixBurst"[^\n]*\n[^\n]*\n[^\n]*ring = /);
  const volt = source.slice(
    source.indexOf("drawVoltBolt(ctx, landX, landY, life, tier = 0)"),
    source.indexOf("// 熔岩命中："),
  );
  assert.match(volt, /const stages = \[/);
  assert.match(volt, /tier === 2 \? \(stage\.gold \|\| stage\.hot\)/);
  assert.match(volt, /if \(tier >= 1 && p < 0\.18\)/);

  // 每套塔吊的升级层与进化形态都能绘制，且主题主色各不相同。
  const seenColors = new Set();
  for (const crane of CRANE_CATALOG) {
    let firstStroke = "";
    const captureCtx = Object.create(ctx);
    Object.defineProperty(captureCtx, "strokeStyle", {
      set(v) { if (!firstStroke) firstStroke = v; }, get() { return firstStroke; },
    });
    const game = Object.create(TowerBuildGame.prototype);
    assert.doesNotThrow(() => game.drawComboImpactBoost(captureCtx, crane.id, 4, 0.5, 0.7, 210, 300), crane.id);
    assert.doesNotThrow(() => game.drawComboEvolutionForm(ctx, crane.id, 4, 0.5, 0.7), crane.id);
    seenColors.add(firstStroke);
  }
  assert.ok(seenColors.size >= 6, `distinct themed colors expected, got ${seenColors.size}`);
  assert.ok(![...seenColors].some((c) => /255,\s*255,\s*255/.test(c)), "升级环色不得是白色");
});

test("auto-play stacks perfectly and scene jump reaches every altitude zone", () => {
  // 自动演示：开启后进入 swing/demo 状态，落箱瞄准塔顶正中（perfectChain 可连续累积）。
  const game = Object.create(TowerBuildGame.prototype);
  game.hooks = {};
  game.canvas = null;
  game.emit = () => {};
  game.nowMs = () => 0;
  game.scheduleFrame = () => {};
  game.render = () => {};
  TowerBuildGame.prototype.reset.call(game);
  game.startAuto();
  assert.equal(game.autoMode, true);
  assert.equal(game.demoMode, true);
  assert.equal(game.state, "swing");
  // 自动演示放慢到接近手动节奏，给命中特效与里程碑虚影留足展示时间。
  assert.equal(game.demoTimer, 1.15);

  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/game.js"), "utf8");
  const dropStart = source.indexOf("releaseCargo() {");
  const dropBody = source.slice(dropStart, source.indexOf("\n  }\n", dropStart));
  assert.match(dropBody, /if \(this\.autoMode\)/);
  assert.match(dropBody, /const targetX = this\.towerTopX\(\)/);

  // 落箱吸附：自动演示抵消塔身晃动带来的落点偏移，保证 perfectChain 能持续累积到高层级。
  const landStart = source.indexOf("settleCargo() {");
  const landBody = source.slice(landStart, source.indexOf("\n  }\n", landStart));
  assert.match(landBody, /if \(this\.autoMode\) box\.x = topX/);
  assert.match(landBody, /this\.autoMode \? AUTO_DROP_DELAY/);
  assert.match(landBody, /this\.autoMode \? AUTO_SETTLE_MS/);
  assert.match(source, /const AUTO_DROP_DELAY = 1\.15/);
  // 用真实 update 循环推进，验证连击确实持续累积（不再卡在 2 就断）。
  const runner = Object.create(TowerBuildGame.prototype);
  Object.assign(runner, {
    hooks: {}, emit: () => {}, nowMs: () => 0, scheduleFrame: () => {},
    beginLoop: () => { runner.running = false; },
    skin: skinById('gold'), craneStyle: craneById('glacier'), backgroundStyle: backgroundById('nebula'),
  });
  TowerBuildGame.prototype.reset.call(runner);
  runner.startAuto();
  let peakCombo = 0;
  let sawPhantom = false;
  let sawBackgroundPhantom = false;
  let sawBackgroundAtFive = false;
  for (let i = 0; i < 1200; i += 1) {
    runner.update(0.033);
    if (runner.state === "settle") {
      runner.swingTime = -Math.PI / 2;
      runner.state = "swing";
      runner.demoTimer = 0.12;
    }
    peakCombo = Math.max(peakCombo, runner.perfectChain);
    if (runner.chainEcho) {
      sawPhantom = true;
      if (runner.chainEcho.background) {
        sawBackgroundPhantom = true;
        // 5 连就该出现，不必等到 10 连。
        if (runner.perfectChain >= 5 && runner.perfectChain < 10) sawBackgroundAtFive = true;
      }
    }
  }
  assert.ok(peakCombo >= 10, `auto-play should sustain perfectChain to the 10-hit stage, got ${peakCombo}`);
  assert.ok(sawPhantom, "auto-play should trigger the milestone perfectChain phantom");
  assert.ok(sawBackgroundPhantom, "glacier auto-play should trigger the full-background ice phoenix");
  assert.ok(sawBackgroundAtFive, "glacier background phantom must trigger at 5 hits, not only at 10");
  // 凤凰塔吊按用户要求不飞天：背景幻影静止，不做飞行虚影；原地浴火由连击进化层负责。
  assert.match(landBody, /this\.craneStyle\.id === "glacier" \|\| this\.craneStyle\.id === "phoenix"/);
  assert.match(source, /if \(id === "phoenix"\) return;/);
  assert.match(source, /id !== "phoenix"\) this\.drawComboPhantom/);

  // 场景跳转：每个高度档位都能直接铺好对应层数、稳定且不触发判定淘汰。
  assert.ok(SCENES.length >= 10);
  for (const scene of SCENES) {
    game.jumpToScene(scene.from);
    assert.equal(game.height, scene.from, scene.name);
    assert.equal(game.blocks.length, scene.from + 1);
    assert.equal(game.zoneName, scene.name);
    assert.notEqual(game.state, "over", scene.name);
  }
  game.stopAuto();
  assert.equal(game.autoMode, false);
});

test("crate size, officer palette, rift, bubble, and outer rings follow the latest art direction", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  // 箱子加大一圈，判定与特效仍共用 BOX 基准。
  assert.match(source, /const BOX = 76;/);
  assert.match(source, /const BOX_H = BOX;/);
  assert.match(source, /offset \/ BOX/);
  // 安全员配色由当前塔吊的 fill / edge / accent 派生，不再是单一黄帽。
  assert.match(source, /function officerTheme\(style\)/);
  assert.match(source, /vest: style\.fill/);
  assert.match(source, /ink: style\.edge/);
  assert.match(source, /tool: style\.accent/);
  assert.match(source, /officerTheme\(this\.craneStyle\)/);
  assert.doesNotMatch(source, /NEBULA_OFFICER/);
  // 天空裂缝大事件与岩浆塔吊已移除：不得残留任何 magmaRift/序列帧逻辑。
  assert.doesNotMatch(source, /magmaRift|MagmaRift|magmaRiftSeq|magma-rift-sequence/);
  assert.doesNotMatch(source, /drawMagmaRift\(|drawMagmaFlow\(|drawLavaSplash\(|drawEmberAim\(/);
  assert.doesNotMatch(source, /softenRiftArtwork|makeMagmaFlowStrip/);
  // 外星人气泡移到右上方，指向玻璃罩；卡片双行对白。
  const bubbleStart = source.indexOf("drawUfoBubble(ctx) {");
  const bubble = source.slice(bubbleStart, source.indexOf("\n  }\n", bubbleStart));
  assert.match(bubble, /右上方|玻璃罩/);
  assert.match(bubble, /bw = 186/);
  assert.match(bubble, /const bx = clamp\(cx \+ W \* 0\.16/);
  assert.match(bubble, /text\[0\]/);
  assert.doesNotMatch(bubble, /H \* 0\.71/);
  // 所有塔吊不再画外层整圈/整框：吊钩光环、瞄准闭合圈均已移除。
  assert.doesNotMatch(source, /ctx\.strokeRect\(-reach, -reach, reach \* 2, reach \* 2\)/);
  assert.doesNotMatch(source, /ctx\.arc\(0, 0, BOX \/ 2 \+ 8, 0, Math\.PI \* 2\)/);
  assert.doesNotMatch(source, /ctx\.ellipse\(hook\.x, hook\.hookY, 11 \+ tier \* 3/);
  assert.match(source, /外层的圈子会干扰落点判断/);
  // 两套入口共用首登礼包配置并写持久化标记。
  const web = fs.readFileSync(path.join(here, "../web/game-entry.js"), "utf8");
  const ui = fs.readFileSync(path.join(here, "../src/wechat-ui.js"), "utf8");
  assert.match(web, /WELCOME_GIFT\.flag/);
  assert.match(web, /welcome-dialog/);
  assert.match(ui, /drawWelcome\(ctx\)/);
  assert.match(ui, /claimWelcomeGift\(\)/);
});

test("first flight past Earth triggers one-shot UFO encounter; later passes use comet-tail UFO", () => {
  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/game.js"), "utf8");
  const game = Object.create(TowerBuildGame.prototype);
  Object.assign(game, { hooks: {}, emit: () => {}, nowMs: () => 0, scheduleFrame: () => {},
    beginLoop: () => { game.running = false; }, skin: skinById("gold"),
    craneStyle: craneById("sakura"), backgroundStyle: backgroundById("nebula") });
  TowerBuildGame.prototype.reset.call(game);

  // 首次突破 ALTITUDE.orbit(50)：一次性接触事件触发，且不重复。
  assert.equal(game.ufoEncounter, null);
  game.height = 49;
  game.startUfoEncounter();
  assert.ok(game.ufoEncounter);
  assert.equal(game.ufoEncounter.total, 11);
  assert.equal(game.ufoContactPlayed, true);
  // settleCargo() 走 maybePlayUfoContact() 守卫，保证正常游玩只播一次。
  assert.match(source, /this\.maybePlayUfoContact\(\);/);
  const ufoGuard = source.slice(source.indexOf("  maybePlayUfoContact() {"), source.indexOf("  checkZoneChange() {"));
  assert.match(ufoGuard, /if \(this\.ufoContactPlayed\) return;/);
  assert.match(ufoGuard, /if \(this\.height < ALTITUDE\.orbit\) return;/);
  // 生命周期推进后自动结束。
  game.update(11.1);
  assert.equal(game.ufoEncounter, null);

  // 状态只写视觉字段，不碰判定数值：资源加载含新飞碟素材。
  assert.match(source, /\["ufoAliens", "\/art\/ufo-aliens-sprite\.png/);
  const encounter = source.slice(source.indexOf("  drawUfoEncounter(ctx) {"), source.indexOf("  drawUfoBubble(ctx) {"));
  assert.match(encounter, /占屏一大半/);
  assert.match(encounter, /若隐若现/);
  assert.match(encounter, /缓慢自转/);
  assert.match(encounter, /Math\.cos\(spin\)/);
  const bubble = source.slice(source.indexOf("  drawUfoBubble(ctx) {"), source.indexOf("\n  }", source.indexOf("  drawUfoBubble(ctx) {")));
  assert.match(bubble, /报告总部|星际过路费/);
  assert.match(bubble, /Nice塔|过路费/);
  assert.match(source, /this\.drawUfoBubble\(ctx\);/);
  assert.ok(source.indexOf("this.drawUfoEncounter(ctx);") < source.indexOf("this.drawCrane(ctx);"));

  // 旧的固定深空段常驻 UFO 已移除，改为进入太空后周期性彗尾飞过。
  assert.doesNotMatch(source, /height >= ALTITUDE\.deep && this\.height < ALTITUDE\.comet\) this\.drawUfo/);
  assert.match(source, /if \(this\.height >= ALTITUDE\.orbit\) this\.drawCometUfo\(ctx\);/);
  const cometUfo = source.slice(source.indexOf("  drawCometUfo(ctx) {"), source.indexOf("  drawUfoGlyph(ctx, scale"));
  assert.match(cometUfo, /彗尾/);
  assert.match(cometUfo, /const cycle = 18/);
  // 微信构建白名单纳入新素材。
  const build = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../scripts/build-wechat.mjs"), "utf8");
  assert.match(build, /public\/art\/ufo-aliens-sprite\.png/);
});

test("achievement panel and daily share reward are wired into both clients", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const web = fs.readFileSync(path.join(here, "../web/game-entry.js"), "utf8");
  const html = fs.readFileSync(path.join(here, "../index.html"), "utf8");
  const ui = fs.readFileSync(path.join(here, "../src/wechat-ui.js"), "utf8");
  const rewards = fs.readFileSync(path.join(here, "../src/rewards.js"), "utf8");
  const css = fs.readFileSync(path.join(here, "../web/style.css"), "utf8");
  assert.match(html, /id="achievements-panel"/);
  assert.match(html, /id="daily-share-button"/);
  assert.doesNotMatch(html, /成就任务/);
  assert.match(html, /高度里程/);
  assert.match(html, /id="achievement-summary"/);
  assert.match(web, /switchAchievementSegment\(direction\)/);
  assert.match(web, /achievementSwitchLockedUntil/);
  assert.match(web, /Math\.abs\(event\.deltaY\) < 8/);
  // 尾部节流：惯性滚动期间持续顺延解锁，一次手势只切一段。
  assert.match(web, /now < achievementSwitchLockedUntil[\s\S]*?achievementSwitchLockedUntil = now \+ 260/);
  assert.match(web, /milestone-card/);
  // 左上角已有层数徽章，不再叠加背景大数字水印。
  assert.doesNotMatch(web, /milestone-ghost/);
  assert.doesNotMatch(css, /\.milestone-ghost/);
  assert.match(web, /rewardArtwork\(entry\)/);
  assert.match(web, /milestone-art-zone/);
  assert.match(web, /milestone-nut/);
  assert.match(css, /\.milestone-art-zone/);
  assert.match(css, /\.bolt-dot[\s\S]*?clip-path: polygon/);
  assert.match(ui, /drawMilestoneRewardArt\(ctx, entry, rect\)/);
  assert.match(ui, /drawNutLogo\(ctx,/);
  assert.match(web, /milestone-rail/);
  assert.match(web, /milestone-desc/);
  assert.match(html, /上下滑动切段 · 点卡片领取/);
  assert.match(css, /\.milestone-grid/);
  // 二级页统一深青，只靠标题和强调色区分，避免一个游戏里出现多种颜色。
  assert.match(css, /\.rank-screen \{[\s\S]*?background: #10262f;/);
  assert.match(css, /\.shop-screen \{[\s\S]*?background: #10262f;/);
  assert.doesNotMatch(css, /#201a33|#14243c|#1c2833/);
  assert.match(css, /#game-shell:has\(#achievements-panel:not\(\.hidden\)\),[\s\S]*?background: #10262f;/);
  // 三态徽章：已领取金色、可领取亮青、未解锁灰青，两端一致。
  assert.match(css, /\.milestone-card\.done \.milestone-badge \{[\s\S]*?background: #ffc857;/);
  assert.match(css, /\.milestone-card\.ready \.milestone-badge \{[\s\S]*?background: #7de0e8;/);
  assert.match(css, /\.milestone-card\.ready \{[\s\S]*?border-color: #7de0e8;/);
  assert.match(ui, /entry\.claimed \? "#ffc857" : entry\.unlocked \? "#7de0e8"/);
  assert.doesNotMatch(css, /#7bd6a5|#2e6f5e/);
  assert.match(web, /milestoneLedger\(platform, bestClean\)/);
  assert.match(web, /formatBolts\(bolts\)/);
  assert.match(ui, /formatBolts\(this\.bolts\)/);
  assert.match(web, /redeemDailyShareTicket\(platform\)/);
  assert.match(web, /shareForReward/);
  // 结算页分享按钮只描述分享行为；每日分享奖励双端都改为静默入账，不再有「分享成功 +100」提示。
  assert.match(web, /把这 \$\{result\.height\} 层战绩晒给好友/);
  assert.doesNotMatch(web, /分享成功，\$\{state\.nuts\}/);
  assert.doesNotMatch(ui, /分享成功，\$\{state\.nuts\}/);
  // 首页分享胶囊同样只写纯分享文案，不出现奖励金额。
  assert.match(html, /把今日战绩晒给好友/);
  assert.doesNotMatch(html, /领 \d+ 配重块/);
  assert.doesNotMatch(web, /今日战绩发好友 · 领/);
  assert.doesNotMatch(ui, /今日战绩发好友 · 领/);
  assert.doesNotMatch(rewards, /今日分享可领/);
  assert.match(ui, /drawAchievements\(ctx\)/);
  assert.match(ui, /redeemMilestoneCard\(id\)/);
  assert.match(ui, /settleShareTicket\(\)/);
  assert.match(ui, /screen === "achievements"/);
  assert.match(rewards, /record\.day === day \|\| record\.date === day/);
  assert.match(rewards, /redeemMilestoneReward\(platform, id, bestClean\)/);
});

test("web shop swatches resolve crane artwork from the catalog, not a stale hardcoded list", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const entry = fs.readFileSync(path.join(here, "../web/game-entry.js"), "utf8");
  assert.match(entry, /CRANE_CATALOG\.find\(\(item\) => item\.spriteIndex === index\)/);
  assert.doesNotMatch(entry, /"sakura", "abyss", "jade", "glacier", "nebula"/);
  assert.match(entry, /\/art\/crane-\$\{crane\.art \|\| crane\.id\}\.png/);
});

test("web workshop pages products like milestones instead of using a scrollbar", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const entry = fs.readFileSync(path.join(here, "../web/game-entry.js"), "utf8");
  const css = fs.readFileSync(path.join(here, "../web/style.css"), "utf8");
  const html = fs.readFileSync(path.join(here, "../index.html"), "utf8");
  // 工坊按 4 张一屏上下翻页，和成就共用同一套手势与尾部节流。
  assert.match(entry, /const SHOP_PAGE_SIZE = 4/);
  assert.match(entry, /function switchShopPage\(direction\)/);
  assert.match(entry, /shopPanel\.addEventListener\("wheel"/);
  assert.match(entry, /shopPanel\.addEventListener\("touchend"/);
  assert.match(entry, /shopSwitchLockedUntil = now \+ 260/);
  assert.match(entry, /shopPage = 0/);
  assert.match(html, /id="shop-page-label"/);
  // 面板与网格不再原生滚动，改成 flex 撑满的 2×2 固定页。
  assert.match(css, /\.shop-screen \{[\s\S]*?overflow: hidden;/);
  assert.match(css, /\.product-grid \{[\s\S]*?grid-template-rows: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(css, /\.shop-guide/);
});

test("home layout and in-game HUD use the new lightweight composition", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const html = fs.readFileSync(path.join(here, "../index.html"), "utf8");
  const css = fs.readFileSync(path.join(here, "../web/style.css"), "utf8");
  const entry = fs.readFileSync(path.join(here, "../web/game-entry.js"), "utf8");
  const gameSource = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  const ui = fs.readFileSync(path.join(here, "../src/wechat-ui.js"), "utf8");
  assert.doesNotMatch(html, /class="brand-mark"/);
  assert.doesNotMatch(html, /daily-share-banner/);
  assert.match(html, /home-floating-bar/);
  assert.match(html, /daily-share-chip/);
  // 螺母胶囊移到塔臂右下方（右对齐），塔身 idle 加长加高但仍用固定吊点判定。
  assert.match(css, /\.home-floating-bar[\s\S]*?right: calc\(14px \* var\(--s\)\)/);
  assert.match(css, /\.home-floating-bar[\s\S]*?flex-direction: column/);
  // 首页合并为单一底部面板：顶边对齐箱底 77%，画布不再另画一块 idle 地面。
  assert.match(css, /\.home-bottom[\s\S]*?top: 77%/);
  // 面板内容从顶部排起，四个入口是加大加高的实体按钮，不再挤在底部。
  assert.match(css, /\.home-bottom[\s\S]*?justify-content: flex-start/);
  assert.doesNotMatch(css, /\.home-bottom[\s\S]*?justify-content: flex-end/);
  assert.match(css, /\.home-bottom > \.primary-action[\s\S]*?min-height: calc\(50px \* var\(--s\)\)/);
  assert.match(css, /\.home-links button[\s\S]*?min-height: calc\(46px \* var\(--s\)\)/);
  assert.match(css, /\.home-links button[\s\S]*?font-size: calc\(14px \* var\(--s\)\)/);
  assert.match(css, /\.home-links \{ display: grid; grid-template-columns: repeat\(4, 1fr\); gap: calc\(6px \* var\(--s\)\); \}/);
  // 面板内容随画布整体缩放，避免大屏底部出现大片空黑。
  assert.match(entry, /syncUiScale\(\)/);
  assert.match(css, /--ui-scale/);
  assert.match(css, /#game-shell:has\(#shop-panel:not\(\.hidden\)\) canvas[\s\S]*?visibility: hidden/);
  // 首页层数旁和工坊预览标签都显示当前塔吊名，不再显示箱皮名。
  assert.match(html, /id="current-crane-name">樱花工坊</);
  assert.doesNotMatch(html, /current-skin-name/);
  assert.match(html, /id="preview-crane-name">樱花工坊</);
  assert.match(entry, /#current-crane-name"\)\.textContent = craneById\(equippedCrane\)\.name/);
  assert.match(entry, /#preview-crane-name"\)\.textContent = crane\.name/);
  assert.match(ui, /craneById\(this\.equippedCrane\)\.name/);
  assert.doesNotMatch(ui, /skinById\(this\.equippedSkin\)\.name/);
  assert.doesNotMatch(gameSource, /ground\.addColorStop\(0, idleHome/);
  assert.match(ui, /const panelTop = 534/);
  // 微信端同样把四个入口做成更高更大的按钮，并同步触摸区。
  assert.match(ui, /panelTop \+ 90, 83, 46, 10, "rgba\(255,255,255,\.08\)"/);
  assert.match(ui, /ctx\.font = "600 14px sans-serif"/);
  assert.match(ui, /y >= 566 && y < 614/);
  assert.match(ui, /y >= 624 && y < 670/);
  assert.match(gameSource, /const jibTarget = idle \? Math\.min\(W - 8, JIB_RIGHT \+ 36\)/);
  // 游戏内塔臂上移到与首页一致的高度，不再在顶部留一大块空白天空。
  assert.match(gameSource, /const BOOM_Y = 74;/);
  assert.match(gameSource, /const boomBase = idle \? Math\.max\(42, BOOM_Y\) : BOOM_Y/);
  // 塔帽/火焰不能被画布上沿裁掉：按素材顶部像素给投影留出安全边距。
  // 樱花工坊塔帽用五瓣樱花替代旧尖顶；素材顶部像素变小，留白值同步为 72。
  assert.match(gameSource, /const CRANE_TOP_INK = \[72, /);
  const craneArt = fs.readFileSync(path.join(here, "../scripts/generate-signature-cranes.mjs"), "utf8");
  assert.match(craneArt, /function sakuraCrest\(cx, cy, t\)/);
  assert.match(craneArt, /sakuraCrest\(206, 104, t\)/);
  assert.match(gameSource, /const destY = Math\.max\(boomBase \+ lift - boomY \* scale, 8 \+ lift - topInk \* scale\)/);
  // 首页胶囊下移到塔臂末端太阳能板下方，避免与星云等末端装饰垂片重叠。
  assert.match(css, /\.home-floating-bar[\s\S]*?top: 22%/);
  assert.match(ui, /const boltY = 144 \+ top/);
  // 测试入口开关：网页工具条 hidden 类 / 微信端常量可切换，绘制与触摸热区始终受同一个开关控制。
  // 默认屏蔽、调试时开启，两种状态都应通过，避免来回切换时反复改测试。
  assert.match(html, /<div class="demo-tools(?: hidden)?">/);
  assert.match(ui, /const DEMO_TOOLS_ENABLED = (?:true|false);/);
  assert.match(ui, /if \(!DEMO_TOOLS_ENABLED\) return;/);
  assert.match(ui, /if \(DEMO_TOOLS_ENABLED && y >= 626 && y < 666\) \{/);
  // 层数 + 区域从顶部横条挪到右侧竖排仪表卡；塔身平衡条已移除。
  assert.match(gameSource, /右侧竖排仪表/);
  assert.match(gameSource, /const cardX = W - cardW - 12/);
  assert.match(gameSource, /const cardH = 84;/);
  assert.doesNotMatch(gameSource, /this\.stability/);
  assert.doesNotMatch(gameSource, /fillText\("平衡"/);
  assert.doesNotMatch(gameSource, /ctx\.fillRect\(0, top, W, HEADER_H\)/);
  assert.doesNotMatch(ui, /ctx\.fillText\("叠"/);
});

test("signature ultimates are decided at the landing instant, not by lingering perfectChain", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  // 常驻层已按需求撤销：大招只在每 5 次完美的那一发呈现约 1 秒后消散，不遮挡箱子。
  assert.doesNotMatch(source, /drawComboSurge/);
  assert.doesNotMatch(source, /drawUltimateAura/);
  assert.doesNotMatch(source, /专属大招常驻/);
  // 判定固化在 settleCargo() 落箱瞬间：完美 + perfectChain>=5（之后每一发完美都算），给本次 fx 打标记。
  assert.match(source, /if \(this\.perfectChain >= 5\) this\.craneFx\.ultimate = true;/);
  // 渲染只读固化标记，绝不再每帧读 perfectChain（否则 perfectChain 挂着 5 的倍数期间会一直画大招）。
  assert.match(source, /const fifthPerfect = fx\.ultimate === true;/);
  assert.ok(source.includes("if (fifthPerfect) this.drawVoltStorm(ctx, fxX, fxY, fx.life);"));
  assert.ok(source.includes("if (fifthPerfect) this.drawNebulaCollapse(ctx, fxX, fxY, fx.life);"));
  // 蒸汽超大炮只认本次这一发 fx.kind，perfectChain 不再让大炮常驻。
  assert.ok(source.includes('const isSuper = fx?.kind === "super";'));
  assert.ok(!source.includes('fx?.kind === "super" ||'));
  // craneFx 约 1 秒后清空、airCannon 到 total 后清空，大招自然消散。
  assert.ok(source.includes("if (this.craneFx.life <= 0) this.craneFx = null;"));
  assert.ok(source.includes("if (this.airCannon.life >= this.airCannon.total) this.airCannon = null;"));

  // 真实调用 settleCargo()：完美落箱且 perfectChain>=5 就打标记（第5、6、7…次都有），断连后归零不再触发。
  const makeGame = (perfectChain) => {
    const game = Object.create(TowerBuildGame.prototype);
    Object.assign(game, {
      state: "swing", autoMode: false, demoMode: false, assisted: false,
      height: 10, cleanHeight: 10, score: 0, perfectChain,
      targetAngle: 0, hookAngularSpeed: 0, angle: 0, cameraX: 0, camera: 0,
      blocks: [], craneStyle: craneById("nebula"), skin: skinById("wood"),
      ufoContactPlayed: true, challenge: null, pendingSwingTime: 0,
      dropBox: { x: 0, material: "wood" }, // x=0 与 towerTopX() 一致 → 完美落箱
      towerTopX: () => 0, towerTopScreenY: () => 0,
      showLandingFeedback: () => {}, checkZoneChange: () => {},
      emit: () => {}, snapshot: () => ({}),
    });
    return game;
  };
  const fourth = makeGame(3); fourth.settleCargo();
  assert.equal(fourth.craneFx.ultimate, undefined, "fourth perfect must not mark ultimate");
  const fifth = makeGame(4); fifth.settleCargo();
  assert.equal(fifth.craneFx.ultimate, true, "fifth perfect releaseCargo must mark ultimate");
  const sixth = makeGame(5); sixth.settleCargo();
  assert.equal(sixth.craneFx.ultimate, true, "sixth perfect must STILL mark ultimate (perfectChain>=5)");
  const tenth = makeGame(9); tenth.settleCargo();
  assert.equal(tenth.craneFx.ultimate, true, "tenth perfect must mark ultimate");
});

test("steampunk fires a small air shell on every releaseCargo and a locked super shell every fifth perfect releaseCargo", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  // 炮口来自素材白椭圆坐标，旋转炮管从这里接出去；不再写死塔身左上角。
  assert.match(source, /AIR_CANNON_MUZZLE = \{ x: 280, y: 112 \}/);
  assert.match(source, /airCannonMuzzle\(\)/);
  assert.match(source, /airCannonAim\(targetX, targetY, barrelScale = 1\)/);
  assert.match(source, /AIR_CANNON_BARREL \* barrelScale/); // 炮口位置随炮管变长前移
  assert.match(source, /const sx = aim\.tip\.x/);
  // 每次落箱小炮，五连完美升级锁定大炮；独立生命周期。
  assert.match(source, /if \(this\.craneStyle\.id === "steampunk"\) \{[\s\S]*?const superShot = ratio <= 0\.08 && this\.perfectChain >= 5/);
  assert.match(source, /this\.airCannon = \{[\s\S]*?total: superShot \? 1\.6 : 0\.72/);
  assert.match(source, /if \(this\.airCannon\) \{[\s\S]*?this\.airCannon\.life \+= dt/);
  assert.match(source, /this\.drawAirCannon\(ctx\)/);
  assert.match(source, /superShot \? "super" : "small"/);
  // 三层特效走空气炮语汇，不再是截图里沿塔身冒泡/箱子金圈的齿轮效果。
  assert.match(source, /steampunk: \{ ambient: "airMist", aim: "airRing", impact: "airImpact"/);
  assert.match(source, /if \(mode === "airRing"\)/);
  assert.match(source, /cfg\.ambient === "airMist"/);
  assert.match(source, /impact === "airImpact"/);
  // 塔顶旧的高压蒸汽射流已删干净，避免和气压炮重复成两套炮。
  assert.doesNotMatch(source, /drawSteamBlast/);

  const barrel = source.slice(
    source.indexOf("  paintPneumaticBarrel(ctx, aim, heat = 0, nozzleZoom = 1, focusGlow = 0, assemblyZoom = 1) {"),
    source.indexOf("  // 五连超级大炮的锁定过程"),
  );
  assert.match(barrel, /ctx\.rotate\(aim\.angle\)/);
  assert.match(barrel, /ctx\.scale\(assemblyZoom, assemblyZoom\)/); // 整门炮一起放大，炮管变长变粗
  assert.match(barrel, /炮口段以筒身末端为中心单独缩放/);
  assert.match(barrel, /暖铜内环/);
  assert.match(barrel, /六段短弧随 worldTime 转/);
  assert.match(barrel, /体积白雾/);
  assert.match(barrel, /半透明气带/);
  assert.match(barrel, /收缩环/);
  // 五连超级炮：整炮放大 2 倍 + 炮口段再放大 1.5 倍 = 炮口绝对 3 倍（以筒身末端为中心），并有只画在炮口内的收束聚光。
  assert.match(barrel, /ctx\.scale\(nozzleZoom, nozzleZoom\)/);
  assert.match(barrel, /if \(focusGlow > 0\)/);
  assert.match(barrel, /收束光锥/);
  assert.match(barrel, /焦点亮核/);
  // 三段各自独立成方法，炮身/炮口/炮口外气流可以单独调试。
  for (const part of ["paintBarrelBody(ctx)", "paintNozzleCrown(ctx", "paintBarrelAirflow(ctx"]) {
    assert.ok(barrel.includes(`this.${part}`), part);
  }

  const body = source.slice(source.indexOf("  drawAirCannon(ctx) {"), source.indexOf("  drawNebulaBeam(ctx"));
  assert.match(body, /drawAirCannonLock\(ctx, sx, sy, landX, landY, p \/ 0\.32\)/);
  // 空气炮发射放大 3 倍：普通 scale 0.6 → 超级 1.8；整炮放大 2 倍、炮口再 1.5 倍、聚光只在超级炮开启。
  assert.match(body, /isSuper \? 1\.8 : 0\.6/);
  assert.match(body, /const barrelScale = isSuper \? 2 : 1/);
  assert.match(body, /this\.airCannonAim\(targetX, targetY, barrelScale\)/);
  assert.match(body, /paintPneumaticBarrel\(ctx, aim, chargeBoost, isSuper \? 1\.5 : 1, isSuper \? 1 : 0, barrelScale\)/);
  assert.match(body, /气压炮！/);
  assert.match(body, /超级气压炮！/);
  assert.match(body, /createRadialGradient/);
});

test("volt storm and nebula collapse are fifth-perfect ultimates, pure render only", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  // 五连完美开关在 settleCargo() 落箱瞬间固化到 fx.ultimate，渲染只读标记，不参与判定。
  assert.match(source, /const fifthPerfect = fx\.ultimate === true/);
  assert.match(source, /if \(id === "volt"\) \{[\s\S]*?if \(fifthPerfect\) this\.drawVoltStorm\(ctx, fxX, fxY, fx\.life\)/);
  assert.match(source, /if \(id === "nebula"\) \{[\s\S]*?if \(fifthPerfect\) this\.drawNebulaCollapse\(ctx, fxX, fxY, fx\.life\)/);

  // 雷霆雷云齐击：翻滚雷云 + 五道闪电汇聚箱面 + 落点爆闪，纯视觉。
  const storm = source.slice(
    source.indexOf("  drawVoltStorm(ctx, landX, landY, life) {"),
    source.indexOf("  // 黑钢熔炉发射类加强"),
  );
  assert.ok(storm.length > 0, "drawVoltStorm exists");
  assert.match(storm, /for \(let k = 0; k < 5; k \+= 1\)/); // 五道一起劈
  assert.match(storm, /const cloudY = Math\.max\(78, BOOM_Y - 148\)/); // 天空雷云
  assert.match(storm, /雷云/);
  assert.match(storm, /全屏冷光/);
  assert.match(storm, /if \(life <= 0\) return/);
  assert.doesNotMatch(storm, /this\.(blocks|height|stability|score|angle|dropBox|perfectChain|state)/);

  // 星云黑洞极限扩大 + 内部星空 + 慢慢消散，纯视觉。
  const collapse = source.slice(
    source.indexOf("  drawNebulaCollapse(ctx, landX, landY, life) {"),
    source.indexOf("  // 常驻底效：只环绕左侧塔身"),
  );
  assert.ok(collapse.length > 0, "drawNebulaCollapse exists");
  assert.match(collapse, /const R = 20 \+ ease \* 118/); // 极限扩大远超常规黑洞
  assert.match(collapse, /ctx\.clip\(\)/); // 黑洞内部裁切出星空
  assert.match(collapse, /const vanish = Math\.max\(0, \(p - 0\.62\) \/ 0\.38\)/); // 慢慢消失
  assert.match(collapse, /for \(let i = 0; i < 54; i \+= 1\)/); // 星点
  assert.match(collapse, /内部星空/);
  assert.match(collapse, /if \(life <= 0\) return/);
  assert.doesNotMatch(collapse, /this\.(blocks|height|stability|score|angle|dropBox|perfectChain|state)/);
  assert.doesNotMatch(collapse, /quadraticCurveTo|swirl|spiral/);
});

test("web entry DOM id selectors all exist in index.html", () => {
  const base = path.dirname(fileURLToPath(import.meta.url));
  const js = fs.readFileSync(path.join(base, "../web/game-entry.js"), "utf8");
  const html = fs.readFileSync(path.join(base, "../index.html"), "utf8");
  const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const referenced = [...js.matchAll(/querySelector(?:All)?\("#([^"]+)"\)/g)].map((m) => m[1]);
  const missing = [...new Set(referenced)].filter((id) => !htmlIds.has(id));
  assert.deepEqual(missing, [], `JS 引用了 HTML 中不存在的 id: ${missing.join(", ")}`);
});

test("both clients use the real skin sprite on milestone cards, matching the workshop", () => {
  const base = path.dirname(fileURLToPath(import.meta.url));
  const web = fs.readFileSync(path.join(base, "../web/game-entry.js"), "utf8");
  const ui = fs.readFileSync(path.join(base, "../src/wechat-ui.js"), "utf8");
  const catalog = fs.readFileSync(path.join(base, "../src/catalog.js"), "utf8");
  // 成就卡、工坊、游戏内都直接用皮肤自身的 spriteIndex，不能再有展示覆盖映射。
  assert.doesNotMatch(catalog, /MILESTONE_ART_SKIN/);
  assert.doesNotMatch(web, /MILESTONE_ART_SKIN/);
  assert.doesNotMatch(ui, /MILESTONE_ART_SKIN/);
  assert.match(web, /cargoPreviewUrl\(skin\.spriteIndex, skin\.id\)/);
  assert.match(ui, /assets\[`cargo\$\{skin\.spriteIndex\}`\]/);
  assert.match(fs.readFileSync(path.join(base, "../src/game.js"), "utf8"), /assets\[`cargo\$\{this\.skin\.spriteIndex\}`\]/);
});

test("milestone reward art: uniform square frame, skins stretched to match the workshop", () => {
  const base = path.dirname(fileURLToPath(import.meta.url));
  const css = fs.readFileSync(path.join(base, "../web/style.css"), "utf8");
  const ui = fs.readFileSync(path.join(base, "../src/wechat-ui.js"), "utf8");
  const imgRule = css.slice(css.indexOf(".milestone-art-zone img {"), css.indexOf(".milestone-art-zone.nuts"));
  assert.match(imgRule, /width:\s*64px/);
  assert.match(imgRule, /height:\s*64px/);
  assert.match(imgRule, /object-fit:\s*cover/);
  assert.doesNotMatch(imgRule, /max-width|max-height/);
  // 箱皮必须整图拉伸填满（fill），和工坊 swatch 的 background-size:72px 72px 一致，
  // 不能用 cover 裁掉左右灯条，否则成就卡和工坊看到的不是同一个箱子。
  assert.match(css, /\.milestone-art-zone\.skin img\s*\{[^}]*object-fit:\s*fill/);
  assert.match(ui, /drawImage\(art, x, y, w, h\)/);
  // 塔吊是竖长图、塔臂在顶部：两端都从顶部取景并等比缩放，不能再居中裁掉塔臂。
  // 奖励图框要够大（真机卡片放大后图也要跟着大），只断言下限避免尺寸微调就破坏测试。
  const artSize = Number(ui.match(/const artSize = (\d+)/)?.[1]);
  assert.ok(artSize >= 60, `微信端奖励图框过小：${artSize}`);
  assert.match(css, /\.milestone-art-zone\.crane img\s*\{[^}]*object-position:\s*center 6%/);
  assert.match(ui, /const scale = w \/ art\.width/);
  assert.match(ui, /ctx\.drawImage\(art, 0, 0, art\.width, art\.height, x, y, w, dh\)/);
  const rewardArt = ui.slice(ui.indexOf("drawMilestoneRewardArt(ctx, entry, rect)"), ui.indexOf("drawAchievements(ctx)"));
  assert.doesNotMatch(rewardArt, /90 \/ 1280/);
});

test("wechat milestone cards are large enough to fill the screen", () => {
  const base = path.dirname(fileURLToPath(import.meta.url));
  const ui = fs.readFileSync(path.join(base, "../src/wechat-ui.js"), "utf8");
  const rect = ui.match(/return \{ x: 16 \+ col \* 186, y: (\d+) \+ top \+ row \* (\d+), width: (\d+), height: (\d+) \}/);
  assert.ok(rect, "找不到 milestoneCardRect 尺寸定义");
  const [, y, rowStep, width, height] = rect.map(Number);
  assert.ok(height >= 190, `微信端高度里程卡片过矮：${height}`);
  assert.ok(width >= 170, `微信端高度里程卡片过窄：${width}`);
  // 两行卡片（含行距）应铺满到提示行之前，避免真机下半屏大片留白。
  assert.ok(y + rowStep + height >= 560, `卡片区未铺满：${y + rowStep + height}`);
});

test("carbon core glow is baked into the preview asset used by both clients", () => {
  const base = path.dirname(fileURLToPath(import.meta.url));
  const web = fs.readFileSync(path.join(base, "../web/game-entry.js"), "utf8");
  const ui = fs.readFileSync(path.join(base, "../src/wechat-ui.js"), "utf8");
  const game = fs.readFileSync(path.join(base, "../src/game.js"), "utf8");
  const css = fs.readFileSync(path.join(base, "../web/style.css"), "utf8");
  const processArt = fs.readFileSync(path.join(base, "../scripts/process-art.mjs"), "utf8");
  const build = fs.readFileSync(path.join(base, "../scripts/build-wechat.mjs"), "utf8");
  // 网页端工坊/成就/大预览都走烘焙图，不再依赖容易被盖住的 DOM 叠层。
  assert.match(web, /if \(skinId === "orbitalPod"\) return "\/art\/cargo-carbon-effect\.png\?v=fx1"/);
  assert.match(web, /cargoPreviewUrl\(skin\.spriteIndex, skin\.id\)/);
  assert.doesNotMatch(web, /attachSkinEffect|drawSkinPreviewEffect/);
  assert.doesNotMatch(css, /skin-effect-overlay/);
  // 微信端工坊/成就也直接取同一张烘焙图。
  assert.match(ui, /this\.game\.assets\.cargoCarbonFx/);
  assert.match(ui, /skin\.id === "orbitalPod"/);
  assert.match(ui, /item\.id === "orbitalPod"/);
  assert.doesNotMatch(ui, /drawSkinPreviewEffect/);
  // 游戏内仍加载原图，特效继续由 drawSkinEffect() 动态绘制。
  assert.match(game, /\["cargoCarbonFx", "\/art\/cargo-carbon-effect\.png\?v=fx1"\]/);
  assert.match(processArt, /cargo-carbon-effect\.png/);
  assert.match(build, /cargo-carbon-effect\.png/);
});
